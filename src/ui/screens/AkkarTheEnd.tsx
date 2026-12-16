import { useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Coins,
  Crown,
  Flame,
  Play,
  Printer,
  RotateCcw,
} from 'lucide-react';
import type { LevelData } from '../../core/level/types';
import type { I18nDict } from '../../i18n';
import { countCompletedChallenges, SPECIAL_CHALLENGES } from '../../progression/challenges';
import { countGhostStars, countTotalStars } from '../../progression/unlocks';
import type { SaveDataV1 } from '../../save/schema';
import { LegendProfileCard } from '../components/LegendProfileCard';
import { ToolArt } from '../components/ToolArt';

interface AkkarTheEndProps {
  save: SaveDataV1;
  levels: LevelData[];
  dict: I18nDict;
  onClaimAward: () => void;
  onSaveYoutubeUrl: (url: string) => void;
  onOpenLegendCard: () => void;
  onStartMission: (levelId: number) => void;
  onBack: () => void;
}

function BossPortrait() {
  return (
    <svg
      viewBox="0 0 96 96"
      className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-lg border border-[#F2C94C]/50 bg-[#0A101D]"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="bossGlow" cx="50%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#2E3F61" />
          <stop offset="65%" stopColor="#121B2E" />
          <stop offset="100%" stopColor="#070B14" />
        </radialGradient>
        <linearGradient id="bossCoat" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#25344E" />
          <stop offset="100%" stopColor="#0E1524" />
        </linearGradient>
      </defs>
      <rect width="96" height="96" fill="url(#bossGlow)" />
      {/* Subtle blueprint grid */}
      <path d="M0 24 H96 M0 48 H96 M0 72 H96 M24 0 V96 M48 0 V96 M72 0 V96" stroke="#35E0C2" strokeOpacity="0.08" strokeWidth="1" />
      {/* Trench coat shoulders & lapel */}
      <path d="M12 96 C15 68 28 60 48 60 C68 60 81 68 84 96 Z" fill="url(#bossCoat)" stroke="#060A12" strokeWidth="2" />
      <path d="M35 61 L48 82 L61 61" fill="#0B111E" stroke="#F2C94C" strokeWidth="1.4" strokeOpacity="0.7" />
      <path d="M48 68 L48 92" stroke="#F2C94C" strokeWidth="1.8" strokeOpacity="0.8" />
      {/* Head & Noir fedora brim */}
      <ellipse cx="48" cy="44" rx="14" ry="16" fill="#182336" stroke="#080D16" strokeWidth="1.5" />
      <path d="M22 33 Q48 27 74 33 Q48 37 22 33 Z" fill="#0D1422" stroke="#F2C94C" strokeWidth="1.2" strokeOpacity="0.65" />
      <path d="M31 32 L36 16 Q48 13 60 16 L65 32 Z" fill="#121C2E" stroke="#080D16" strokeWidth="1.5" />
      <path d="M33 28 H63" stroke="#F2C94C" strokeWidth="2" strokeOpacity="0.85" />
      {/* Gold-rimmed tactical glasses */}
      <rect x="37" y="40" width="9" height="4.5" rx="1.2" fill="#F2C94C" fillOpacity="0.88" />
      <rect x="50" y="40" width="9" height="4.5" rx="1.2" fill="#F2C94C" fillOpacity="0.88" />
      <path d="M46 42 H50" stroke="#F2C94C" strokeWidth="1.4" />
    </svg>
  );
}

export function AkkarTheEndScreen({
  save,
  levels,
  dict,
  onClaimAward,
  onSaveYoutubeUrl,
  onOpenLegendCard,
  onStartMission,
  onBack,
}: AkkarTheEndProps) {
  const [msgIdx, setMsgIdx] = useState(0);
  const [showAllMsgs, setShowAllMsgs] = useState(false);

  const totalStars = countTotalStars(save);
  const maxStars = levels.length * 3;
  const completedMissions = Object.values(save.levels).filter((l) => l.completed).length;
  const ghostStars = countGhostStars(save);
  const clearedChallenges = countCompletedChallenges(save);
  const installedUpgrades = Object.values(save.upgrades).reduce((a, b) => a + b, 0);
  const endClearedIds = levels
    .filter((l) => Boolean(save.achievements[`the_end_L${l.id}`]))
    .map((l) => l.id);
  const nextCampaignLevel =
    levels.find((l) => !save.achievements[`the_end_L${l.id}`])?.id ?? 1;

  const awardClaimed = Boolean(save.achievements.akkar_the_end_award);

  const rankText =
    totalStars >= 30 || awardClaimed
      ? dict.akkar.rankLegend
      : totalStars >= 15
        ? dict.akkar.rankElite
        : dict.akkar.rankOperative;

  const formatTemplate = (tpl: string, vars: Record<string, string | number>): string => {
    let out = tpl;
    for (const [k, v] of Object.entries(vars)) {
      out = out.replaceAll(`{{${k}}}`, String(v));
    }
    return out;
  };

  const bossMessages = [
    formatTemplate(dict.akkar.bossMsg1, {
      stars: totalStars,
      missions: completedMissions,
      cash: save.cash.toLocaleString(),
    }),
    dict.akkar.bossMsg2,
    dict.akkar.bossMsg3,
  ];

  const isRtl = save.settings.language === 'ar';
  const PrevIcon = isRtl ? ChevronRight : ChevronLeft;
  const NextIcon = isRtl ? ChevronLeft : ChevronRight;

  return (
    <div className="h-screen w-full bg-[#0B1220] text-[#E8EEF7] p-4 sm:p-6 flex flex-col gap-5 overflow-y-auto touch-pan-y">
      <header className="w-full max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-w-12 min-h-12 px-3 rounded-lg bg-[#151F32] border border-[#3B5278] hover:border-[#35E0C2] flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{dict.common.back}</span>
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#F2C94C]">{dict.akkar.title}</h1>
            <p className="text-xs text-[#9DB0CE]">{dict.akkar.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            data-testid="akkar-open-certificate-btn"
            onClick={onOpenLegendCard}
            className="min-h-10 px-3.5 rounded-lg bg-[#151F32] border border-[#F2C94C]/70 hover:border-[#F2C94C] text-xs font-bold text-[#F2C94C] flex items-center gap-1.5 whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span>{dict.akkar.openCertificatePrint}</span>
          </button>

          <div className="font-num text-base font-bold text-[#F2C94C] flex items-center gap-1.5 tabular-nums">
            <Coins className="w-4 h-4" />
            <span>{save.cash.toLocaleString()}</span>
          </div>
        </div>
      </header>

      <div className="w-full max-w-6xl mx-auto">
        <LegendProfileCard
          save={save}
          totalLevels={levels.length}
          dict={dict}
          onSaveYoutubeUrl={onSaveYoutubeUrl}
          compact
        />
      </div>

      <main className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Boss Comms + Grand Award + Signature Gear */}
        <section className="lg:col-span-7 flex flex-col gap-5">
          {/* Boss Direct Comms Card */}
          <div className="rounded-xl bg-[#151F32] border border-[#F2C94C]/60 p-5 flex flex-col gap-4">
            <div className="flex items-start gap-4">
              <BossPortrait />
              <div className="flex-1 min-w-0">
                <div className="text-xs text-[#F2C94C] font-semibold">
                  {dict.akkar.commsTitle}
                </div>
                <h2 className="text-lg font-bold text-[#E8EEF7] mt-0.5">{dict.akkar.bossName}</h2>
                <div className="text-xs text-[#9DB0CE] mt-0.5 flex flex-wrap items-center gap-2">
                  <span>{dict.akkar.bossRole}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#35E0C2] font-semibold">{dict.akkar.playerCallsign}</span>
                </div>
              </div>
            </div>

            {showAllMsgs ? (
              <div className="space-y-3 bg-[#0B1220] border border-[#293B5A] rounded-lg p-4">
                {bossMessages.map((msg, idx) => (
                  <p key={idx} className="text-sm text-[#E8EEF7] leading-relaxed">
                    <span className="font-num text-xs text-[#F2C94C] font-bold me-2">
                      0{idx + 1}.
                    </span>
                    {msg}
                  </p>
                ))}
              </div>
            ) : (
              <div className="bg-[#0B1220] border border-[#293B5A] rounded-lg p-4 min-h-28 flex flex-col justify-between gap-3">
                <p className="text-sm sm:text-base text-[#E8EEF7] leading-relaxed">
                  {bossMessages[msgIdx]}
                </p>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#1E2C45]">
                  <span className="font-num text-xs text-[#9DB0CE] tabular-nums">
                    {formatTemplate(dict.akkar.msgCounter, {
                      current: msgIdx + 1,
                      total: bossMessages.length,
                    })}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={msgIdx === 0}
                      onClick={() => setMsgIdx((i) => Math.max(0, i - 1))}
                      className="min-h-10 px-3 rounded border border-[#3B5278] bg-[#151F32] text-xs font-semibold disabled:opacity-40 flex items-center gap-1 whitespace-nowrap"
                    >
                      <PrevIcon className="w-3.5 h-3.5" />
                      <span>{dict.akkar.msgPrev}</span>
                    </button>
                    {msgIdx < bossMessages.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => setMsgIdx((i) => Math.min(bossMessages.length - 1, i + 1))}
                        className="min-h-10 px-3.5 rounded bg-[#F2C94C] text-[#0B1220] text-xs font-bold flex items-center gap-1 whitespace-nowrap"
                      >
                        <span>{dict.akkar.msgNext}</span>
                        <NextIcon className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowAllMsgs(true)}
                        className="min-h-10 px-3.5 rounded border border-[#35E0C2] text-[#35E0C2] text-xs font-bold whitespace-nowrap"
                      >
                        {dict.akkar.msgSkip}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Boss Grand Award Card */}
          <div className="rounded-xl bg-[#151F32] border border-[#3B5278] p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-lg bg-[#0B1220] border border-[#F2C94C]/60 flex items-center justify-center shrink-0">
                  <Crown className="w-5 h-5 text-[#F2C94C]" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#F2C94C]">{dict.akkar.awardTitle}</h2>
                  <p className="text-xs text-[#A9BCD9] mt-0.5">{dict.akkar.awardDesc}</p>
                </div>
              </div>

              <button
                type="button"
                data-testid="akkar-claim-award-btn"
                disabled={awardClaimed}
                onClick={onClaimAward}
                className={`min-h-12 px-4 rounded-lg font-bold text-sm flex items-center gap-2 whitespace-nowrap transition-colors ${
                  awardClaimed
                    ? 'bg-[#0B1220] border border-[#35E0C2]/60 text-[#35E0C2] cursor-default'
                    : 'bg-[#F2C94C] hover:bg-[#F7D774] text-[#0B1220]'
                }`}
              >
                {awardClaimed ? <CheckCircle2 className="w-4 h-4" /> : <Award className="w-4 h-4" />}
                <span>{awardClaimed ? dict.akkar.awardClaimed : dict.akkar.awardClaim}</span>
              </button>
            </div>

            {/* Signature Gear Issued */}
            <div className="pt-3 border-t border-[#253654]">
              <h3 className="text-xs font-bold text-[#35E0C2] mb-3">{dict.akkar.gearTitle}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-[#0B1220] border border-[#293B5A] flex items-start gap-3">
                  <ToolArt kind="neutralizer" className="w-11 h-11 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#F2C94C]">{dict.akkar.gearSlot4}</div>
                    <p className="text-xs text-[#9DB0CE] mt-1 leading-snug">{dict.akkar.gearSlot4Desc}</p>
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#0B1220] border border-[#293B5A] flex items-start gap-3">
                  <ToolArt kind="demolition" className="w-11 h-11 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#FF4D5E]">{dict.akkar.gearSlot5}</div>
                    <p className="text-xs text-[#9DB0CE] mt-1 leading-snug">{dict.akkar.gearSlot5Desc}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Right Column: Career Dossier + L01-L16 Sweep Launcher */}
        <section className="lg:col-span-5 flex flex-col gap-5">
          {/* Career Stats */}
          <div className="rounded-xl bg-[#151F32] border border-[#3B5278] p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#35E0C2]">{dict.akkar.careerTitle}</h2>
              <span className="text-xs font-semibold text-[#F2C94C]">{rankText}</span>
            </div>

            <div className="divide-y divide-[#253654] text-sm">
              <div className="py-2 flex items-center justify-between">
                <span className="text-[#9DB0CE]">{dict.akkar.statMissions}</span>
                <span className="font-num font-bold tabular-nums">
                  {completedMissions}/{levels.length}
                </span>
              </div>
              <div className="py-2 flex items-center justify-between">
                <span className="text-[#9DB0CE]">{dict.akkar.statStars}</span>
                <span className="font-num font-bold text-[#F2C94C] tabular-nums">
                  {totalStars}/{maxStars}
                </span>
              </div>
              <div className="py-2 flex items-center justify-between">
                <span className="text-[#9DB0CE]">{dict.akkar.statGhost}</span>
                <span className="font-num font-bold text-[#35E0C2] tabular-nums">
                  {ghostStars}/{levels.length}
                </span>
              </div>
              <div className="py-2 flex items-center justify-between">
                <span className="text-[#9DB0CE]">{dict.akkar.statChallenges}</span>
                <span className="font-num font-bold tabular-nums">
                  {clearedChallenges}/{SPECIAL_CHALLENGES.length}
                </span>
              </div>
              <div className="py-2 flex items-center justify-between">
                <span className="text-[#9DB0CE]">{dict.akkar.statGear}</span>
                <span className="font-num font-bold tabular-nums">{installedUpgrades}/12</span>
              </div>
              <div className="py-2 flex items-center justify-between">
                <span className="text-[#9DB0CE]">{dict.akkar.statEndProgress}</span>
                <span className="font-num font-bold text-[#FF4D5E] tabular-nums">
                  {endClearedIds.length}/{levels.length}
                </span>
              </div>
            </div>
          </div>

          {/* Launch Controls & L01-L16 Stage Grid */}
          <div className="rounded-xl bg-[#151F32] border border-[#FF4D5E]/50 p-5 flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <button
                type="button"
                data-testid="akkar-launch-btn"
                onClick={() => onStartMission(nextCampaignLevel)}
                className="min-h-14 w-full px-5 rounded-xl bg-[#FF4D5E] hover:bg-[#FF6372] text-[#0B1220] font-bold text-base flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Flame className="w-5 h-5" />
                <span>
                  {endClearedIds.length > 0 && endClearedIds.length < levels.length
                    ? formatTemplate(dict.akkar.continueCampaign, { level: nextCampaignLevel })
                    : dict.akkar.launchCampaign}
                </span>
              </button>

              {endClearedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => onStartMission(1)}
                  className="min-h-11 w-full px-4 rounded-lg bg-[#0B1220] border border-[#3B5278] hover:border-[#35E0C2] text-xs font-semibold flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{dict.akkar.replayCampaign}</span>
                </button>
              )}
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#9DB0CE]">{dict.akkar.stageGridTitle}</div>
              <div className="grid grid-cols-4 gap-2">
                {levels.map((lvl) => {
                  const done = endClearedIds.includes(lvl.id);
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => onStartMission(lvl.id)}
                      title={save.settings.language === 'ar' ? lvl.name : lvl.nameEn}
                      className={`min-h-11 rounded-lg border font-num text-xs font-bold flex items-center justify-center gap-1 transition-colors ${
                        done
                          ? 'bg-[#122B30] border-[#35E0C2] text-[#35E0C2]'
                          : 'bg-[#0B1220] border-[#293B5A] hover:border-[#FF4D5E] text-[#E8EEF7]'
                      }`}
                    >
                      <Play className="w-3 h-3" />
                      <span>L{String(lvl.id).padStart(2, '0')}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
