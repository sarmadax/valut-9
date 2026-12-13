import { validateLevelData } from '../core/level/schema';
import type { LevelData } from '../core/level/types';
import L01 from './L01.json';
import L02 from './L02.json';
import L03 from './L03.json';
import L04 from './L04.json';
import L05 from './L05.json';
import L06 from './L06.json';
import L07 from './L07.json';
import L08 from './L08.json';
import L09 from './L09.json';
import L10 from './L10.json';
import L11 from './L11.json';
import L12 from './L12.json';
import L13 from './L13.json';
import L14 from './L14.json';
import L15 from './L15.json';
import L16 from './L16.json';

const RAW_LEVELS: unknown[] = [
  L01, L02, L03, L04, L05, L06, L07, L08, L09, L10,
  L11, L12, L13, L14, L15, L16,
];

export const LEVELS: LevelData[] = RAW_LEVELS.map((raw) => validateLevelData(raw));

export function getLevelById(id: number): LevelData | undefined {
  return LEVELS.find((lvl) => lvl.id === id);
}

export function getLevelsByChapter(chapter: number): LevelData[] {
  const start = (chapter - 1) * 10 + 1;
  const end = chapter * 10;
  return LEVELS.filter((lvl) => lvl.id >= start && lvl.id <= end);
}
