import Phaser from 'phaser';
import type { AudioManager } from '../../audio/AudioManager';
import {
  CAMERA_CONFIG,
  PALETTE,
  TILE_SIZE,
  computeCameraZoom,
} from '../../core/config';
import type { GameSimulation } from '../../core/simulation';
import { findNearestInteractable } from '../../core/systems/InteractionSystem';
import { DebugOverlay } from '../../debug/DebugOverlay';
import type { KeyboardInputAdapter } from '../../input/keyboard';
import { mergeInputIntents, type TouchInputAdapter } from '../../input/touch';
import type { ActivePuzzleDescriptor, HudSnapshot } from '../HudSnapshot';
import { FxView } from '../fx/FxView';
import { ensureBlueprintTextures } from '../textures/BlueprintTextures';
import { CameraView } from '../views/CameraView';
import { GuardView } from '../views/GuardView';
import { LaserView } from '../views/LaserView';
import { MapView } from '../views/MapView';
import { PlayerView } from '../views/PlayerView';
import { VisionConeView } from '../views/VisionConeView';

export const PLAY_SCENE_KEY = 'PlayScene';

export interface PlaySceneCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onPauseToggle: () => void;
  onMapToggle: () => void;
}

export class PlayScene extends Phaser.Scene {
  private mapView: MapView | null = null;
  private visionConeView: VisionConeView | null = null;
  private laserView: LaserView | null = null;
  private cameraView: CameraView | null = null;
  private guardView: GuardView | null = null;
  private playerView: PlayerView | null = null;
  private fxView: FxView | null = null;
  private debugOverlay: DebugOverlay | null = null;
  private aimReticle: Phaser.GameObjects.Arc | null = null;

  private activePuzzleDesc: ActivePuzzleDescriptor | null = null;
  private noticeKey: string | null = null;
  private noticeTimer = 0;
  private hudEmitAccum = 0;
  private decoyAimArmed = false;
  private queuedToolAim: { x: number; y: number } | null = null;
  private timeScale = 1;
  private reducedMotion = false;
  private unsubs: Array<() => void> = [];

  constructor(
    private readonly sim: GameSimulation,
    private readonly keyboard: KeyboardInputAdapter,
    private readonly touch: TouchInputAdapter,
    private readonly audio: AudioManager,
    private readonly callbacks: PlaySceneCallbacks,
    initialReducedMotion = false,
  ) {
    super({ key: PLAY_SCENE_KEY });
    this.reducedMotion = initialReducedMotion;
  }

  public setReducedMotion(value: boolean): void {
    this.reducedMotion = value;
    this.fxView?.setReducedMotion(value);
  }

  public setDebugTimeScale(scale: number): void {
    if (import.meta.env.DEV) {
      this.timeScale = Math.max(0.25, Math.min(4, scale));
    }
  }

  public armDecoyAim(): void {
    if (this.sim.world.inventory.tools.decoy <= 0 || this.sim.world.modifiers.disableTools) return;
    if (this.decoyAimArmed) {
      // Pressing a second time throws immediately in facing direction
      this.decoyAimArmed = false;
      this.touch.triggerTool(1);
    } else {
      this.decoyAimArmed = true;
    }
    this.emitHudNow();
  }

