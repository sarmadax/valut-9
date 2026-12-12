import { createEmptyIntent, type InputIntent } from '../input/InputIntent';
import { SECURITY_CONFIG, SIMULATION_CONFIG } from './config';
import { EventBus, type CoreEventMap } from './events';
import type { LevelData } from './level/types';
import { FixedStepLoop } from './loop';
import { AlarmSystem } from './systems/AlarmSystem';
import { CameraSystem } from './systems/CameraSystem';
import { CollisionSystem } from './systems/CollisionSystem';
import { DoorSystem } from './systems/DoorSystem';
import { GuardSystem } from './systems/GuardSystem';
import { HideSystem } from './systems/HideSystem';
import { InteractionSystem } from './systems/InteractionSystem';
import { InventorySystem } from './systems/InventorySystem';
import { LaserSystem } from './systems/LaserSystem';
import { MissionSystem, restoreWorldCheckpoint } from './systems/MissionSystem';
import { NoiseSystem } from './systems/NoiseSystem';
import { PerceptionSystem } from './systems/PerceptionSystem';
import { PlayerSystem } from './systems/PlayerSystem';
import { TerminalSystem } from './systems/TerminalSystem';
import { ToolSystem } from './systems/ToolSystem';
import { VaultSystem } from './systems/VaultSystem';
import { DEFAULT_MODIFIERS, World, type ModifierSet } from './world/World';

export class GameSimulation {
  public readonly world: World;
  public readonly bus: EventBus<CoreEventMap>;
  public readonly loop: FixedStepLoop;

  private readonly unsubs: Array<() => void> = [];
  private readonly toolSystem = new ToolSystem();
  private readonly interactionSystem = new InteractionSystem();
  private readonly hideSystem = new HideSystem();
  private readonly playerSystem = new PlayerSystem();
  private readonly collisionSystem = new CollisionSystem();
  private readonly doorSystem = new DoorSystem();
  private readonly inventorySystem = new InventorySystem();
  private readonly terminalSystem = new TerminalSystem();
  private readonly guardSystem = new GuardSystem();
  private readonly cameraSystem = new CameraSystem();
  private readonly laserSystem = new LaserSystem();
  private readonly perceptionSystem = new PerceptionSystem();
  private readonly noiseSystem = new NoiseSystem();
  private readonly alarmSystem = new AlarmSystem();
  private readonly vaultSystem = new VaultSystem();
  private readonly missionSystem = new MissionSystem();

  private pendingIntent: InputIntent = createEmptyIntent();
  private stepCount = 0;

  constructor(level: LevelData, seed: number, modifiers: ModifierSet = DEFAULT_MODIFIERS) {
    this.world = new World(level, seed, modifiers);
    this.bus = new EventBus<CoreEventMap>();

    this.unsubs.push(
      this.hideSystem.bind(this.bus),
      this.doorSystem.bind(this.bus),
      this.terminalSystem.bind(this.bus),
      this.cameraSystem.bind(this.bus),
      this.laserSystem.bind(this.bus),
      this.noiseSystem.bind(this.bus),
      this.alarmSystem.bind(this.bus),
      this.vaultSystem.bind(this.bus),
    );

    this.loop = new FixedStepLoop(
      SIMULATION_CONFIG.fixedDt,
      SIMULATION_CONFIG.maxStepsPerFrame,
    );
  }

  public setIntent(intent: InputIntent): void {
    this.pendingIntent = {
      ...intent,
      sneakTogglePressed: this.pendingIntent.sneakTogglePressed || intent.sneakTogglePressed,
      interactPressed: this.pendingIntent.interactPressed || intent.interactPressed,
      selectedTool: intent.selectedTool ?? this.pendingIntent.selectedTool,
      toolAimTile: intent.toolAimTile ?? this.pendingIntent.toolAimTile,
      pausePressed: this.pendingIntent.pausePressed || intent.pausePressed,
      mapTogglePressed: this.pendingIntent.mapTogglePressed || intent.mapTogglePressed,
    };
  }

  public advanceFrame(frameDtSeconds: number): number {
    return this.loop.advance(frameDtSeconds, (dt) => {
      this.step(dt, this.pendingIntent);
      this.pendingIntent = {
        ...this.pendingIntent,
        sneakTogglePressed: false,
        interactPressed: false,
        selectedTool: null,
        toolAimTile: null,
        pausePressed: false,
        mapTogglePressed: false,
      };
    });
  }

