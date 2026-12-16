import { ALARM_CONFIG, DETECTION_CONFIG } from '../config';
import type { CoreEventMap, EventBus } from '../events';
import type { World } from '../world/World';

export function restoreWorldCheckpoint(world: World): boolean {
  const snap = world.mission.lastCheckpoint;
  if (!snap) return false;

  world.player.x = snap.x;
  world.player.y = snap.y;
  world.player.vx = 0;
  world.player.vy = 0;
  world.player.gait = 'idle';
  world.player.hidingClosetId = null;
  world.player.closetMode = 'none';
  world.player.closetTargetId = null;
  world.player.seenEnteringCloset = false;

  world.inventory.redKey = snap.redKey;
  world.inventory.blueKey = snap.blueKey;
  world.inventory.noteRead = snap.noteRead;

  let loot = 0;
  for (let i = 0; i < world.collectibles.length; i++) {
    const item = world.collectibles[i];
    item.collected = snap.lootCollectedIds.includes(item.id);
    if (item.collected && item.kind === 'loot') {
      loot += item.value;
    }
  }
  world.inventory.lootCollected = loot;

  for (let i = 0; i < world.doors.length; i++) {
    const d = world.doors[i];
    d.open = snap.openedDoorIds.includes(d.id);
    d.closeTimer = 0;
  }

  world.vault.opened = snap.vaultOpened;
  world.vault.completedStages = snap.vaultCompletedStages;

  // Reset alarm to 0, but NEVER clear highestLevelReached (Ghost star cannot be reclaimed)
  world.alarm.level = 0;
  world.alarm.cooldownTimer = 0;
  world.alarm.lockdownActive = false;
  world.alarm.lockdownTimer = ALARM_CONFIG.lockdownDurationSeconds;

  for (let i = world.guards.length - 1; i >= 0; i--) {
    const g = world.guards[i];
    if (g.isReinforcement) {
      world.guards.splice(i, 1);
      continue;
    }
    const home = g.patrolPath[0];
    if (home) {
      g.x = home.x;
      g.y = home.y;
    }
    g.state = 'Patrol';
    g.detectionMeter = 0;
    g.decayDelayTimer = 0;
    g.currentPath = [];
    g.patrolIndex = 0;
    g.patrolPauseTimer = 0;
  }
  world.alarm.reinforcementSpawned = false;

  for (let i = 0; i < world.cameras.length; i++) {
    world.cameras[i].detectionMeter = 0;
    world.cameras[i].decayDelayTimer = 0;
  }

  world.mission.outcome = 'active';
  world.mission.outcomeReason = '';
  world.mission.activePuzzle = null;
  return true;
}

export class MissionSystem {
  public update(world: World, dt: number, bus: EventBus<CoreEventMap>): void {
    if (world.mission.outcome !== 'active') return;
    if (world.mission.paused) return;

    world.mission.elapsedSeconds += dt;
    if (world.player.gait === 'run') {
      world.mission.ranDuringMission = true;
    }

    // Trigger checkpoints in L09 / L10
    for (let i = 0; i < world.mission.checkpoints.length; i++) {
      const cp = world.mission.checkpoints[i];
      if (cp.triggered) continue;
      if (Math.hypot(world.player.x - cp.x, world.player.y - cp.y) <= 1.2) {
        cp.triggered = true;
        world.mission.lastCheckpoint = {
          x: cp.x,
          y: cp.y,
          redKey: world.inventory.redKey,
          blueKey: world.inventory.blueKey,
          noteRead: world.inventory.noteRead,
          lootCollectedIds: world.collectibles.filter((c) => c.collected).map((c) => c.id),
          openedDoorIds: world.doors.filter((d) => d.open).map((d) => d.id),
          vaultOpened: world.vault.opened,
          vaultCompletedStages: world.vault.completedStages,
        };
        bus.emit('checkpoint.reached', { x: cp.x, y: cp.y });
      }
    }

    // Handle Akkar mode demolition countdown & facility explosions
    if (world.modifiers.akkarMode && world.akkarDemolitionArmed) {
      world.akkarDemolitionCountdown = Math.max(0, world.akkarDemolitionCountdown - dt);
      if (world.rng.next() < 0.08) {
        const rx = world.rng.nextInt(1, Math.max(1, world.grid.width - 2));
        const ry = world.rng.nextInt(1, Math.max(1, world.grid.height - 2));
        bus.emit('facility.explosion', { x: rx, y: ry, radius: 2 });
      }
      if (world.akkarDemolitionCountdown <= 0) {
        world.mission.outcome = 'lockdown';
        world.mission.outcomeReason = 'facility_detonated';
        world.mission.failAtX = world.player.x;
        world.mission.failAtY = world.player.y;
        bus.emit('mission.ended', {
          outcome: 'lockdown',
          reason: 'facility_detonated',
          atX: world.player.x,
          atY: world.player.y,
        });
        return;
      }
    }

    // Check victory condition: vault opened + mandatory loot (if daily modifier) + reach Exit E
    const lootReady =
      !world.modifiers.mandatoryAllLoot ||
      world.inventory.lootCollected >= world.inventory.lootTotal;

    const akkarVictoryReady =
      Boolean(world.modifiers.akkarMode) &&
      (world.akkarDemolitionArmed || world.guards.every((g) => g.neutralized || g.state === 'Neutralized'));

    if ((world.vault.opened && lootReady) || akkarVictoryReady) {
      const distToExit = Math.hypot(
        world.player.x - world.mission.exitX,
        world.player.y - world.mission.exitY,
      );
      if (distToExit <= DETECTION_CONFIG.pointBlankTiles + 0.15) {
        world.mission.outcome = 'victory';
        world.mission.outcomeReason = world.modifiers.akkarMode ? 'akkar_annihilation' : 'escaped';
        world.mission.activePuzzle = null;
        bus.emit('mission.ended', {
          outcome: 'victory',
          reason: world.modifiers.akkarMode ? 'akkar_annihilation' : 'escaped',
          atX: world.player.x,
          atY: world.player.y,
        });
      }
    }
  }
}
