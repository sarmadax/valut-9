import { ArrowLeft, CheckCircle2, Coins, Play, ShieldAlert } from 'lucide-react';
import { resolveEnvironmentTheme } from '../../assets/manifest';
import type { LevelData } from '../../core/level/types';
import type { I18nDict } from '../../i18n';
import {
  isChallengeCompleted,
  SPECIAL_CHALLENGES,
  type SpecialChallengeSpec,
} from '../../progression/challenges';
import type { LanguageCode, SaveDataV1 } from '../../save/schema';

interface ChallengesProps {
  levels: LevelData[];
  save: SaveDataV1;
  language: LanguageCode;
  dict: I18nDict;
  onSelectChallenge: (challenge: SpecialChallengeSpec) => void;
  onBack: () => void;
}

function ChallengeBlueprintPreview({
  level,
  mirrored,
}: {
  level: LevelData;
  mirrored: boolean;
}) {
  const theme = resolveEnvironmentTheme(level.environment);
  const rows = mirrored
    ? level.tiles.map((row) => row.split('').reverse().join(''))
    : level.tiles;
  const h = rows.length;
  const w = rows[0]?.length ?? 16;

  return (
    <svg
      aria-hidden="true"
      style={{ direction: 'ltr', backgroundColor: theme.floorHex }}
      viewBox={`0 0 ${w} ${h}`}
      className="w-full h-24 rounded-lg border border-[#2C4166]"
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

export function ChallengesScreen({
  levels,
  save,
  language,
  dict,
  onSelectChallenge,
  onBack,
}: ChallengesProps) {
  const completedCount = SPECIAL_CHALLENGES.filter((c) => isChallengeCompleted(save, c.id)).length;

  return (
    <div className="min-h-screen w-full bg-[#0B1220] text-[#E8EEF7] p-4 sm:p-6 flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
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
            <h1 className="text-xl sm:text-2xl font-bold">{dict.challenges.title}</h1>
            <p className="text-xs text-[#A9BCD9]">{dict.challenges.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 font-num text-sm">
          <span className="text-[#35E0C2] font-bold">
            {completedCount}/{SPECIAL_CHALLENGES.length}
          </span>
          <span aria-hidden="true" className="h-4 w-px bg-[#293B5A]" />
          <div className="flex items-center gap-1.5 text-[#F2C94C]">
            <Coins className="w-4 h-4" />
            <span>{save.cash.toLocaleString()}</span>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {SPECIAL_CHALLENGES.map((challenge) => {
          const level = levels.find((l) => l.id === challenge.levelId) ?? levels[0];
          const copy = dict.challenges.items[challenge.id as keyof typeof dict.challenges.items];
          const completed = isChallengeCompleted(save, challenge.id);
          const levelName = language === 'ar' ? level.name : level.nameEn;

          return (
            <div
              key={challenge.id}
              className={`p-4 rounded-xl border flex flex-col justify-between gap-3.5 ${
                completed
                  ? 'bg-[#132234] border-[#35E0C2]/60'
                  : 'bg-[#151F32] border-[#3B5278]'
              }`}
            >
              <div className="space-y-3">
                <ChallengeBlueprintPreview
                  level={level}
                  mirrored={Boolean(challenge.modifiers.mirrorMap)}
                />

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#35E0C2] font-num">
                      <span>L{String(level.id).padStart(2, '0')}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-sans text-[#A9BCD9]">{levelName}</span>
                    </div>
                    <h2 className="text-base sm:text-lg font-bold text-[#E8EEF7] mt-0.5">
                      {copy?.title ?? challenge.id}
                    </h2>
                  </div>

                  {completed && (
                    <span className="flex items-center gap-1 text-xs font-bold text-[#35E0C2] shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{dict.challenges.completed}</span>
                    </span>
                  )}
                </div>

                <p className="text-xs text-[#B6C7E0] leading-relaxed">
                  {copy?.desc}
                </p>

                <div className="border-t border-[#253654] pt-2.5 space-y-1">
                  <div className="text-[11px] font-bold text-[#9DB0CE]">
                    {dict.challenges.rulesTitle}
                  </div>
                  <ul className="space-y-1 text-xs text-[#FFB020]">
                    {challenge.tags.map((tag) => (
                      <li key={tag} className="flex items-start gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{dict.dailyMod[tag]}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-1.5 text-sm font-num font-bold text-[#F2C94C]">
                  <Coins className="w-4 h-4" />
                  <span>+{challenge.bonusCash.toLocaleString()}</span>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectChallenge(challenge)}
                  className="min-h-11 px-4 rounded-lg bg-[#35E0C2] hover:bg-[#50edd2] text-[#0B1220] font-bold text-xs flex items-center gap-1.5 transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{dict.challenges.launch}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
