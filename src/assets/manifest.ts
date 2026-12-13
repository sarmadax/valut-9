export interface AssetManifestEntry {
  key: string;
  category: 'character' | 'device' | 'prop' | 'tile';
  width: number;
  height: number;
  license: string;
}

export const ASSET_MANIFEST: readonly AssetManifestEntry[] = [
  { key: 'player_shade', category: 'character', width: 96, height: 96, license: 'CC0-1.0 Procedural Vector' },
  { key: 'player_head', category: 'character', width: 64, height: 64, license: 'CC0-1.0 Procedural Vector' },
  { key: 'guard_basic', category: 'character', width: 96, height: 96, license: 'CC0-1.0 Procedural Vector' },
  { key: 'guard_head', category: 'character', width: 64, height: 64, license: 'CC0-1.0 Procedural Vector' },
  { key: 'guard_chief', category: 'character', width: 96, height: 96, license: 'CC0-1.0 Procedural Vector' },
  { key: 'guard_chief_head', category: 'character', width: 64, height: 64, license: 'CC0-1.0 Procedural Vector' },
  { key: 'char_shadow', category: 'character', width: 80, height: 80, license: 'CC0-1.0 Procedural Vector' },
  { key: 'char_boot', category: 'character', width: 32, height: 22, license: 'CC0-1.0 Procedural Vector' },
  { key: 'flashlight_glow', category: 'character', width: 96, height: 64, license: 'CC0-1.0 Procedural Vector' },
  { key: 'camera_body', category: 'device', width: 64, height: 64, license: 'CC0-1.0 Procedural Vector' },
  { key: 'terminal_unit', category: 'device', width: 80, height: 80, license: 'CC0-1.0 Procedural Vector' },
  { key: 'vault_door', category: 'device', width: 92, height: 92, license: 'CC0-1.0 Procedural Vector' },
  { key: 'closet_locker', category: 'prop', width: 84, height: 84, license: 'CC0-1.0 Procedural Vector' },
  { key: 'key_red', category: 'prop', width: 56, height: 56, license: 'CC0-1.0 Procedural Vector' },
  { key: 'key_blue', category: 'prop', width: 56, height: 56, license: 'CC0-1.0 Procedural Vector' },
  { key: 'loot_gem', category: 'prop', width: 56, height: 56, license: 'CC0-1.0 Procedural Vector' },
  { key: 'note_pad', category: 'prop', width: 56, height: 56, license: 'CC0-1.0 Procedural Vector' },
  { key: 'tool_decoy_coin', category: 'prop', width: 48, height: 48, license: 'CC0-1.0 Procedural Vector' },
  { key: 'tool_emp_pod', category: 'prop', width: 48, height: 48, license: 'CC0-1.0 Procedural Vector' },
  { key: 'tool_scanner_wave', category: 'prop', width: 64, height: 64, license: 'CC0-1.0 Procedural Vector' },
] as const;

export interface EnvironmentTheme {
  id: string;
  floorHex: string;
  floorNum: number;
  floorAltNum: number;
  wallHex: string;
  wallNum: number;
  wallTopNum: number;
  trimNum: number;
  accentStrokeHex: string;
  accentStrokeNum: number;
}

export function resolveEnvironmentTheme(environmentName: string): EnvironmentTheme {
  if (environmentName.includes('رهون') || environmentName.includes('pawn')) {
    return {
      id: 'pawnshop_wood',
      floorHex: '#1B1615',
      floorNum: 0x1b1615,
      floorAltNum: 0x251d1a,
      wallHex: '#282022',
      wallNum: 0x282022,
      wallTopNum: 0x352a2b,
      trimNum: 0x5c4330,
      accentStrokeHex: '#B07D4B',
      accentStrokeNum: 0xb07d4b,
    };
  }
  if (environmentName.includes('مستودع') || environmentName.includes('تأمين')) {
    return {
      id: 'warehouse_rust',
      floorHex: '#141B26',
      floorNum: 0x141b26,
      floorAltNum: 0x1b2432,
      wallHex: '#232630',
      wallNum: 0x232630,
      wallTopNum: 0x2f3442,
      trimNum: 0x4f433d,
      accentStrokeHex: '#B86246',
      accentStrokeNum: 0xb86246,
    };
  }
  if (environmentName.includes('متحف') || environmentName.includes('مجوهرات') || environmentName.includes('قصر')) {
    return {
      id: 'museum_marble',
      floorHex: '#151E2E',
      floorNum: 0x151e2e,
      floorAltNum: 0x1d283d,
      wallHex: '#21293E',
      wallNum: 0x21293e,
      wallTopNum: 0x2d3854,
      trimNum: 0x695d43,
      accentStrokeHex: '#D1BC82',
      accentStrokeNum: 0xd1bc82,
    };
  }
  if (environmentName.includes('مختبر')) {
    return {
      id: 'lab_cold',
      floorHex: '#122031',
      floorNum: 0x122031,
      floorAltNum: 0x192b41,
      wallHex: '#1C3047',
      wallNum: 0x1c3047,
      wallTopNum: 0x274261,
      trimNum: 0x3a648c,
      accentStrokeHex: '#54AEFF',
      accentStrokeNum: 0x54aeff,
    };
  }
  if (environmentName.includes('رصيف') || environmentName.includes('سفينة') || environmentName.includes('ميناء') || environmentName.includes('بحري')) {
    return {
      id: 'cargo_harbor',
      floorHex: '#0D1824',
      floorNum: 0x0d1824,
      floorAltNum: 0x132436,
      wallHex: '#1B2D40',
      wallNum: 0x1b2d40,
      wallTopNum: 0x264059,
      trimNum: 0x3b6680,
      accentStrokeHex: '#42B8D4',
      accentStrokeNum: 0x42b8d4,
    };
  }
  if (environmentName.includes('بيانات') || environmentName.includes('سيرفر') || environmentName.includes('برج')) {
    return {
      id: 'cyber_hub',
      floorHex: '#101324',
      floorNum: 0x101324,
      floorAltNum: 0x181d36,
      wallHex: '#202642',
      wallNum: 0x202642,
      wallTopNum: 0x2d365c,
      trimNum: 0x524585,
      accentStrokeHex: '#8E7BFF',
      accentStrokeNum: 0x8e7bff,
    };
  }
  return {
    id: 'vault_steel',
    floorHex: '#101827',
    floorNum: 0x101827,
    floorAltNum: 0x172236,
    wallHex: '#1B273E',
    wallNum: 0x1b273e,
    wallTopNum: 0x263757,
    trimNum: 0x355075,
    accentStrokeHex: '#35E0C2',
    accentStrokeNum: 0x35e0c2,
  };
}
