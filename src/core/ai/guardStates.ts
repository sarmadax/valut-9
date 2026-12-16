import { GUARD_CONFIG } from '../config';
import type { GuardStateName } from '../world/World';

export function getGuardSpeedForState(state: GuardStateName): number {
  switch (state) {
    case 'Patrol':
      return GUARD_CONFIG.patrolSpeed;
    case 'Suspicious':
      return 0;
    case 'Investigate':
      return GUARD_CONFIG.investigateSpeed;
    case 'Chase':
      return GUARD_CONFIG.chaseSpeed;
    case 'Search':
      return GUARD_CONFIG.searchSpeed;
    case 'Return':
      return GUARD_CONFIG.returnSpeed;
    case 'Neutralized':
      return 0;
  }
}
