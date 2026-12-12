import type { RewardBreakdown } from '../core/scoring';
import type { AchievementSpec } from '../progression/achievements';
import type { DailyChallengeSpec } from '../progression/daily';

export type ScreenName =
  | 'MainMenu'
  | 'LevelSelect'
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
  runSeed: number;
  settingsReturnTo: 'MainMenu' | 'Pause';
  lastReward: RewardBreakdown | null;
  lastElapsedSeconds: number;
  lastAchievements: AchievementSpec[];
}

export type AppAction =
  | { type: 'OPEN_LEVEL_SELECT' }
  | { type: 'OPEN_UPGRADES' }
  | { type: 'OPEN_SETTINGS'; from: 'MainMenu' | 'Pause' }
  | { type: 'BACK_FROM_SETTINGS' }
  | { type: 'OPEN_BRIEFING'; levelId: number; seed: number; daily?: DailyChallengeSpec | null }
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
    runSeed: initialSeed,
    settingsReturnTo: 'MainMenu',
    lastReward: null,
    lastElapsedSeconds: 0,
    lastAchievements: [],
  };
}

export function appReducer(state: AppMachineState, action: AppAction): AppMachineState {
  switch (action.type) {
    case 'OPEN_LEVEL_SELECT':
      return { ...state, screen: 'LevelSelect', dailyChallenge: null };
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
      };
    case 'START_GAMEPLAY':
      return {
        ...state,
        screen: 'Gameplay',
        runSeed: action.seed,
        lastReward: null,
        lastAchievements: [],
      };
    case 'PAUSE_GAME':
      return state.screen === 'Gameplay' ? { ...state, screen: 'Pause' } : state;
    case 'RESUME_GAME':
      return state.screen === 'Pause' ? { ...state, screen: 'Gameplay' } : state;
    case 'QUIT_TO_LEVELS':
      return { ...state, screen: 'LevelSelect', dailyChallenge: null };
    case 'QUIT_TO_MENU':
      return { ...state, screen: 'MainMenu', dailyChallenge: null };
    case 'MISSION_COMPLETE':
      return {
        ...state,
        screen: 'Complete',
        lastReward: action.reward,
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
        lastAchievements: [],
      };
    case 'RETRY_CHECKPOINT':
      return { ...state, screen: 'Gameplay' };
    default:
      return state;
  }
}
