import { castRayDDA, isWithinCone } from '../math/los';
import type { CoreEventMap, EventBus } from '../events';
import type { GuardEntity, World } from '../world/World';
import { findTilePathAStar } from './astar';

export function buildSmartSearchPoints(
  world: World,
  guard: GuardEntity,
): Array<{ x: number; y: number }> {
  const originX = guard.lastSeenPlayerX || guard.investigateX || guard.x;
  const originY = guard.lastSeenPlayerY || guard.investigateY || guard.y;
  const candidates: Array<{ x: number; y: number; priority: number }> = [];

  const addIfWalkable = (x: number, y: number, priority: number) => {
    const tx = Math.floor(x);
    const ty = Math.floor(y);
    if (!world.grid.inBounds(tx, ty)) return;
    if (world.grid.isSolid(tx, ty, true)) return;
    const cx = tx + 0.5;
    const cy = ty + 0.5;
    if (candidates.some((c) => Math.hypot(c.x - cx, c.y - cy) < 0.8)) return;
    candidates.push({ x: cx, y: cy, priority });
  };

  addIfWalkable(originX, originY, 100);

  // Check adjacent tiles next to nearby hiding closets (H)
  for (let i = 0; i < world.closets.length; i++) {
    const closet = world.closets[i];
    const dist = Math.hypot(closet.x - originX, closet.y - originY);
    if (dist <= 4.5) {
      const dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      for (const [dx, dy] of dirs) {
        addIfWalkable(closet.tileX + dx + 0.5, closet.tileY + dy + 0.5, 90 - dist);
      }
    }
  }

  // Check nearby shadow cover tiles ('s')
  const oTx = Math.floor(originX);
  const oTy = Math.floor(originY);
  for (let dy = -3; dy <= 3; dy++) {
    for (let dx = -3; dx <= 3; dx++) {
      const tx = oTx + dx;
      const ty = oTy + dy;
      if (!world.grid.inBounds(tx, ty)) continue;
      if (world.grid.isShadow(tx, ty)) {
        const dist = Math.hypot(dx, dy);
        addIfWalkable(tx + 0.5, ty + 0.5, 75 - dist);
      }
    }
  }

  // Cardinal fallback corridor points
  addIfWalkable(originX + 1.5, originY, 40);
  addIfWalkable(originX - 1.5, originY, 40);
  addIfWalkable(originX, originY + 1.5, 40);
  addIfWalkable(originX, originY - 1.5, 40);

  candidates.sort((a, b) => b.priority - a.priority);
  return candidates.slice(0, 5).map(({ x, y }) => ({ x, y }));
}

export function adaptGuardPatrol(
  world: World,
  guard: GuardEntity,
  hotspotX: number,
  hotspotY: number,
  kind: 'hotspot' | 'reverse' | 'door' | 'flank' | 'skeptic',
  bus?: EventBus<CoreEventMap>,
): boolean {
  const tx = Math.floor(hotspotX);
  const ty = Math.floor(hotspotY);
  if (!world.grid.inBounds(tx, ty) || world.grid.isSolid(tx, ty, true)) {
    return false;
  }

  const hx = tx + 0.5;
  const hy = ty + 0.5;

  world.guardMemory.incidents.push({
    x: hx,
    y: hy,
    kind,
    simTime: world.simTime,
  });
  if (world.guardMemory.incidents.length > 12) {
    world.guardMemory.incidents.shift();
  }

  if (guard.patrolPath.length < 2) {
    return false;
  }

  let changed = false;
  const nearExisting = guard.patrolPath.some((pt) => Math.hypot(pt.x - hx, pt.y - hy) < 1.5);
  const maxLen = guard.basePatrolPath.length + 1;

  if (!nearExisting) {
    const path = findTilePathAStar(
      world.grid,
      Math.floor(guard.x),
      Math.floor(guard.y),
      tx,
      ty,
      { allowLockedDoors: true },
    );
    if (path.length > 0) {
      if (guard.patrolPath.length >= maxLen && guard.patrolPath.length > guard.basePatrolPath.length) {
        guard.patrolPath.pop();
      }
      guard.patrolPath.push({ x: hx, y: hy });
      changed = true;
    }
  }

  // Flip patrol loop direction periodically after disturbances so timing cannot be blindly memorized
  if (guard.checkedHotspotCount % 2 === 1 && guard.patrolPath.length >= 3) {
    guard.patrolPath.reverse();
    guard.patrolIndex = Math.max(0, guard.patrolPath.length - 1 - (guard.patrolIndex % guard.patrolPath.length));
    changed = true;
  }

  if (changed) {
    guard.patrolAdapted = true;
    guard.checkedHotspotCount += 1;
    if (!world.guardMemory.adaptedGuardIds.includes(guard.id)) {
      world.guardMemory.adaptedGuardIds.push(guard.id);
    }
    bus?.emit('guard.adapted', { guardId: guard.id, kind, x: hx, y: hy });
  }
  return changed;
}

