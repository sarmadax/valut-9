import { describe, expect, it } from 'vitest';
import { appReducer, createInitialAppState } from '../../src/app/appMachine';
import type { CoreEventMap } from '../../src/core/events';
import type { LevelData } from '../../src/core/level/types';
import type { RewardBreakdown } from '../../src/core/scoring';
import { GameSimulation } from '../../src/core/simulation';
import { DEFAULT_MODIFIERS } from '../../src/core/world/World';
import { createEmptyIntent } from '../../src/input/InputIntent';
import { DEFAULT_AKKAR_YOUTUBE_URL, normalizeYoutubeSubscribeUrl } from '../../src/save/schema';
import { AKKAR_PORTRAIT_SRC } from '../../src/ui/components/LegendProfileCard';

function makeAkkarTestLevel(): LevelData {
  return {
    id: 1,
    name: 'اختبار عكار',
    nameEn: 'Akkar Test Facility',
    environment: 'vault',
    difficulty: 2,
    parSeconds: 60,
    vaultValue: 1000,
    vaultStages: ['ring'],
    tiles: [
      '############',
      '#S...1....E#',
      '#....#.....#',
      '#...A#..2..#',
      '#.......V..#',
      '############',
    ],
    guards: {
      '1': { path: [[5, 1], [8, 1]], face: 180 },
      '2': { path: [[8, 3], [9, 3]], face: 180 },
    },
    cameras: [],
    lasers: [],
    terminals: [],
  };
}

const dummyReward: RewardBreakdown = {
  vaultBase: 1000,
  lootBonus: 0,
  ghostBonus: 200,
  speedBonus: 150,
  replayBonus: 0,
  totalCash: 1350,
  stars: {
    completion: true,
    ghost: true,
    speed: true,
    count: 3,
  },
  allLootCollected: true,
  ranDuringMission: false,
};

