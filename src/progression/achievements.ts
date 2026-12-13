import type { RewardBreakdown } from '../core/scoring';
import achievementsData from '../data/achievements.json';
import type { SaveDataV1 } from '../save/schema';
import { countGhostStars, countTotalStars } from './unlocks';
import { addCash } from './wallet';

export interface AchievementSpec {
  id: string;
  cashReward: number;
  cosmeticReward: string | null;
}

export const ACHIEVEMENTS: AchievementSpec[] = achievementsData as AchievementSpec[];

export function evaluateAchievements(
  save: SaveDataV1,
  latestMission?: {
    levelId: number;
    reward: RewardBreakdown;
    usedToolsCount: number;
  },
): { save: SaveDataV1; newlyUnlocked: AchievementSpec[] } {
  let next = save;
  const newlyUnlocked: AchievementSpec[] = [];

  const isMet = (id: string): boolean => {
    if (id === 'first_strike') {
      return Boolean(next.levels['1']?.completed);
    }
    if (id === 'like_a_ghost') {
      return countGhostStars(next) >= 5;
    }
    if (id === 'lightfoot') {
      return Boolean(latestMission?.reward.stars.completion && !latestMission.reward.ranDuringMission);
    }
    if (id === 'collector') {
      for (let i = 1; i <= 10; i++) {
        if (!next.levels[String(i)]?.lootCollectedAll) return false;
      }
      return true;
    }
    if (id === 'no_tools') {
      return Boolean(
        latestMission &&
          latestMission.levelId === 10 &&
          latestMission.reward.stars.completion &&
          latestMission.usedToolsCount === 0,
      );
    }
    if (id === 'mastermind') {
      return countTotalStars(next) >= 30;
    }
    if (id === 'harbor_breach') {
      return Boolean(next.levels['11']?.completed);
    }
    if (id === 'harbor_master') {
      return Boolean(next.levels['16']?.completed);
    }
    if (id === 'challenge_specialist') {
      return Object.keys(next.achievements).some(
        (key) => key.startsWith('challenge_') && key !== 'challenge_specialist' && next.achievements[key],
      );
    }
    if (id === 'grand_collector') {
      for (let i = 1; i <= 16; i++) {
        if (!next.levels[String(i)]?.lootCollectedAll) return false;
      }
      return true;
    }
    return false;
  };

  for (const ach of ACHIEVEMENTS) {
    if (next.achievements[ach.id]) continue;
    if (!isMet(ach.id)) continue;

    newlyUnlocked.push(ach);
    if (ach.cashReward > 0) {
      next = addCash(next, ach.cashReward);
    }
    const nextCosmetics =
      ach.cosmeticReward && !next.cosmeticsUnlocked.includes(ach.cosmeticReward)
        ? [...next.cosmeticsUnlocked, ach.cosmeticReward]
        : next.cosmeticsUnlocked;

    next = {
      ...next,
      achievements: {
        ...next.achievements,
        [ach.id]: true,
      },
      cosmeticsUnlocked: nextCosmetics,
    };
  }

  return { save: next, newlyUnlocked };
}
