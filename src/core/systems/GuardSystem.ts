import { findTilePathAStar } from '../ai/astar';
import { stepGuardFsm } from '../ai/guardFsm';
import { getGuardSpeedForState } from '../ai/guardStates';
import { assignFlankPartner, scanForPlayerOpenedDoors } from '../ai/smartGuards';
import { DIFFICULTY_CONFIG, GUARD_CONFIG, INTERACTION_CONFIG, getStageDifficultyScale } from '../config';
import type { CoreEventMap, EventBus } from '../events';
import { angleDiffRad, normalizeAngleRad } from '../math/los';
import type { GuardEntity, World } from '../world/World';

export class GuardSystem {
  public update(world: World, dt: number, bus: EventBus<CoreEventMap>): void {
    if (world.mission.outcome !== 'active') return;

    const player = world.player;

    for (let i = 0; i < world.guards.length; i++) {
      const g = world.guards[i];
      if (g.neutralized || g.state === 'Neutralized') continue;
      const distToPlayer =
        player.hidingClosetId !== null && !player.seenEnteringCloset
          ? Infinity
          : Math.hypot(player.x - g.x, player.y - g.y);

      const fsmRes = stepGuardFsm(g, world, dt, distToPlayer, bus);

      if (fsmRes.enteredNewState) {
        bus.emit('guard.state', { guardId: g.id, state: g.state, x: g.x, y: g.y });
      }
      if (fsmRes.shouldRadio) {
        bus.emit('guard.radio', { guardId: g.id, x: g.x, y: g.y });
        assignFlankPartner(world, g, bus);
        bus.emit('alarm.raised', {
          level: 3,
          prevLevel: world.alarm.level,
          source: `${g.id}_radio`,
          x: g.lastSeenPlayerX,
          y: g.lastSeenPlayerY,
        });
      }
      if (fsmRes.caughtPlayer) {
        if (player.hidingClosetId !== null && player.seenEnteringCloset) {
          player.hidingClosetId = null;
        }
        world.mission.outcome = 'caught';
        world.mission.outcomeReason = 'caught_by_guard';
        world.mission.failAtX = player.x;
        world.mission.failAtY = player.y;
        bus.emit('mission.ended', {
          outcome: 'caught',
          reason: 'caught_by_guard',
          atX: player.x,
          atY: player.y,
        });
        return;
      }

      if (g.state === 'Patrol') {
        scanForPlayerOpenedDoors(world, g, bus);
      }

      this.updateMovement(g, world, dt, bus);
      this.updateFacing(g, world, dt);
    }
  }

  private updateMovement(
    g: GuardEntity,
    world: World,
    dt: number,
    bus: EventBus<CoreEventMap>,
  ): void {
    const baseSpeed = getGuardSpeedForState(g.state);
    const diffMult = DIFFICULTY_CONFIG[world.modifiers.difficulty ?? 'normal'].guardSpeedMultiplier;
    const speed = baseSpeed * diffMult * (world.modifiers.fastGuards ? 1.25 : 1);
    if (speed <= 0) {
      if (g.state === 'Suspicious') {
        g.targetFacingRad = Math.atan2(g.investigateY - g.y, g.investigateX - g.x);
      }
      return;
    }

    if (g.state === 'Patrol') {
      if (g.patrolPath.length <= 1) {
        return;
      }
      if (g.patrolPauseTimer > 0) {
        g.patrolPauseTimer -= dt;
        if (g.patrolPauseTimer <= GUARD_CONFIG.turnTelegraphSeconds && g.turnTelegraphTimer <= 0) {
          const nextIdx = (g.patrolIndex + 1) % g.patrolPath.length;
          const nextPt = g.patrolPath[nextIdx];
          g.targetFacingRad = Math.atan2(nextPt.y - g.y, nextPt.x - g.x);
          g.turnTelegraphTimer = GUARD_CONFIG.turnTelegraphSeconds;
        }
        if (g.patrolPauseTimer > 0) return;
        g.patrolIndex = (g.patrolIndex + 1) % g.patrolPath.length;
        g.currentPath = [];
      }

      const target = g.patrolPath[g.patrolIndex];
      this.followAStarTarget(g, world, target.x, target.y, speed, dt, bus, () => {
        g.patrolPauseTimer = GUARD_CONFIG.patrolPauseSeconds;
        const peekIdx = (g.patrolIndex + 1) % g.patrolPath.length;
        const peekPt = g.patrolPath[peekIdx];
        g.targetFacingRad = Math.atan2(peekPt.y - g.y, peekPt.x - g.x);
      });
    } else if (g.state === 'Investigate') {
      this.followAStarTarget(g, world, g.investigateX, g.investigateY, speed, dt, bus, () => {
        // Look left/right while investigating
        g.targetFacingRad = normalizeAngleRad(
          g.facingRad + Math.sin(g.stateTimer * 3.0) * 1.1,
        );
      });
    } else if (g.state === 'Chase') {
      this.followAStarTarget(
        g,
        world,
        g.lastSeenPlayerX,
        g.lastSeenPlayerY,
        speed,
        dt,
        bus,
      );
    } else if (g.state === 'Search') {
      const pt = g.searchPoints[g.searchIndex];
      if (!pt) return;
      this.followAStarTarget(g, world, pt.x, pt.y, speed, dt, bus, () => {
        g.searchIndex = (g.searchIndex + 1) % g.searchPoints.length;
      });
    } else if (g.state === 'Return') {
      const home = g.patrolPath[g.patrolIndex] ?? g.patrolPath[0];
      if (!home) return;
      this.followAStarTarget(g, world, home.x, home.y, speed, dt, bus);
    }
  }