  public step(dt: number, intent: InputIntent = createEmptyIntent()): void {
    if (this.world.mission.paused || this.world.mission.outcome !== 'active') {
      return;
    }

    this.stepCount += 1;
    this.world.simTime += dt;

    // World keeps running during puzzles, while player controls are held
    const effectiveIntent =
      this.world.mission.activePuzzle !== null ? createEmptyIntent() : intent;

    // Section 9.4 Update Order:
    // Tools/Interaction -> Hide -> Player -> Collision -> Doors -> Inventory/Terminal
    // -> Guards -> Cameras/Lasers -> Perception -> Noise -> Alarm -> Vault -> Mission -> EventBus
    this.toolSystem.update(this.world, effectiveIntent, dt, this.bus);
    this.interactionSystem.update(this.world, effectiveIntent, this.bus);
    this.hideSystem.update(this.world, dt, this.bus);
    this.playerSystem.update(this.world, effectiveIntent, dt, this.bus);
    this.collisionSystem.update(this.world);
    this.doorSystem.update(this.world, dt, this.bus);
    this.inventorySystem.update(this.world, this.bus);
    this.terminalSystem.update(this.world, dt, this.bus);
    this.guardSystem.update(this.world, dt, this.bus);
    this.cameraSystem.update(this.world, dt);
    this.laserSystem.update(this.world, dt, this.bus);
    this.perceptionSystem.update(this.world, dt, this.bus);
    this.noiseSystem.update(this.world, dt, this.bus);
    this.alarmSystem.update(this.world, dt, this.bus);
    this.vaultSystem.update(this.world, this.bus);
    this.missionSystem.update(this.world, dt, this.bus);

    this.bus.emit('loop.tick', { step: this.stepCount, dt });
  }

  // UI Command Methods (UI sends commands; never mutates World directly)
  public setPaused(paused: boolean): void {
    this.world.mission.paused = paused;
  }

  public closeActivePuzzle(): void {
    this.world.mission.activePuzzle = null;
  }

  public submitKeypadCode(doorId: string, code: string): { unlocked: boolean; alarmTriggered: boolean } {
    if (this.world.mission.outcome !== 'active') {
      return { unlocked: false, alarmTriggered: false };
    }
    if (code === this.world.inventory.keypadCode) {
      this.world.mission.activePuzzle = null;
      this.bus.emit('keypad.unlocked', { targetId: doorId });
      return { unlocked: true, alarmTriggered: false };
    }

    this.world.inventory.keypadAttempts += 1;
    const door = this.world.doors.find((d) => d.id === doorId);
    const dx = door ? door.tileX + 0.5 : this.world.player.x;
    const dy = door ? door.tileY + 0.5 : this.world.player.y;
    this.bus.emit('puzzle.error', { kind: 'keypad', x: dx, y: dy });

    if (this.world.inventory.keypadAttempts >= SECURITY_CONFIG.keypadMaxAttempts) {
      this.world.inventory.keypadAttempts = 0;
      this.bus.emit('alarm.raised', {
        level: 3,
        prevLevel: this.world.alarm.level,
        source: 'keypad_lockout',
        x: dx,
        y: dy,
      });
      return { unlocked: false, alarmTriggered: true };
    }

    return { unlocked: false, alarmTriggered: false };
  }

  public submitTerminalSuccess(terminalId: string): void {
    if (this.world.mission.outcome !== 'active') return;
    this.world.mission.activePuzzle = null;
    this.bus.emit('terminal.hacked', { targetId: terminalId });
  }

  public submitTerminalFail(terminalId: string): void {
    if (this.world.mission.outcome !== 'active') return;
    this.world.mission.activePuzzle = null;
    this.bus.emit('terminal.failed', { targetId: terminalId });
  }

  public submitVaultStageSuccess(stageIndex: number): void {
    if (this.world.mission.outcome !== 'active') return;
    this.bus.emit('vault.stage_completed', { stageIndex });
  }

  public submitVaultStageFail(kind: 'ring' | 'sequence' | 'wiring'): void {
    if (this.world.mission.outcome !== 'active') return;
    this.bus.emit('puzzle.error', {
      kind,
      x: this.world.vault.x,
      y: this.world.vault.y,
    });
  }

  public restoreCheckpoint(): boolean {
    const ok = restoreWorldCheckpoint(this.world);
    if (ok) {
      this.collisionSystem.reset();
      this.bus.emit('alarm.changed', { level: 0, lockdownRemaining: 0 });
    }
    return ok;
  }

  public dispose(): void {
    for (let i = 0; i < this.unsubs.length; i++) {
      this.unsubs[i]();
    }
    this.unsubs.length = 0;
    this.bus.clear();
  }
}
