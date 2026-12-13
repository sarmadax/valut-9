import { DEFAULT_MODIFIERS, type ModifierSet } from '../core/world/World';
import type { SaveDataV1 } from '../save/schema';

export type ChallengeModifierTag =
  | 'ghost_protocol'
  | 'no_running'
  | 'high_alert'
  | 'double_tools'
  | 'mirror'
  | 'no_tools'
  | 'no_recon'
  | 'mandatory_loot';

export interface SpecialChallengeSpec {
  id: string;
  levelId: number;
  bonusCash: number;
  allowRecon: boolean;
  tags: ChallengeModifierTag[];
  modifiers: ModifierSet;
}

export const SPECIAL_CHALLENGES: readonly SpecialChallengeSpec[] = [
  {
    id: 'silent_museum',
    levelId: 3,
    bonusCash: 650,
    allowRecon: true,
    tags: ['no_running', 'ghost_protocol'],
    modifiers: {
      ...DEFAULT_MODIFIERS,
      noRunning: true,
      ghostOnly: true,
    },
  },
  {
    id: 'gadget_master',
    levelId: 9,
    bonusCash: 900,
    allowRecon: true,
    tags: ['double_tools', 'mandatory_loot'],
    modifiers: {
      ...DEFAULT_MODIFIERS,
      doubleTools: true,
      mandatoryAllLoot: true,
    },
  },
  {
    id: 'blind_mansion',
    levelId: 7,
    bonusCash: 850,
    allowRecon: false,
    tags: ['no_tools', 'no_recon'],
    modifiers: {
      ...DEFAULT_MODIFIERS,
      disableTools: true,
    },
  },
  {
    id: 'mirrored_vault',
    levelId: 10,
    bonusCash: 1200,
    allowRecon: true,
    tags: ['mirror', 'high_alert'],
    modifiers: {
      ...DEFAULT_MODIFIERS,
      mirrorMap: true,
      fastGuards: true,
    },
  },
  {
    id: 'harbor_phantom',
    levelId: 12,
    bonusCash: 1100,
    allowRecon: true,
    tags: ['ghost_protocol', 'mandatory_loot'],
    modifiers: {
      ...DEFAULT_MODIFIERS,
      ghostOnly: true,
      mandatoryAllLoot: true,
    },
  },
  {
    id: 'offshore_apex',
    levelId: 16,
    bonusCash: 2000,
    allowRecon: false,
    tags: ['mirror', 'ghost_protocol', 'high_alert', 'no_recon'],
    modifiers: {
      ...DEFAULT_MODIFIERS,
      mirrorMap: true,
      ghostOnly: true,
      fastGuards: true,
    },
  },
];

export function isChallengeCompleted(save: SaveDataV1, challengeId: string): boolean {
  return Boolean(save.achievements[`challenge_${challengeId}`]);
}

export function countCompletedChallenges(save: SaveDataV1): number {
  return SPECIAL_CHALLENGES.filter((c) => isChallengeCompleted(save, c.id)).length;
}
