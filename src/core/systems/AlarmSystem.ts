import { ALARM_CONFIG, GUARD_CONFIG } from '../config';
import type { AlarmLevel, CoreEventMap, EventBus } from '../events';
import { degToRad } from '../math/los';
import type { World } from '../world/World';

export class AlarmSystem {
  private subscribed = false;
  private readonly pendingRaises: Array<{ level: AlarmLevel; source: string; x: number; y: number }> = [];

  public bind(bus: EventBus<CoreEventMap>): () => void {
    if (this.subscribed) return () => {};
    this.subscribed = true;
    const unsub = bus.on('alarm.raised', (ev) => {
      this.pendingRaises.push({ level: ev.level, source: ev.source, x: ev.x, y: ev.y });
    });
    return () => {
      this.subscribed = false;
      this.pendingRaises.length = 0;
      unsub();
    };
  }

  public update(world: World, dt: number, bus: EventBus<CoreEventMap>): void {
    const alarm = world.alarm;
    if (world.mission.outcome !== 'active') return;

    while (this.pendingRaises.length > 0) {
      const ev = this.pendingRaises.shift()!;
      this.handleRaise(world, ev.level, ev.x, ev.y, bus);
    }

    const anyChasing = world.guards.some((g) => g.state === 'Chase');
    const anyAlert = world.guards.some(
      (g) => g.state === 'Suspicious' || g.state === 'Investigate' || g.state === 'Search',
    );
    const anySeeing = world.guards.some((g) => g.detectionMeter >= 35) || world.cameras.some((c) => c.detectionMeter >= 35);

    if (alarm.lockdownActive) {
      alarm.lockdownTimer = Math.max(0, alarm.lockdownTimer - dt);
      bus.emit('alarm.changed', { level: 4, lockdownRemaining: alarm.lockdownTimer });
      if (alarm.lockdownTimer <= 0) {
        world.mission.outcome = 'lockdown';
        world.mission.outcomeReason = 'lockdown_timeout';
        world.mission.failAtX = world.player.x;
        world.mission.failAtY = world.player.y;
        bus.emit('mission.ended', {
          outcome: 'lockdown',
          reason: 'lockdown_timeout',
          atX: world.player.x,
          atY: world.player.y,
        });
      }
      return;
    }

    if (alarm.level === 3) {
      if (!anyChasing && !anySeeing) {
        alarm.cooldownTimer -= dt;
        if (alarm.cooldownTimer <= 0) {
          alarm.level = 2;
          alarm.cooldownTimer = ALARM_CONFIG.level2CoolDownSeconds;
          bus.emit('alarm.changed', { level: 2, lockdownRemaining: 0 });
        }
      } else {
        alarm.cooldownTimer = ALARM_CONFIG.level3CoolDownSeconds;
      }
    } else if (alarm.level === 2) {
      if (!anyChasing && !anySeeing) {
        alarm.cooldownTimer -= dt;
        if (alarm.cooldownTimer <= 0) {
          alarm.level = anyAlert ? 1 : 0;
          bus.emit('alarm.changed', { level: alarm.level, lockdownRemaining: 0 });
        }
      } else {
        alarm.cooldownTimer = ALARM_CONFIG.level2CoolDownSeconds;
      }
    } else if (alarm.level === 1 && !anyAlert && !anySeeing) {
      alarm.level = 0;
      bus.emit('alarm.changed', { level: 0, lockdownRemaining: 0 });
    }
  }

