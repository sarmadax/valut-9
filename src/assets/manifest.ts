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
  { key: 'camera_body', category: 'device', width: 32, height: 32, license: 'CC0-1.0 Procedural Vector' },
  { key: 'terminal_unit', category: 'device', width: 40, height: 40, license: 'CC0-1.0 Procedural Vector' },
  { key: 'vault_door', category: 'device', width: 46, height: 46, license: 'CC0-1.0 Procedural Vector' },
  { key: 'closet_locker', category: 'prop', width: 42, height: 42, license: 'CC0-1.0 Procedural Vector' },
  { key: 'key_red', category: 'prop', width: 28, height: 28, license: 'CC0-1.0 Procedural Vector' },
  { key: 'key_blue', category: 'prop', width: 28, height: 28, license: 'CC0-1.0 Procedural Vector' },
  { key: 'loot_gem', category: 'prop', width: 28, height: 28, license: 'CC0-1.0 Procedural Vector' },
  { key: 'note_pad', category: 'prop', width: 28, height: 28, license: 'CC0-1.0 Procedural Vector' },
] as const;

export interface EnvironmentTheme {
  id: string;
  floorHex: string;
  floorNum: number;
  wallHex: string;
  wallNum: number;
  accentStrokeHex: string;
  accentStrokeNum: number;
}

export function resolveEnvironmentTheme(environmentName: string): EnvironmentTheme {
  if (environmentName.includes('رهون') || environmentName.includes('pawn')) {
    return {
      id: 'pawnshop_wood',
      floorHex: '#131A26',
      floorNum: 0x131a26,
      wallHex: '#251E23',
      wallNum: 0x251e23,
      accentStrokeHex: '#8C6239',
      accentStrokeNum: 0x8c6239,
    };
  }
  if (environmentName.includes('مستودع') || environmentName.includes('تأمين')) {
    return {
      id: 'warehouse_rust',
      floorHex: '#111928',
      floorNum: 0x111928,
      wallHex: '#24252E',
      wallNum: 0x24252e,
      accentStrokeHex: '#A6563D',
      accentStrokeNum: 0xa6563d,
    };
  }
  if (environmentName.includes('متحف') || environmentName.includes('مجوهرات') || environmentName.includes('قصر')) {
    return {
      id: 'museum_marble',
      floorHex: '#151E30',
      floorNum: 0x151e30,
      wallHex: '#232B42',
      wallNum: 0x232b42,
      accentStrokeHex: '#C5B07A',
      accentStrokeNum: 0xc5b07a,
    };
  }
  if (environmentName.includes('مختبر')) {
    return {
      id: 'lab_cold',
      floorHex: '#122133',
      floorNum: 0x122133,
      wallHex: '#1D334A',
      wallNum: 0x1d334a,
      accentStrokeHex: '#4DA6FF',
      accentStrokeNum: 0x4da6ff,
    };
  }
  return {
    id: 'vault_steel',
    floorHex: '#0F1829',
    floorNum: 0x0f1829,
    wallHex: '#1C2942',
    wallNum: 0x1c2942,
    accentStrokeHex: '#35E0C2',
    accentStrokeNum: 0x35e0c2,
  };
}
