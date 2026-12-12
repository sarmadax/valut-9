import type { RewardBreakdown } from '../core/scoring';
import type { SaveDataV1 } from '../save/schema';

export function addCash(save: SaveDataV1, amount: number): SaveDataV1 {
  const safeAmount = Math.max(0, Math.round(amount));
  return {
    ...save,
    cash: save.cash + safeAmount,
  };
}

export function spendCash(save: SaveDataV1, amount: number): { ok: boolean; save: SaveDataV1 } {
  const cost = Math.max(0, Math.round(amount));
  if (save.cash < cost) {
    return { ok: false, save };
  }
  return {
    ok: true,
    save: {
      ...save,
      cash: save.cash - cost,
    },
  };
}

export function applyMissionResultToSave(
  save: SaveDataV1,
  levelId: number,
  elapsedSeconds: number,
  reward: RewardBreakdown,
  dailyDateKey?: string,
): SaveDataV1 {
  if (!reward.stars.completion) {
    return save;
  }

  let next = save;
  const key = String(levelId);
  const prev = save.levels[key] ?? {
    completed: false,
    stars: { completion: false, ghost: false, speed: false },
    bestTimeSeconds: null,
    lootCollectedAll: false,
  };

  if (dailyDateKey) {
    const alreadyDoneToday = save.dailyCompletedDates.includes(dailyDateKey);
    if (!alreadyDoneToday) {
      next = addCash(next, reward.totalCash);
      next = {
        ...next,
        dailyCompletedDates: [...next.dailyCompletedDates, dailyDateKey],
      };
    }
    return next;
  }

  const nextBestTime =
    prev.bestTimeSeconds === null
      ? elapsedSeconds
      : Math.min(prev.bestTimeSeconds, elapsedSeconds);

  next = addCash(next, reward.totalCash);
  return {
    ...next,
    levels: {
      ...next.levels,
      [key]: {
        completed: true,
        stars: {
          completion: prev.stars.completion || reward.stars.completion,
          ghost: prev.stars.ghost || reward.stars.ghost,
          speed: prev.stars.speed || reward.stars.speed,
        },
        bestTimeSeconds: nextBestTime,
        lootCollectedAll: prev.lootCollectedAll || reward.allLootCollected,
      },
    },
  };
}