export function scanForPlayerOpenedDoors(
  world: World,
  guard: GuardEntity,
  bus: EventBus<CoreEventMap>,
): void {
  if (guard.state !== 'Patrol' || world.guardMemory.playerOpenedDoorIds.length === 0) {
    return;
  }

  for (let i = 0; i < world.doors.length; i++) {
    const door = world.doors[i];
    if (!door.open || door.color === 'gate') continue;
    if (!world.guardMemory.playerOpenedDoorIds.includes(door.id)) continue;

    const dx = door.tileX + 0.5;
    const dy = door.tileY + 0.5;
    if (!isWithinCone(guard.x, guard.y, guard.facingRad, guard.visionFovRad * 0.5, dx, dy, guard.visionRange)) {
      continue;
    }

    const los = castRayDDA(guard.x, guard.y, dx, dy, (cx, cy) => {
      if (cx === door.tileX && cy === door.tileY) return false;
      return world.grid.isOpaque(cx, cy);
    });
    if (!los.clear) continue;

    // Guard spotted an unlocked/open security door left behind by intruder
    const idx = world.guardMemory.playerOpenedDoorIds.indexOf(door.id);
    if (idx >= 0) world.guardMemory.playerOpenedDoorIds.splice(idx, 1);

    guard.state = 'Suspicious';
    guard.stateTimer = 0;
    guard.investigateKind = 'door';
    guard.investigateX = dx;
    guard.investigateY = dy;
    guard.targetFacingRad = Math.atan2(dy - guard.y, dx - guard.x);
    guard.detectionMeter = Math.max(guard.detectionMeter, 35);
    guard.currentPath = [];

    // Schedule door to re-latch after guard inspects threshold
    door.closeTimer = Math.max(door.closeTimer, 3.0);

    bus.emit('guard.state', { guardId: guard.id, state: guard.state, x: guard.x, y: guard.y });
    bus.emit('guard.adapted', { guardId: guard.id, kind: 'door', x: dx, y: dy });
    return;
  }
}

export function assignFlankPartner(
  world: World,
  chasingGuard: GuardEntity,
  bus: EventBus<CoreEventMap>,
): void {
  const candidates = world.guards
    .filter(
      (other) =>
        other.id !== chasingGuard.id &&
        !other.neutralized &&
        other.state !== 'Neutralized' &&
        (other.state === 'Patrol' || other.state === 'Return'),
    )
    .sort(
      (a, b) =>
        Math.hypot(a.x - chasingGuard.lastSeenPlayerX, a.y - chasingGuard.lastSeenPlayerY) -
        Math.hypot(b.x - chasingGuard.lastSeenPlayerX, b.y - chasingGuard.lastSeenPlayerY),
    );

  const partner = candidates[0];
  if (!partner) return;

  // Choose an intercept objective: midpoint toward Vault or Exit depending on vault state
  const anchorX = world.vault.opened ? world.mission.exitX : world.vault.x;
  const anchorY = world.vault.opened ? world.mission.exitY : world.vault.y;
  const midX = Math.floor((chasingGuard.lastSeenPlayerX + anchorX) * 0.5);
  const midY = Math.floor((chasingGuard.lastSeenPlayerY + anchorY) * 0.5);

  let targetX = chasingGuard.lastSeenPlayerX;
  let targetY = chasingGuard.lastSeenPlayerY;
  if (world.grid.inBounds(midX, midY) && !world.grid.isSolid(midX, midY, true)) {
    const path = findTilePathAStar(
      world.grid,
      Math.floor(partner.x),
      Math.floor(partner.y),
      midX,
      midY,
      { allowLockedDoors: true },
    );
    if (path.length > 0) {
      targetX = midX + 0.5;
      targetY = midY + 0.5;
    }
  }

  partner.state = 'Investigate';
  partner.stateTimer = 0;
  partner.investigateKind = 'flank';
  partner.investigateX = targetX;
  partner.investigateY = targetY;
  partner.currentPath = [];
  partner.pathIndex = 0;
  partner.patrolAdapted = true;
  if (!world.guardMemory.adaptedGuardIds.includes(partner.id)) {
    world.guardMemory.adaptedGuardIds.push(partner.id);
  }

  bus.emit('guard.state', { guardId: partner.id, state: partner.state, x: partner.x, y: partner.y });
  bus.emit('guard.adapted', { guardId: partner.id, kind: 'flank', x: targetX, y: targetY });
}