  private followAStarTarget(
    g: GuardEntity,
    world: World,
    goalX: number,
    goalY: number,
    speed: number,
    dt: number,
    bus: EventBus<CoreEventMap>,
    onArrive?: () => void,
  ): void {
    const startTx = Math.floor(g.x);
    const startTy = Math.floor(g.y);
    const goalTx = Math.floor(goalX);
    const goalTy = Math.floor(goalY);

    if (
      g.currentPath.length === 0 ||
      g.pathIndex >= g.currentPath.length
    ) {
      g.currentPath = findTilePathAStar(world.grid, startTx, startTy, goalTx, goalTy, {
        allowLockedDoors: true,
      });
      g.pathIndex = 0;
    }

    const waypoint = g.currentPath[g.pathIndex] ?? { x: goalX, y: goalY };
    const dx = waypoint.x - g.x;
    const dy = waypoint.y - g.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 0.12) {
      g.x = waypoint.x;
      g.y = waypoint.y;
      g.pathIndex += 1;
      if (g.pathIndex >= g.currentPath.length) {
        g.currentPath = [];
        onArrive?.();
      }
      return;
    }

    const step = Math.min(dist, speed * dt);
    const nx = dx / dist;
    const ny = dy / dist;
    const nextX = g.x + nx * step;
    const nextY = g.y + ny * step;

    // Guards carry clearance passes for locked A/B/P doors & close them behind themselves
    const nextDoor = world.grid.getDoorAt(Math.floor(nextX), Math.floor(nextY));
    if (nextDoor && !nextDoor.open && nextDoor.color !== 'gate') {
      nextDoor.open = true;
      nextDoor.closeTimer = INTERACTION_CONFIG.doorAutoCloseDelaySeconds;
      bus.emit('door.opened', { doorId: nextDoor.id, x: nextDoor.tileX, y: nextDoor.tileY, by: g.id });
    }

    g.x = nextX;
    g.y = nextY;
    g.targetFacingRad = Math.atan2(ny, nx);
  }

  private updateFacing(g: GuardEntity, world: World, dt: number): void {
    if (g.turnTelegraphTimer > 0) {
      g.turnTelegraphTimer = Math.max(0, g.turnTelegraphTimer - dt);
    }
    const diff = angleDiffRad(g.facingRad, g.targetFacingRad);
    const stageTurn = getStageDifficultyScale(world.level.difficulty).turnSpeedMultiplier;
    const maxStep = GUARD_CONFIG.turnSpeedRadPerSec * stageTurn * dt;
    if (Math.abs(diff) <= maxStep) {
      g.facingRad = g.targetFacingRad;
    } else {
      g.facingRad = normalizeAngleRad(g.facingRad + Math.sign(diff) * maxStep);
    }
  }
}