describe('Akkar Special Edition — THE END', () => {
  it('grants signature slots 4 (neutralizer) & 5 (demolition) only in akkarMode', () => {
    const normalSim = new GameSimulation(makeAkkarTestLevel(), 101, DEFAULT_MODIFIERS);
    expect(normalSim.world.inventory.tools.neutralizer).toBe(0);
    expect(normalSim.world.inventory.tools.demolition).toBe(0);
    normalSim.dispose();

    const akkarSim = new GameSimulation(makeAkkarTestLevel(), 101, {
      ...DEFAULT_MODIFIERS,
      akkarMode: true,
    });
    expect(akkarSim.world.inventory.tools.neutralizer).toBe(15);
    expect(akkarSim.world.inventory.tools.demolition).toBe(1);
    akkarSim.dispose();
  });

  it('neutralizes nearest LOS guard with Slot 4, skips wall-blocked guards, and allows extraction when all neutralized', () => {
    const sim = new GameSimulation(makeAkkarTestLevel(), 202, {
      ...DEFAULT_MODIFIERS,
      akkarMode: true,
    });

    const neutralizedEvents: Array<CoreEventMap['guard.neutralized']> = [];
    const endedEvents: Array<CoreEventMap['mission.ended']> = [];
    sim.bus.on('guard.neutralized', (e) => neutralizedEvents.push(e));
    sim.bus.on('mission.ended', (e) => endedEvents.push(e));

    // Guard 1 is at (5.5, 1.5), clear LOS from player at (1.5, 1.5), distance 4.0 <= 8.5
    // Guard 2 is at (8.5, 3.5), blocked from (1.5, 1.5) by the wall at (5,2)/(5,3)
    const g1 = sim.world.guards[0];
    const g2 = sim.world.guards[1];
    g1.detectionMeter = 0.6;

    sim.step(1 / 60, { ...createEmptyIntent(), selectedTool: 4, equippedSlot: 4 });

    expect(sim.world.inventory.tools.neutralizer).toBe(14);
    expect(g1.neutralized).toBe(true);
    expect(g1.state).toBe('Neutralized');
    expect(g1.detectionMeter).toBe(0);
    expect(neutralizedEvents.length).toBe(1);
    expect(neutralizedEvents[0].guardId).toBe(g1.id);
    expect(g2.neutralized).toBeFalsy();

    // Firing again from (1.5, 1.5) while Guard 2 is behind a wall does NOT neutralize Guard 2
    sim.step(1 / 60, { ...createEmptyIntent(), selectedTool: 4, equippedSlot: 4 });
    expect(g2.neutralized).toBeFalsy();
    expect(sim.world.inventory.tools.neutralizer).toBe(13);

    // Move player into clear LOS of Guard 2 at (7.5, 3.5) and fire Slot 4
    sim.world.player.x = 7.5;
    sim.world.player.y = 3.5;
    sim.step(1 / 60, { ...createEmptyIntent(), selectedTool: 4, equippedSlot: 4 });
    expect(g2.neutralized).toBe(true);
    expect(g2.state).toBe('Neutralized');

    // Neutralized guards remain inert even if player stands beside them
    sim.world.player.x = g1.x;
    sim.world.player.y = g1.y;
    sim.step(0.5, createEmptyIntent());
    expect(g1.state).toBe('Neutralized');
    expect(g1.detectionMeter).toBe(0);

    // Reaching Exit E completes THE END mission without needing to crack the vault
    sim.world.player.x = sim.world.mission.exitX;
    sim.world.player.y = sim.world.mission.exitY;
    sim.step(1 / 60, createEmptyIntent());

    expect(sim.world.mission.outcome).toBe('victory');
    expect(sim.world.mission.outcomeReason).toBe('akkar_annihilation');
    expect(endedEvents.some((e) => e.outcome === 'victory' && e.reason === 'akkar_annihilation')).toBe(true);
    sim.dispose();
  });

  it('unlocks all doors and triggers 30s demolition countdown with Slot 5, winning on extract or failing on timeout', () => {
    // 1. Victory by extracting before countdown expires
    const simWin = new GameSimulation(makeAkkarTestLevel(), 303, {
      ...DEFAULT_MODIFIERS,
      akkarMode: true,
    });
    const armedEvents: Array<CoreEventMap['facility.demolition_armed']> = [];
    simWin.bus.on('facility.demolition_armed', (e) => armedEvents.push(e));

    expect(simWin.world.doors[0].open).toBe(false);
    simWin.step(1 / 60, { ...createEmptyIntent(), selectedTool: 5, equippedSlot: 5 });

    expect(simWin.world.inventory.tools.demolition).toBe(0);
    expect(simWin.world.akkarDemolitionArmed).toBe(true);
    expect(simWin.world.akkarDemolitionCountdown).toBeGreaterThan(29.5);
    expect(simWin.world.doors.every((d) => d.open)).toBe(true);
    expect(armedEvents.length).toBe(1);

    // Extract at Exit E
    simWin.world.player.x = simWin.world.mission.exitX;
    simWin.world.player.y = simWin.world.mission.exitY;
    simWin.step(1 / 60, createEmptyIntent());
    expect(simWin.world.mission.outcome).toBe('victory');
    expect(simWin.world.mission.outcomeReason).toBe('akkar_annihilation');
    simWin.dispose();

    // 2. Lockdown failure if 30s timer runs out
    const simTimeout = new GameSimulation(makeAkkarTestLevel(), 304, {
      ...DEFAULT_MODIFIERS,
      akkarMode: true,
    });
    simTimeout.step(1 / 60, { ...createEmptyIntent(), selectedTool: 5, equippedSlot: 5 });
    expect(simTimeout.world.akkarDemolitionArmed).toBe(true);

    // Step past 30s countdown without reaching exit
    simTimeout.step(30.5, createEmptyIntent());
    expect(simTimeout.world.mission.outcome).toBe('lockdown');
    expect(simTimeout.world.mission.outcomeReason).toBe('facility_detonated');
    simTimeout.dispose();
  });

  it('preserves akkarMode across THE END mission sequence in appReducer and resets on exit', () => {
    let state = createInitialAppState(500);
    state = appReducer(state, { type: 'OPEN_AKKAR_END' });
    expect(state.screen).toBe('AkkarEnd');
    expect(state.akkarMode).toBe(false);

    state = appReducer(state, { type: 'OPEN_BRIEFING', levelId: 1, seed: 700, akkarMode: true });
    expect(state.screen).toBe('Briefing');
    expect(state.selectedLevelId).toBe(1);
    expect(state.akkarMode).toBe(true);

    state = appReducer(state, { type: 'START_GAMEPLAY', seed: 701 });
    expect(state.screen).toBe('Gameplay');
    expect(state.akkarMode).toBe(true);

    state = appReducer(state, {
      type: 'MISSION_COMPLETE',
      reward: dummyReward,
      elapsedSeconds: 22,
      achievements: [],
    });
    expect(state.screen).toBe('Complete');
    expect(state.akkarMode).toBe(true);

    state = appReducer(state, { type: 'GO_REWARDS' });
    expect(state.screen).toBe('Rewards');
    expect(state.akkarMode).toBe(true);

    // Chain to Mission 2 keeping akkarMode active
    state = appReducer(state, { type: 'OPEN_BRIEFING', levelId: 2, seed: 702, akkarMode: state.akkarMode });
    expect(state.screen).toBe('Briefing');
    expect(state.selectedLevelId).toBe(2);
    expect(state.akkarMode).toBe(true);

    // Transition to LegendCard after completing THE END
    state = appReducer(state, { type: 'OPEN_LEGEND_CARD' });
    expect(state.screen).toBe('LegendCard');
    expect(state.akkarMode).toBe(false);

    // Exiting back to standard menus clears akkarMode
    state = appReducer(state, { type: 'QUIT_TO_MENU' });
    expect(state.screen).toBe('MainMenu');
    expect(state.akkarMode).toBe(false);
  });

  it('normalizes YouTube subscribe URLs safely and references local Akkar portrait asset', () => {
    expect(AKKAR_PORTRAIT_SRC).toBe('/assets/aistudio/photo_5843478262808515073_y_c130e370.jpg');
    expect(normalizeYoutubeSubscribeUrl('')).toBe(DEFAULT_AKKAR_YOUTUBE_URL);
    expect(normalizeYoutubeSubscribeUrl('@AkkarGaming')).toBe(
      'https://www.youtube.com/@AkkarGaming?sub_confirmation=1',
    );
    expect(normalizeYoutubeSubscribeUrl('https://www.youtube.com/channel/UC12345')).toBe(
      'https://www.youtube.com/channel/UC12345?sub_confirmation=1',
    );
    expect(normalizeYoutubeSubscribeUrl('javascript:alert(1)')).toBe(DEFAULT_AKKAR_YOUTUBE_URL);
    expect(normalizeYoutubeSubscribeUrl('https://evil.example.com/@fake')).toBe(DEFAULT_AKKAR_YOUTUBE_URL);
  });
});