  public create(): void {
    ensureBlueprintTextures(this);
    this.cameras.main.setBackgroundColor(PALETTE.backgroundNum);
    this.applyCameraZoom(this.scale.width, this.scale.height);

    const w = this.sim.world;
    this.mapView = new MapView(this, w);
    this.visionConeView = new VisionConeView(this);
    this.laserView = new LaserView(this);
    this.cameraView = new CameraView(this, w);
    this.guardView = new GuardView(this, w);
    this.playerView = new PlayerView(this, w);
    this.fxView = new FxView(this, this.sim.bus);
    this.fxView.setReducedMotion(this.reducedMotion);
    this.debugOverlay = new DebugOverlay(this);

    this.aimReticle = this.add
      .circle(0, 0, 14, PALETTE.warningNum, 0.25)
      .setStrokeStyle(2, PALETTE.warningNum, 0.9)
      .setDepth(15)
      .setVisible(false);

    // Center camera immediately on player spawn
    this.cameras.main.centerOn(w.player.x * TILE_SIZE, w.player.y * TILE_SIZE);

    this.unsubs.push(
      this.audio.bindWorldBus(this.sim.bus),
      this.sim.bus.on('puzzle.open', (ev) => {
        this.activePuzzleDesc = { ...ev };
        this.emitHudNow();
      }),
      this.sim.bus.on('vault.opened', () => {
        this.activePuzzleDesc = null;
        this.emitHudNow();
      }),
      this.sim.bus.on('keypad.unlocked', () => {
        this.activePuzzleDesc = null;
        this.emitHudNow();
      }),
      this.sim.bus.on('terminal.hacked', () => {
        this.activePuzzleDesc = null;
        this.emitHudNow();
      }),
      this.sim.bus.on('terminal.failed', () => {
        this.activePuzzleDesc = null;
        this.noticeKey = 'terminal_locked';
        this.noticeTimer = 2.0;
        this.emitHudNow();
      }),
      this.sim.bus.on('feedback.notice', (ev) => {
        this.noticeKey = ev.key;
        this.noticeTimer = 2.0;
        this.emitHudNow();
      }),
      this.sim.bus.on('alarm.changed', () => {
        this.emitHudNow();
      }),
      this.sim.bus.on('item.collected', () => {
        this.emitHudNow();
      }),
      this.sim.bus.on('mission.ended', () => {
        this.activePuzzleDesc = null;
        this.emitHudNow();
      }),
    );

    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown, this);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanupScene, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.cleanupScene, this);

    this.syncAllViews(1, true);
    this.emitHudNow();
  }

  public override update(_time: number, deltaMs: number): void {
    const dtSec = Math.min(0.1, (deltaMs / 1000) * this.timeScale);

    if (this.noticeTimer > 0) {
      this.noticeTimer = Math.max(0, this.noticeTimer - dtSec);
      if (this.noticeTimer === 0) {
        this.noticeKey = null;
      }
    }

    const kbIntent = this.keyboard.sampleIntent();
    const touchIntent = this.touch.sampleIntent();
    let merged = mergeInputIntents(kbIntent, touchIntent);

    if (merged.pausePressed) {
      this.callbacks.onPauseToggle();
    }
    if (merged.mapTogglePressed) {
      this.callbacks.onMapToggle();
    }

    // Arm decoy targeting reticle on keyboard Digit1 unless second press or aim tile ready
    if (merged.selectedTool === 1 && !this.queuedToolAim) {
      if (!this.decoyAimArmed) {
        this.decoyAimArmed = true;
        merged = { ...merged, selectedTool: null };
        this.emitHudNow();
      } else {
        this.decoyAimArmed = false;
      }
    }

    if (this.queuedToolAim) {
      merged = {
        ...merged,
        selectedTool: 1,
        toolAimTile: this.queuedToolAim,
      };
      this.queuedToolAim = null;
      this.decoyAimArmed = false;
    }

    this.sim.setIntent(merged);
    this.sim.advanceFrame(dtSec);

    if (this.sim.world.mission.activePuzzle === null && this.activePuzzleDesc !== null) {
      this.activePuzzleDesc = null;
    }

    this.updateCameraFollow(dtSec);
    this.syncAllViews(dtSec, false);

    // Throttle React HUD emissions to max 10 Hz
    this.hudEmitAccum += deltaMs / 1000;
    if (this.hudEmitAccum >= 0.1) {
      this.hudEmitAccum = 0;
      this.emitHudNow();
    }
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    this.audio.unlock();
    if (!this.decoyAimArmed) return;
    if (this.sim.world.mission.paused || this.sim.world.mission.outcome !== 'active') return;

    const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const tx = Math.floor(worldPt.x / TILE_SIZE);
    const ty = Math.floor(worldPt.y / TILE_SIZE);
    this.queuedToolAim = { x: tx, y: ty };
  }

  private updateCameraFollow(dt: number): void {
    const p = this.sim.world.player;
    const targetX = p.x * TILE_SIZE;
    const targetY = p.y * TILE_SIZE;
    const cam = this.cameras.main;
    if (this.reducedMotion) {
      cam.centerOn(targetX, targetY);
      return;
    }
    const alpha = Math.min(1, CAMERA_CONFIG.followLerp * dt);
    const curX = cam.scrollX + cam.width * 0.5;
    const curY = cam.scrollY + cam.height * 0.5;
    cam.centerOn(
      curX + (targetX - curX) * alpha,
      curY + (targetY - curY) * alpha,
    );
  }

  private syncAllViews(dt: number, forceCones: boolean): void {
    const w = this.sim.world;
    this.mapView?.sync(w, this.reducedMotion);
    this.visionConeView?.sync(w, dt, forceCones);
    this.laserView?.sync(w);
    this.cameraView?.sync(w);
    this.guardView?.sync(w, this.reducedMotion);
    this.playerView?.sync(w, this.reducedMotion);
    this.fxView?.sync(w);
    this.debugOverlay?.sync(w);

    if (this.aimReticle) {
      this.aimReticle.setVisible(this.decoyAimArmed);
      if (this.decoyAimArmed) {
        const ptr = this.input.activePointer;
        const pt = this.cameras.main.getWorldPoint(ptr.x, ptr.y);
        this.aimReticle.setPosition(pt.x, pt.y);
      }
    }
  }

  public emitHudNow(): void {
    const w = this.sim.world;
    let maxMeter = 0;
    for (let i = 0; i < w.guards.length; i++) {
      if (w.guards[i].detectionMeter > maxMeter) maxMeter = w.guards[i].detectionMeter;
    }
    for (let i = 0; i < w.cameras.length; i++) {
      if (w.cameras[i].detectionMeter > maxMeter) maxMeter = w.cameras[i].detectionMeter;
    }

    const tileSlice: Array<HudSnapshot['minimap']['tiles'][number]> = [];
    for (let y = 0; y < w.grid.height; y++) {
      for (let x = 0; x < w.grid.width; x++) {
        tileSlice.push(w.grid.getTile(x, y));
      }
    }

    this.callbacks.onHudUpdate({
      levelId: w.level.id,
      elapsedSeconds: w.mission.elapsedSeconds,
      parSeconds: w.level.parSeconds,
      paused: w.mission.paused,
      alarmLevel: w.alarm.level,
      highestAlarmReached: w.alarm.highestLevelReached,
      lockdownRemaining: w.alarm.lockdownTimer,
      maxDetectionMeter: maxMeter,
      redKey: w.inventory.redKey,
      blueKey: w.inventory.blueKey,
      noteRead: w.inventory.noteRead,
      keypadCode: w.inventory.keypadCode,
      keypadAttempts: w.inventory.keypadAttempts,
      lootCollected: w.inventory.lootCollected,
      lootTotal: w.inventory.lootTotal,
      tools: { ...w.inventory.tools },
      decoyAimArmed: this.decoyAimArmed,
      scannerTimer: w.inventory.scannerTimer,
      vaultOpened: w.vault.opened,
      vaultCompletedStages: w.vault.completedStages,
      vaultTotalStages: w.vault.stages.length,
      hasCheckpoint: w.mission.lastCheckpoint !== null,
      mandatoryAllLoot: w.modifiers.mandatoryAllLoot,
      nearestInteractable: findNearestInteractable(w),
      activePuzzle: this.activePuzzleDesc,
      outcome: w.mission.outcome,
      outcomeReason: w.mission.outcomeReason,
      failAtX: w.mission.failAtX,
      failAtY: w.mission.failAtY,
      playerX: w.player.x,
      playerY: w.player.y,
      gait: w.player.gait,
      hiding: w.player.hidingClosetId !== null,
      noticeKey: this.noticeKey,
      minimap: {
        width: w.grid.width,
        height: w.grid.height,
        tiles: tileSlice,
        exitX: w.mission.exitX,
        exitY: w.mission.exitY,
        vaultX: w.vault.x,
        vaultY: w.vault.y,
        doors: w.doors.map((d) => ({ ...d })),
        guards: w.guards.map((g) => ({ id: g.id, x: g.x, y: g.y, state: g.state })),
        cameras: w.cameras.map((c) => ({
          id: c.id,
          x: c.x,
          y: c.y,
          disabled: c.permanentlyDisabled || c.disabledTimer > 0,
        })),
        collectibles: w.collectibles.map((c) => ({
          id: c.id,
          kind: c.kind,
          x: c.x,
          y: c.y,
          collected: c.collected,
        })),
      },
    });
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.applyCameraZoom(gameSize.width, gameSize.height);
  }

  private applyCameraZoom(width: number, height: number): void {
    this.cameras.main.setZoom(computeCameraZoom(width, height));
  }

  private cleanupScene(): void {
    this.input.off(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown, this);
    this.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    for (const u of this.unsubs) u();
    this.unsubs = [];
    this.mapView?.destroy();
    this.visionConeView?.destroy();
    this.laserView?.destroy();
    this.cameraView?.destroy();
    this.guardView?.destroy();
    this.playerView?.destroy();
    this.fxView?.destroy();
    this.debugOverlay?.destroy();
    this.aimReticle?.destroy();
  }
}
