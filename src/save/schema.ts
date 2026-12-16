export type LanguageCode = 'ar' | 'en';
export type DifficultyMode = 'easy' | 'normal' | 'hard';

export interface LevelProgressRecord {
  completed: boolean;
  stars: {
    completion: boolean;
    ghost: boolean;
    speed: boolean;
  };
  bestTimeSeconds: number | null;
  lootCollectedAll: boolean;
}

export interface SettingsState {
  language: LanguageCode;
  difficulty: DifficultyMode;
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  touchButtonScale: number; // 0.85..1.3
  swapHands: boolean;
  reducedMotion: boolean;
  highContrast: boolean;
  extendedPuzzleTimeout: boolean;
}

export type UpgradeId =
  | 'silent_boots'
  | 'night_suit'
  | 'nimble_hands'
  | 'decoy_pocket'
  | 'emp_cell'
  | 'scanner_lens';

export interface SaveDataV1 {
  schemaVersion: 1;
  cash: number;
  upgrades: Record<UpgradeId, number>;
  levels: Record<string, LevelProgressRecord>;
  achievements: Record<string, boolean>;
  cosmeticsUnlocked: string[];
  equippedSuit: string;
  dailyCompletedDates: string[];
  settings: SettingsState;
  akkarYoutubeUrl?: string;
}

export const DEFAULT_AKKAR_YOUTUBE_URL =
  'https://www.youtube.com/results?search_query=%D8%B9%D9%83%D8%A7%D8%B1';

export function normalizeYoutubeSubscribeUrl(raw?: string): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return DEFAULT_AKKAR_YOUTUBE_URL;

  const candidate = trimmed.startsWith('@')
    ? `https://www.youtube.com/${trimmed}`
    : /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return DEFAULT_AKKAR_YOUTUBE_URL;
    }
    const host = parsed.hostname.toLowerCase();
    const allowedHosts = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'];
    if (!allowedHosts.includes(host)) {
      return DEFAULT_AKKAR_YOUTUBE_URL;
    }
    if (host.includes('youtube.com') && parsed.pathname !== '/results' && !parsed.searchParams.has('sub_confirmation')) {
      parsed.searchParams.set('sub_confirmation', '1');
    }
    return parsed.toString();
  } catch {
    return DEFAULT_AKKAR_YOUTUBE_URL;
  }
}

export const CURRENT_SAVE_SCHEMA_VERSION = 1;

export function createDefaultSaveData(): SaveDataV1 {
  return {
    schemaVersion: 1,
    cash: 0,
    upgrades: {
      silent_boots: 0,
      night_suit: 0,
      nimble_hands: 0,
      decoy_pocket: 0,
      emp_cell: 0,
      scanner_lens: 0,
    },
    levels: {},
    achievements: {},
    cosmeticsUnlocked: ['suit_default'],
    equippedSuit: 'suit_default',
    dailyCompletedDates: [],
    settings: {
      language: 'ar',
      difficulty: 'normal',
      musicVolume: 0.65,
      sfxVolume: 0.8,
      touchButtonScale: 1,
      swapHands: false,
      reducedMotion: false,
      highContrast: false,
      extendedPuzzleTimeout: false,
    },
  };
}

export function isSaveDataV1(value: unknown): value is SaveDataV1 {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Partial<SaveDataV1>;
  if (obj.schemaVersion !== 1) return false;
  if (typeof obj.cash !== 'number' || !Number.isFinite(obj.cash) || obj.cash < 0) return false;
  if (!obj.upgrades || typeof obj.upgrades !== 'object') return false;
  if (!obj.levels || typeof obj.levels !== 'object') return false;
  if (!obj.achievements || typeof obj.achievements !== 'object') return false;
  if (!Array.isArray(obj.cosmeticsUnlocked)) return false;
  if (!Array.isArray(obj.dailyCompletedDates)) return false;
  if (!obj.settings || typeof obj.settings !== 'object') return false;
  if (obj.settings.language !== 'ar' && obj.settings.language !== 'en') return false;
  return true;
}

export function computeSaveChecksum(payloadJson: string): string {
  // Deterministic FNV-1a 32-bit hex digest
  let hash = 0x811c9dc5;
  for (let i = 0; i < payloadJson.length; i++) {
    hash ^= payloadJson.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}