  private handleRaise(
    world: World,
    requestedLevel: AlarmLevel,
    x: number,
    y: number,
    bus: EventBus<CoreEventMap>,
  ): void {
    const alarm = world.alarm;

    if (world.modifiers.ghostOnly && requestedLevel >= 2) {
      alarm.level = requestedLevel;
      if (requestedLevel > alarm.highestLevelReached) {
        alarm.highestLevelReached = requestedLevel;
      }
      world.mission.outcome = 'caught';
      world.mission.outcomeReason = 'ghost_protocol';
      world.mission.failAtX = world.player.x;
      world.mission.failAtY = world.player.y;
      bus.emit('alarm.changed', { level: alarm.level, lockdownRemaining: 0 });
      bus.emit('mission.ended', {
        outcome: 'caught',
        reason: 'ghost_protocol',
        atX: world.player.x,
        atY: world.player.y,
      });
      return;
    }

    // Second Level-3 alarm in L09+ triggers Level 4 Lockdown
    if (
      requestedLevel >= 3 &&
      alarm.level >= 3 &&
      world.level.id >= ALARM_CONFIG.lockdownFirstLevel &&
      !alarm.lockdownActive
    ) {
      this.triggerLockdown(world, bus);
      return;
    }

    if (requestedLevel <= alarm.level) {
      if (alarm.level === 2) alarm.cooldownTimer = ALARM_CONFIG.level2CoolDownSeconds;
      if (alarm.level === 3) alarm.cooldownTimer = ALARM_CONFIG.level3CoolDownSeconds;
      return;
    }

    alarm.level = requestedLevel;
    if (requestedLevel > alarm.highestLevelReached) {
      alarm.highestLevelReached = requestedLevel;
    }

    if (requestedLevel === 2) {
      alarm.cooldownTimer = ALARM_CONFIG.level2CoolDownSeconds;
    } else if (requestedLevel === 3) {
      alarm.cooldownTimer = ALARM_CONFIG.level3CoolDownSeconds;
      // Direct up to 2 nearest guards toward the alarm coordinates
      const sorted = [...world.guards].sort(
        (a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y),
      );
      for (let i = 0; i < Math.min(2, sorted.length); i++) {
        const g = sorted[i];
        if (g.state !== 'Chase') {
          g.state = 'Investigate';
          g.stateTimer = 0;
          g.investigateX = x;
          g.investigateY = y;
          g.currentPath = [];
          bus.emit('guard.state', { guardId: g.id, state: g.state, x: g.x, y: g.y });
        }
      }
    }

    bus.emit('alarm.changed', { level: alarm.level, lockdownRemaining: 0 });
  }

  private triggerLockdown(world: World, bus: EventBus<CoreEventMap>): void {
    const alarm = world.alarm;
    alarm.level = 4;
    alarm.highestLevelReached = 4;
    alarm.lockdownActive = true;
    alarm.lockdownTimer = ALARM_CONFIG.lockdownDurationSeconds;

    // Close all M security gates
    for (const d of world.doors) {
      if (d.color === 'gate' && d.open) {
        d.open = false;
        bus.emit('door.closed', { doorId: d.id, x: d.tileX, y: d.tileY });
      }
    }

    // Spawn 1 reinforcement guard at exit E
    if (!alarm.reinforcementSpawned) {
      alarm.reinforcementSpawned = true;
      world.guards.push({
        id: 'reinforcement',
        isChief: false,
        x: world.mission.exitX,
        y: world.mission.exitY,
        radius: GUARD_CONFIG.radiusTiles,
        facingRad: 0,
        targetFacingRad: 0,
        turnTelegraphTimer: 0,
        state: 'Investigate',
        detectionMeter: 0,
        decayDelayTimer: 0,
        patrolPath: [{ x: world.mission.exitX, y: world.mission.exitY }],
        basePatrolPath: [{ x: world.mission.exitX, y: world.mission.exitY }],
        patrolIndex: 0,
        patrolPauseTimer: 0,
        currentPath: [],
        pathIndex: 0,
        stateTimer: 0,
        investigateX: world.player.x,
        investigateY: world.player.y,
        investigateKind: 'flank',
        lastSeenPlayerX: world.player.x,
        lastSeenPlayerY: world.player.y,
        chaseSightLostTimer: 0,
        chaseRadioTimer: 0,
        radioReported: false,
        searchPoints: [],
        searchIndex: 0,
        visionRange: GUARD_CONFIG.visionRange,
        visionFovRad: degToRad(GUARD_CONFIG.visionFovDeg),
        fillRate: GUARD_CONFIG.fillRate,
        isReinforcement: true,
        patrolAdapted: true,
        decoySkepticism: 1,
        checkedHotspotCount: 0,
      });
    }

    bus.emit('alarm.changed', { level: 4, lockdownRemaining: alarm.lockdownTimer });
  }
}
