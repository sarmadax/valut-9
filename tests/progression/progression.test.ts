import { describe, expect, it } from 'vitest';
import { calculateMissionReward } from '../../src/core/scoring';
import { World } from '../../src/core/world/World';
import { getLevelById } from '../../src/levels';
import { evaluateAchievements } from '../../src/progression/achievements';
import { buildDailyChallenge, formatLocalDateKey } from '../../src/progression/daily';
import { isLevelUnlocked } from '../../src/progression/unlocks';
import { buildModifiersFromSave, getNextUpgradeCost, purchaseUpgrade } from '../../src/progression/upgrades';
import { applyMissionResultToSave } from '../../src/progression/wallet';
import { createDefaultSaveData } from '../../src/save/schema';

describe('Progression, Economy, Upgrades & Daily Challenge', () => {
  it('computes Section 3.8 stars and Section 6.1 rewards without duplicate farming', () => {
    const l1 = getLevelById(1)!;
    const world = new World(l1, 1);
    world.mission.outcome = 'victory';
    world.mission.elapsedSeconds = 20;
    world.alarm.highestLevelReached = 1;
    world.inventory.lootTotal = 2;
    world.inventory.lootCollected = 2;

    const first = calculateMissionReward(world);
    // L01 vaultValue = 500 -> 500 + 75(loot) + 75(ghost) + 75(speed) = 725
    expect(first.stars.count).toBe(3);
    expect(first.vaultBase).toBe(l1.vaultValue);
    expect(first.lootBonus).toBe(Math.round(l1.vaultValue * 0.15));
    expect(first.ghostBonus).toBe(Math.round(l1.vaultValue * 0.15));
    expect(first.speedBonus).toBe(Math.round(l1.vaultValue * 0.15));
    expect(first.totalCash).toBe(725);

    const replay = calculateMissionReward(world, {
      completed: true,
      stars: { completion: true, ghost: true, speed: true },
      lootCollectedBefore: true,
    });
    expect(replay.vaultBase).toBe(0);
    expect(replay.lootBonus).toBe(0);
    expect(replay.ghostBonus).toBe(0);
    expect(replay.speedBonus).toBe(0);
    expect(replay.replayBonus).toBe(Math.round(l1.vaultValue * 0.2));
    expect(replay.totalCash).toBe(100);
  });

  it('earns enough in Chapter 1 for the cheapest upgrade and enforces upgrade caps & non-negative balance', () => {
    let save = createDefaultSaveData();
    let ch1Income = 0;
    for (let id = 1; id <= 5; id++) {
      const lvl = getLevelById(id)!;
      const w = new World(lvl, id);
      w.mission.outcome = 'victory';
      w.mission.elapsedSeconds = lvl.parSeconds - 5;
      w.alarm.highestLevelReached = 0;
      const reward = calculateMissionReward(w);
      ch1Income += reward.totalCash;
      save = applyMissionResultToSave(save, id, w.mission.elapsedSeconds, reward);
    }

    const cheapestUpgrade = getNextUpgradeCost(save, 'silent_boots')!;
    expect(ch1Income).toBeGreaterThanOrEqual(cheapestUpgrade);

    // Chapter 2 gate at level 11 requires 18 stars in Chapter 1 (only 15 stars earned here -> locked)
    expect(isLevelUnlocked(save, 11).unlocked).toBe(false);
    expect(isLevelUnlocked(save, 11).reason).toBe('chapter_stars_gate');

    save = { ...save, cash: 10000 };
    for (let i = 0; i < 2; i++) {
      const res = purchaseUpgrade(save, 'silent_boots');
      expect(res.ok).toBe(true);
      save = res.save;
    }
    const overCap = purchaseUpgrade(save, 'silent_boots');
    expect(overCap.ok).toBe(false);
    expect(overCap.reason).toBe('maxed');

    const broke = { ...createDefaultSaveData(), cash: 50 };
    const failBuy = purchaseUpgrade(broke, 'silent_boots');
    expect(failBuy.ok).toBe(false);
    expect(failBuy.reason).toBe('insufficient_funds');
    expect(failBuy.save.cash).toBe(50);

    const mods = buildModifiersFromSave(save);
    expect(mods.noiseMultiplier).toBeLessThan(1.0);
  });

  it('builds deterministic daily challenges per dateKey, rolls over at midnight, excludes upgrades, and unlocks achievements', () => {
    const save = createDefaultSaveData();
    save.upgrades.silent_boots = 3;
    const ids = [1, 2, 3, 4, 5];

    const d1a = buildDailyChallenge('2026-12-12', save, ids);
    const d1b = buildDailyChallenge('2026-12-12', save, ids);
    const d2 = buildDailyChallenge('2026-12-13', save, ids);

    expect(d1a.seed).toBe(d1b.seed);
    expect(d1a.levelId).toBe(d1b.levelId);
    expect(d1a.modifierKind).toBe(d1b.modifierKind);
    expect(d1a.seed).not.toBe(d2.seed);
    expect(d1a.modifiers.noiseMultiplier).toBe(1.0);
    expect(formatLocalDateKey(new Date(2026, 0, 5))).toBe('2026-01-05');

    const l1 = getLevelById(1)!;
    const w = new World(l1, 1);
    w.mission.outcome = 'victory';
    const dailyReward = calculateMissionReward(w, undefined, true);
    expect(dailyReward.totalCash).toBe(500);
    const afterFirst = applyMissionResultToSave(save, 1, 20, dailyReward, '2026-12-12');
    const afterSecond = applyMissionResultToSave(afterFirst, 1, 20, dailyReward, '2026-12-12');
    expect(afterSecond.cash).toBe(afterFirst.cash);

    const baseSave = applyMissionResultToSave(createDefaultSaveData(), 1, 20, dailyReward);
    const ach = evaluateAchievements(baseSave, { levelId: 1, reward: dailyReward, usedToolsCount: 0 });
    expect(ach.newlyUnlocked.some((a) => a.id === 'first_strike')).toBe(true);
    expect(ach.save.achievements.first_strike).toBe(true);
  });
});
