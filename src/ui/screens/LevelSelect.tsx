import { ArrowLeft, Coins, Lock, Star, Timer } from 'lucide-react';
import { resolveEnvironmentTheme } from '../../assets/manifest';
import { ECONOMY_CONFIG } from '../../core/config';
import type { LevelData } from '../../core/level/types';
import type { I18nDict } from '../../i18n';
import { countChapterStars, isLevelUnlocked } from '../../progression/unlocks';
import type { LanguageCode, SaveDataV1 } from '../../save/schema';

interface LevelSelectProps {
  levels: LevelData[];
  save: SaveDataV1;
  language: LanguageCode;
  dict: I18nDict;
  onSelectLevel: (levelId: number) => void;
  onBack: () => void;
}

function LevelBlueprintPreview({ level, unlocked }: { level: LevelData; unlocked: boolean }) {
  const theme = resolveEnvironmentTheme(level.environment);
  const rows = level.tiles;
  const h = rows.length;
  const w = rows[0]?.length ?? 16;

  return (
    <svg
      aria-hidden="true"
      style={{ direction: 'ltr', backgroundColor: theme.floorHex }}
      viewBox={`0 0 ${w} ${h}`}
      className={`w-full h-24 rounded-lg border ${
        unlocked ? 'border-[#2C4166]' : 'border-[#1E2B42] opacity-50'
      }`}
      shapeRendering="crispEdges"
    >
      {rows.map((row, y) =>
        row.split('').map((ch, x) => {
          if (ch === '#' || ch === 'C') {
            return <rect key={`${x}_${y}`} x={x} y={y} width={1} height={1} fill={theme.wallHex} />;
          }
          if (ch === 's') {
            return <rect key={`${x}_${y}`} x={x} y={y} width={1} height={1} fill="#040812" fillOpacity={0.7} />;
          }
          if (ch === 'V') {
            return <circle key={`${x}_${y}`} cx={x + 0.5} cy={y + 0.5} r={0.48} fill="#F2C94C" />;
          }
          if (ch === 'E') {
            return (
              <rect
                key={`${x}_${y}`}
                x={x + 0.15}
                y={y + 0.15}
                width={0.7}
                height={0.7}
                fill="none"
                stroke="#35E0C2"
                strokeWidth={0.2}
              />
            );
          }
          if (ch === 'S') {
            return <circle key={`${x}_${y}`} cx={x + 0.5} cy={y + 0.5} r={0.35} fill="#35E0C2" />;
          }
          return null;
        }),
      )}
    </svg>
  );
}

export function LevelSelect({
  levels,
  save,
  language,
  dict,
  onSelectLevel,
  onBack,
}: LevelSelectProps) {
  const ch1Stars = countChapterStars(save, 1);

  return (
    <div className="min-h-screen w-full bg-[#0B1220] text-[#E8EEF7] p-4 sm:p-6 flex flex-col gap-5">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-w-12 min-h-12 px-3 rounded-lg bg-[#151F32] border border-[#3B5278] hover:border-[#35E0C2] flex items-center gap-1.5 text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{dict.common.back}</span>
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold">{dict.levels.title}</h1>
            <p className="text-xs text-[#35E0C2]">{dict.levels.chapter1}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 font-num text-sm">
          <div className="px-3 py-2 rounded-lg bg-[#151F32] border border-[#3B5278] flex items-center gap-1.5">
            <Star className="w-4 h-4 text-[#F2C94C]" />
            <span>{ch1Stars}/30</span>
          </div>
          <div className="px-3 py-2 rounded-lg bg-[#151F32] border border-[#3B5278] flex items-center gap-1.5 text-[#F2C94C]">
            <Coins className="w-4 h-4" />
            <span>{save.cash.toLocaleString()}</span>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
        {levels.map((lvl) => {
          const rec = save.levels[String(lvl.id)];
          const lockState = isLevelUnlocked(save, lvl.id);
          const title = language === 'ar' ? lvl.name : lvl.nameEn;

          return (
            <button
              key={lvl.id}
              type="button"
              disabled={!lockState.unlocked}
              data-testid={`level-card-${lvl.id}`}
              onClick={() => onSelectLevel(lvl.id)}
              className={`p-3.5 rounded-xl border text-start flex flex-col justify-between gap-3 min-h-52 transition-colors ${
                lockState.unlocked
                  ? 'bg-[#151F32] border-[#3B5278] hover:border-[#35E0C2]'
                  : 'bg-[#101828] border-[#24324A] opacity-65 cursor-not-allowed'
              }`}
            >
              <div className="space-y-2.5 w-full">
                <LevelBlueprintPreview level={lvl} unlocked={lockState.unlocked} />

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-num text-xs text-[#35E0C2] font-bold">
                      L{String(lvl.id).padStart(2, '0')}
                    </span>
                    <h2 className="text-base font-bold mt-0.5">{title}</h2>
                    <p className="text-xs text-[#8EA2C2]">{lvl.environment}</p>
                  </div>
                  {!lockState.unlocked && <Lock className="w-4 h-4 text-[#FF4D5E] shrink-0" />}
                </div>
              </div>

              {lockState.unlocked ? (
                <div className="space-y-2 w-full">
                  <div className="flex items-center gap-1.5">
                    {[
                      rec?.stars.completion,
                      rec?.stars.ghost,
                      rec?.stars.speed,
                    ].map((earned, idx) => (
                      <Star
                        key={idx}
                        className={`w-4 h-4 ${
                          earned ? 'text-[#F2C94C] fill-[#F2C94C]' : 'text-[#3B5278]'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-xs font-num text-[#A9BCD9]">
                    <span className="flex items-center gap-1">
                      <Coins className="w-3.5 h-3.5 text-[#F2C94C]" />
                      {lvl.vaultValue}
                    </span>
                    <span className="flex items-center gap-1">
                      <Timer className="w-3.5 h-3.5 text-[#35E0C2]" />
                      {rec?.bestTimeSeconds != null
                        ? `${rec.bestTimeSeconds.toFixed(1)}${dict.common.secondsShort}`
                        : `${lvl.parSeconds}${dict.common.secondsShort}`}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#FF4D5E]">
                  {lockState.reason === 'chapter_stars_gate'
                    ? dict.levels.gateRequired
                    : dict.levels.unlockPrev}
                </p>
              )}
            </button>
          );
        })}
      </div>

      {/* Chapter 2 Gate Indicator */}
      <div className="p-4 rounded-xl bg-[#101828] border border-[#24324A] flex items-center justify-between text-xs text-[#9DB0CE]">
        <span>{dict.levels.chapter2}</span>
        <span className="font-num">
          {ch1Stars}/{ECONOMY_CONFIG.chapterGateStars} ★
        </span>
      </div>
    </div>
  );
}
