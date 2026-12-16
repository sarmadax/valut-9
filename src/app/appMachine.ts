import type { RewardBreakdown } from '../core/scoring';
import type { AchievementSpec } from '../progression/achievements';
import type { SpecialChallengeSpec } from '../progression/challenges';
import type { DailyChallengeSpec } from '../progression/daily';

export type ScreenName =
  | 'MainMenu'
  | 'LevelSelect'
  | 'Challenges'
  | 'AkkarEnd'
  | 'LegendCard'
  | 'Briefing'
  | 'Gameplay'
  | 'Pause'
  | 'Settings'
  | 'Complete'
  | 'Failed'
  | 'Rewards'
  | 'Upgrades';

export interface AppMachineState {
  screen: ScreenName;
  selectedLevelId: number;
  dailyChallenge: DailyChallengeSpec | null;
  activeChallenge: SpecialChallengeSpec | null;
  akkarMode: boolean;
  runSeed: number;
  settingsReturnTo: 'MainMenu' | 'Pause';
  lastReward: RewardBreakdown | null;
  lastChallengeBonus: number;
  lastElapsedSeconds: number;
  lastAchievements: AchievementSpec[];
}

export type AppAction =
  | { type: 'OPEN_LEVEL_SELECT' }
  | { type: 'OPEN_CHALLENGES' }
  | { type: 'OPEN_AKKAR_END' }
  | { type: 'OPEN_LEGEND_CARD' }
  | { type: 'OPEN_UPGRADES' }
  | { type: 'OPEN_SETTINGS'; from: 'MainMenu' | 'Pause' }
  | { type: 'BACK_FROM_SETTINGS' }
  | {
      type: 'OPEN_BRIEFING';
      levelId: number;
      seed: number;
      daily?: DailyChallengeSpec | null;
      challenge?: SpecialChallengeSpec | null;
      akkarMode?: boolean;
    }
  | { type: 'START_GAMEPLAY'; seed: number }
  | { type: 'PAUSE_GAME' }
  | { type: 'RESUME_GAME' }
  | { type: 'QUIT_TO_LEVELS' }
  | { type: 'QUIT_TO_MENU' }
  | {
      type: 'MISSION_COMPLETE';
      reward: RewardBreakdown;
      elapsedSeconds: number;
      achievements: AchievementSpec[];
      challengeBonus?: number;
    }
  | { type: 'MISSION_FAILED' }
  | { type: 'GO_REWARDS' }
  | { type: 'RETRY_INSTANT'; seed: number }
  | { type: 'RETRY_CHECKPOINT' };

export function createInitialAppState(initialSeed = 1001): AppMachineState {
  return {
    screen: 'MainMenu',
    selectedLevelId: 1,
    dailyChallenge: null,
    activeChallenge: null,
    akkarMode: false,
    runSeed: initialSeed,
    settingsReturnTo: 'MainMenu',
    lastReward: null,
    lastChallengeBonus: 0,
    lastElapsedSeconds: 0,
    lastAchievements: [],
  };
}

export function appReducer(state: AppMachineState, action: AppAction): AppMachineState {
  switch (action.type) {
    case 'OPEN_LEVEL_SELECT':
      return { ...state, screen: 'LevelSelect', dailyChallenge: null, activeChallenge: null, akkarMode: false };
    case 'OPEN_CHALLENGES':
      return { ...state, screen: 'Challenges', dailyChallenge: null, activeChallenge: null, akkarMode: false };
    case 'OPEN_AKKAR_END':
      return { ...state, screen: 'AkkarEnd', dailyChallenge: null, activeChallenge: null, akkarMode: false };
    case 'OPEN_LEGEND_CARD':
      return { ...state, screen: 'LegendCard', dailyChallenge: null, activeChallenge: null, akkarMode: false };
    case 'OPEN_UPGRADES':
      return { ...state, screen: 'Upgrades' };
    case 'OPEN_SETTINGS':
      return { ...state, screen: 'Settings', settingsReturnTo: action.from };
    case 'BACK_FROM_SETTINGS':
      return { ...state, screen: state.settingsReturnTo };
    case 'OPEN_BRIEFING':
      return {
        ...state,
        screen: 'Briefing',
        selectedLevelId: action.levelId,
        runSeed: action.seed,
        dailyChallenge: action.daily ?? null,
        activeChallenge: action.challenge ?? null,
        akkarMode: Boolean(action.akkarMode),
      };
    case 'START_GAMEPLAY':
      return {
        ...state,
        screen: 'Gameplay',
        runSeed: action.seed,
        lastReward: null,
        lastChallengeBonus: 0,
        lastAchievements: [],
      };
    case 'PAUSE_GAME':
      return state.screen === 'Gameplay' ? { ...state, screen: 'Pause' } : state;
    case 'RESUME_GAME':
      return state.screen === 'Pause' ? { ...state, screen: 'Gameplay' } : state;
    case 'QUIT_TO_LEVELS':
      return { ...state, screen: 'LevelSelect', dailyChallenge: null, activeChallenge: null, akkarMode: false };
    case 'QUIT_TO_MENU':
      return { ...state, screen: 'MainMenu', dailyChallenge: null, activeChallenge: null, akkarMode: false };
    case 'MISSION_COMPLETE':
      return {
        ...state,
        screen: 'Complete',
        lastReward: action.reward,
        lastChallengeBonus: action.challengeBonus ?? 0,
        lastElapsedSeconds: action.elapsedSeconds,
        lastAchievements: action.achievements,
      };
    case 'MISSION_FAILED':
      return { ...state, screen: 'Failed' };
    case 'GO_REWARDS':
      return { ...state, screen: 'Rewards' };
    case 'RETRY_INSTANT':
      return {
        ...state,
        screen: 'Gameplay',
        runSeed: action.seed,
        lastReward: null,
        lastChallengeBonus: 0,
        lastAchievements: [],
      };
    case 'RETRY_CHECKPOINT':
      return { ...state, screen: 'Gameplay' };
    default:
      return state;
  }
}
