import { DETECTION_CONFIG, GUARD_CONFIG } from '../config';
import type { GuardEntity, GuardStateName, World } from '../world/World';

export interface FsmTransitionResult {
  nextState: GuardStateName;
  enteredNewState: boolean;
  shouldRadio: boolean;
  caughtPlayer: boolean;
}

export function stepGuardFsm(
  guard: GuardEntity,
  world: World,
  dt: number,
  distToPlayer: number,
): FsmTransitionResult {
  let nextState: GuardStateName = guard.state;
  let shouldRadio = false;
  let caughtPlayer = false;

  const meter = guard.detectionMeter;

  // Immediate escalation to Chase if meter hits 100
  if (meter >= DETECTION_CONFIG.caughtThreshold && guard.state !== 'Chase') {
    nextState = 'Chase';
  } else if (
    meter >= DETECTION_CONFIG.suspiciousThreshold &&
    (guard.state === 'Patrol' || guard.state === 'Return' || guard.state === 'Search')
  ) {
    nextState = 'Suspicious';
  }

  if (nextState === guard.state) {
    switch (guard.state) {
      case 'Patrol':
        break;

      case 'Suspicious':
        guard.stateTimer += dt;
        if (guard.stateTimer >= GUARD_CONFIG.suspiciousHoldSeconds) {
          nextState = 'Investigate';
        }
        break;

      case 'Investigate': {
        const atTarget =
          Math.hypot(guard.x - guard.investigateX, guard.y - guard.investigateY) < 0.35;
        if (atTarget || guard.currentPath.length === 0) {
          guard.stateTimer += dt;
          if (guard.stateTimer >= GUARD_CONFIG.investigateHoldSeconds) {
            nextState = 'Return';
          }
        }
        break;
      }

      case 'Chase': {
        if (distToPlayer <= GUARD_CONFIG.catchDistanceTiles) {
          caughtPlayer = true;
        }
        // Check if guard is currently seeing player (decayDelayTimer stays topped up when seeing)
        const seeingNow = guard.decayDelayTimer >= DETECTION_CONFIG.decayDelaySeconds - dt * 1.5;
        if (seeingNow) {
          guard.chaseSightLostTimer = 0;
          guard.investigateX = guard.lastSeenPlayerX;
          guard.investigateY = guard.lastSeenPlayerY;
        } else {
          guard.chaseSightLostTimer += dt;
        }

        if (!guard.radioReported) {
          guard.chaseRadioTimer += dt;
          if (guard.chaseRadioTimer >= GUARD_CONFIG.chaseRadioSeconds) {
            guard.radioReported = true;
            shouldRadio = true;
          }
        }

        if (guard.chaseSightLostTimer >= GUARD_CONFIG.chaseLoseSightSeconds) {
          nextState = 'Search';
        }
        break;
      }

      case 'Search':
        guard.stateTimer += dt;
        if (guard.stateTimer >= GUARD_CONFIG.searchDurationSeconds) {
          nextState = 'Return';
        }
        break;

      case 'Return': {
        const home = guard.patrolPath[guard.patrolIndex] ?? {
          x: guard.patrolPath[0]?.x ?? guard.x,
          y: guard.patrolPath[0]?.y ?? guard.y,
        };
        if (Math.hypot(guard.x - home.x, guard.y - home.y) < 0.3 || guard.patrolPath.length === 0) {
          nextState = 'Patrol';
        }
        break;
      }
    }
  }

  const enteredNewState = nextState !== guard.state;
  if (enteredNewState) {
    guard.state = nextState;
    guard.stateTimer = 0;
    guard.currentPath = [];
    guard.pathIndex = 0;

    if (nextState === 'Chase') {
      guard.chaseSightLostTimer = 0;
      guard.chaseRadioTimer = 0;
      guard.radioReported = false;
      guard.investigateX = guard.lastSeenPlayerX;
      guard.investigateY = guard.lastSeenPlayerY;
    } else if (nextState === 'Investigate') {
      guard.investigateX = guard.lastSeenPlayerX || guard.investigateX;
      guard.investigateY = guard.lastSeenPlayerY || guard.investigateY;
    } else if (nextState === 'Search') {
      guard.searchPoints = [
        { x: guard.lastSeenPlayerX, y: guard.lastSeenPlayerY },
        { x: guard.lastSeenPlayerX + 1.5, y: guard.lastSeenPlayerY },
        { x: guard.lastSeenPlayerX - 1.5, y: guard.lastSeenPlayerY },
        { x: guard.lastSeenPlayerX, y: guard.lastSeenPlayerY + 1.5 },
      ].filter((pt) => {
        const tx = Math.floor(pt.x);
        const ty = Math.floor(pt.y);
        return world.grid.inBounds(tx, ty) && !world.grid.isSolid(tx, ty, true);
      });
      guard.searchIndex = 0;
    }
  }

  return { nextState, enteredNewState, shouldRadio, caughtPlayer };
}
