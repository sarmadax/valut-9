import { ECONOMY_CONFIG } from '../core/config';
import type { SaveDataV1 } from '../save/schema';

export function countTotalStars(save: SaveDataV1): number {
  let stars = 0;
  for (const rec of Object.values(save.levels)) {
    if (rec.stars.completion) stars += 1;
    if (rec.stars.ghost) stars += 1;
    if (rec.stars.speed) stars += 1;
  }
  return stars;
}

export function countChapterStars(save: SaveDataV1, chapter: number): number {
  const start = (chapter - 1) * 10 + 1;
  const end = chapter * 10;
  let stars = 0;
  for (let id = start; id <= end; id++) {
    const rec = save.levels[String(id)];
    if (!rec) continue;
    if (rec.stars.completion) stars += 1;
    if (rec.stars.ghost) stars += 1;
    if (rec.stars.speed) stars += 1;
  }
  return stars;
}

export function countGhostStars(save: SaveDataV1): number {
  let count = 0;
  for (const rec of Object.values(save.levels)) {
    if (rec.stars.ghost) count += 1;
  }
  return count;
}

export function isLevelUnlocked(save: SaveDataV1, levelId: number): {
  unlocked: boolean;
  reason?: 'prev_incomplete' | 'chapter_stars_gate';
  requiredStars?: number;
} {
  if (levelId <= 1) return { unlocked: true };

  // Chapter gate at L11, L21, etc.: requires 18 stars in previous chapter
  if ((levelId - 1) % 10 === 0) {
    const prevChapter = Math.floor((levelId - 2) / 10) + 1;
    const prevStars = countChapterStars(save, prevChapter);
    if (prevStars < ECONOMY_CONFIG.chapterGateStars) {
      return {
        unlocked: false,
        reason: 'chapter_stars_gate',
        requiredStars: ECONOMY_CONFIG.chapterGateStars,
      };
    }
  }

  const prevRecord = save.levels[String(levelId - 1)];
  if (!prevRecord || !prevRecord.completed) {
    return { unlocked: false, reason: 'prev_incomplete' };
  }

  return { unlocked: true };
}

export function getContinueLevelId(save: SaveDataV1, maxLevelId: number): number {
  for (let id = 1; id <= maxLevelId; id++) {
    const rec = save.levels[String(id)];
    if (!rec || !rec.completed) {
      return isLevelUnlocked(save, id).unlocked ? id : 1;
    }
  }
  return maxLevelId;
}
