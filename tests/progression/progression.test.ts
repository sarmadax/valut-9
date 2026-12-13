import { describe, expect, it } from 'vitest';
import { calculateMissionReward } from '../../src/core/scoring';
import { GameSimulation } from '../../src/core/simulation';
import { DEFAULT_MODIFIERS, World } from '../../src/core/world/World';
import { createEmptyIntent } from '../../src/input/InputIntent';
import { getLevelById } from '../../src/levels';
import { evaluateAchievements } from '../../src/progression/achievements';
import {
  countCompletedChallenges,
  isChallengeCompleted,
  SPECIAL_CHALLENGES,
} from '../../src/progression/challenges';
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

  it('supports Special Challenges, Chapter 2 progression, and new tactical mutators', () => {
    expect(SPECIAL_CHALLENGES.length).toBeGreaterThanOrEqual(6);
    const l3 = getLevelById(3)!;

    // doubleTools scales starter gadgets cleanly even on early maps
    const wDouble = new World(l3, 42, { ...DEFAULT_MODIFIERS, doubleTools: true });
    expect(wDouble.inventory.tools.decoy).toBeGreaterThanOrEqual(4);
    expect(wDouble.inventory.tools.emp).toBeGreaterThanOrEqual(2);
    expect(wDouble.inventory.tools.scanner).toBeGreaterThanOrEqual(2);

    // noRunning prevents sprinting gait from activating
    const simNoRun = new GameSimulation(l3, 42, { ...DEFAULT_MODIFIERS, noRunning: true });
    simNoRun.step(1 / 60, { ...createEmptyIntent(), moveX: 1, moveY: 0, gait: 'run' });
    expect(simNoRun.world.player.gait).toBe('walk');
    simNoRun.dispose();

    // ghostOnly fails immediately on Alarm 2
    const simGhost = new GameSimulation(l3, 42, { ...DEFAULT_MODIFIERS, ghostOnly: true });
    simGhost.bus.emit('alarm.raised', { prevLevel: 1, level: 2, source: 'test', x: 1, y: 1 });
    simGhost.step(1 / 60, createEmptyIntent());
    expect(simGhost.world.mission.outcome).toBe('caught');
    expect(simGhost.world.mission.outcomeReason).toBe('ghost_protocol');
    simGhost.dispose();

    // Challenge completion flags unlock challenge_specialist without colliding with its own ID
    let save = createDefaultSaveData();
    expect(countCompletedChallenges(save)).toBe(0);
    save = {
      ...save,
      achievements: { ...save.achievements, [`challenge_${SPECIAL_CHALLENGES[0].id}`]: true },
    };
    expect(isChallengeCompleted(save, SPECIAL_CHALLENGES[0].id)).toBe(true);
    expect(countCompletedChallenges(save)).toBe(1);

    const w11 = new World(getLevelById(11)!, 11);
    w11.mission.outcome = 'victory';
    const r11 = calculateMissionReward(w11);
    save = applyMissionResultToSave(save, 11, 45, r11);
    const ach = evaluateAchievements(save, { levelId: 11, reward: r11, usedToolsCount: 0 });
    expect(ach.newlyUnlocked.some((a) => a.id === 'harbor_breach')).toBe(true);
    expect(ach.newlyUnlocked.some((a) => a.id === 'challenge_specialist')).toBe(true);
  });

  it('scales guard threat and payout cleanly across Easy, Normal, and Hard difficulty modes', () => {
    const l10 = getLevelById(10)!;
    const wEasy = new World(l10, 5, { ...DEFAULT_MODIFIERS, difficulty: 'easy' });
    const wNorm = new World(l10, 5, { ...DEFAULT_MODIFIERS, difficulty: 'normal' });
    const wHard = new World(l10, 5, { ...DEFAULT_MODIFIERS, difficulty: 'hard' });

    expect(wEasy.guards[0].visionRange).toBeLessThan(wNorm.guards[0].visionRange);
    expect(wHard.guards[0].visionRange).toBeGreaterThan(wNorm.guards[0].visionRange);
    expect(wEasy.guards[0].fillRate).toBeLessThan(wNorm.guards[0].fillRate);
    expect(wHard.guards[0].fillRate).toBeGreaterThan(wNorm.guards[0].fillRate);

    wNorm.mission.outcome = 'victory';
    wNorm.mission.elapsedSeconds = l10.parSeconds - 10;
    wHard.mission.outcome = 'victory';
    wHard.mission.elapsedSeconds = l10.parSeconds - 10;

    const rNorm = calculateMissionReward(wNorm);
    const rHard = calculateMissionReward(wHard);
    expect(rHard.totalCash).toBeGreaterThan(rNorm.totalCash);
  });
});
