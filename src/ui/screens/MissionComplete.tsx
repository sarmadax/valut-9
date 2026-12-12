import { useEffect, useState } from 'react';
import { ArrowRight, RotateCcw, Star } from 'lucide-react';
import type { AudioManager } from '../../audio/AudioManager';
import type { RewardBreakdown } from '../../core/scoring';
import type { I18nDict } from '../../i18n';

interface MissionCompleteProps {
  reward: RewardBreakdown;
  elapsedSeconds: number;
  parSeconds: number;
  lootCollected: number;
  lootTotal: number;
  reducedMotion: boolean;
  dict: I18nDict;
  audio: AudioManager;
  onContinueToRewards: () => void;
  onReplay: () => void;
}

export function MissionCompleteScreen({
  reward,
  elapsedSeconds,
  parSeconds,
  lootCollected,
  lootTotal,
  reducedMotion,
  dict,
  audio,
  onContinueToRewards,
  onReplay,
}: MissionCompleteProps) {
  const [revealedCount, setRevealedCount] = useState(reducedMotion ? 3 : 0);

  useEffect(() => {
    if (reducedMotion) return;
    const starList = [reward.stars.completion, reward.stars.ghost, reward.stars.speed];
    const timers: number[] = [];
    for (let i = 0; i < 3; i++) {
      const id = window.setTimeout(() => {
        setRevealedCount(i + 1);
        if (starList[i]) audio.playStarChime(i);
      }, 300 * (i + 1));
      timers.push(id);
    }
    return () => {
      for (const id of timers) window.clearTimeout(id);
    };
  }, [audio, reducedMotion, reward.stars.completion, reward.stars.ghost, reward.stars.speed]);

  const starRows = [
    { label: dict.complete.starCompletion, earned: reward.stars.completion },
    { label: dict.complete.starGhost, earned: reward.stars.ghost },
    { label: dict.complete.starSpeed, earned: reward.stars.speed },
  ];

  return (
    <div
      className="fixed inset-0 z-40 bg-[#0B1220]/90 flex items-center justify-center p-4"
      onClick={() => setRevealedCount(3)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-xl bg-[#151F32] border border-[#35E0C2] p-6 text-[#E8EEF7] flex flex-col gap-4"
      >
        <h2 className="text-2xl font-bold text-[#35E0C2] text-center">{dict.complete.title}</h2>

        <div className="space-y-2">
          {starRows.map((row, idx) => {
            const shown = idx < revealedCount;
            const lit = shown && row.earned;
            return (
              <div
                key={idx}
                className="px-3.5 py-2.5 rounded-lg bg-[#0B1220] border border-[#3B5278] flex items-center justify-between"
              >
                <span className="text-sm">{row.label}</span>
                <Star
                  className={`w-5 h-5 transition-colors ${
                    lit ? 'text-[#F2C94C] fill-[#F2C94C]' : 'text-[#3B5278]'
                  }`}
                />
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs font-num">
          <div className="p-3 rounded-lg bg-[#0B1220] border border-[#3B5278] flex flex-col gap-1">
            <span className="text-[#9DB0CE]">{dict.complete.timeElapsed}</span>
            <span className="text-base font-bold text-[#E8EEF7]">
              {elapsedSeconds.toFixed(1)}{dict.common.secondsShort} / {parSeconds}{dict.common.secondsShort}
            </span>
          </div>
          <div className="p-3 rounded-lg bg-[#0B1220] border border-[#3B5278] flex flex-col gap-1">
            <span className="text-[#9DB0CE]">{dict.complete.lootCollected}</span>
            <span className="text-base font-bold text-[#F2C94C]">
              {lootCollected}/{lootTotal}
            </span>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onReplay}
            className="min-h-12 px-4 rounded-lg bg-[#0B1220] border border-[#3B5278] hover:border-[#35E0C2] flex items-center gap-1.5 text-sm font-semibold"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{dict.common.retry}</span>
          </button>
          <button
            type="button"
            data-testid="complete-rewards-btn"
            onClick={onContinueToRewards}
            className="flex-1 min-h-12 px-4 rounded-lg bg-[#35E0C2] text-[#0B1220] font-bold text-sm flex items-center justify-center gap-2"
          >
            <span>{dict.complete.toRewards}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
