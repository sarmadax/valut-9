import { DIFFICULTY_CONFIG, ECONOMY_CONFIG } from './config';
import type { World } from './world/World';

export interface StarBreakdown {
  completion: boolean;
  ghost: boolean;
  speed: boolean;
  count: number;
}

export interface RewardBreakdown {
  vaultBase: number;
  lootBonus: number;
  ghostBonus: number;
  speedBonus: number;
  replayBonus: number;
  totalCash: number;
  stars: StarBreakdown;
  allLootCollected: boolean;
  ranDuringMission: boolean;
}

export interface PriorLevelRecord {
  completed: boolean;
  stars: {
    completion: boolean;
    ghost: boolean;
    speed: boolean;
  };
  lootCollectedBefore: boolean;
}

export function evaluateStars(world: World): StarBreakdown {
  const completion = world.mission.outcome === 'victory';
  const ghost = completion && world.alarm.highestLevelReached < 2;
  const speed = completion && world.mission.elapsedSeconds <= world.level.parSeconds;
  const count = (completion ? 1 : 0) + (ghost ? 1 : 0) + (speed ? 1 : 0);
  return { completion, ghost, speed, count };
}

export function calculateMissionReward(
  world: World,
  prior?: PriorLevelRecord,
  isDailyChallenge = false,
): RewardBreakdown {
  const stars = evaluateStars(world);
  const v = world.vault.value;
  const allLoot =
    world.inventory.lootTotal > 0 && world.inventory.lootCollected >= world.inventory.lootTotal;

  if (!stars.completion) {
    return {
      vaultBase: 0,
      lootBonus: 0,
      ghostBonus: 0,
      speedBonus: 0,
      replayBonus: 0,
      totalCash: 0,
      stars,
      allLootCollected: allLoot,
      ranDuringMission: world.mission.ranDuringMission,
    };
  }

  if (isDailyChallenge) {
    return {
      vaultBase: 0,
      lootBonus: 0,
      ghostBonus: 0,
      speedBonus: 0,
      replayBonus: 0,
      totalCash: ECONOMY_CONFIG.dailyChallengeReward,
      stars,
      allLootCollected: allLoot,
      ranDuringMission: world.mission.ranDuringMission,
    };
  }

  const prev = prior ?? {
    completed: false,
    stars: { completion: false, ghost: false, speed: false },
    lootCollectedBefore: false,
  };

  const diffMult = DIFFICULTY_CONFIG[world.modifiers.difficulty ?? 'normal'].rewardMultiplier;
  const vaultBase = prev.completed ? 0 : Math.round(v * diffMult);
  const replayBonus = prev.completed ? Math.round(v * ECONOMY_CONFIG.replayPercent * diffMult) : 0;

  const lootBonus =
    allLoot && !prev.lootCollectedBefore
      ? Math.round(v * ECONOMY_CONFIG.lootPercentOfVault * diffMult)
      : 0;

  const ghostBonus =
    stars.ghost && !prev.stars.ghost ? Math.round(v * ECONOMY_CONFIG.ghostStarPercent * diffMult) : 0;

  const speedBonus =
    stars.speed && !prev.stars.speed ? Math.round(v * ECONOMY_CONFIG.speedStarPercent * diffMult) : 0;

  const totalCash = vaultBase + replayBonus + lootBonus + ghostBonus + speedBonus;

  return {
    vaultBase,
    lootBonus,
    ghostBonus,
    speedBonus,
    replayBonus,
    totalCash,
    stars,
    allLootCollected: allLoot,
    ranDuringMission: world.mission.ranDuringMission,
  };
}
