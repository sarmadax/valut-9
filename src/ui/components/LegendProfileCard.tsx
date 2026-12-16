import { useState } from 'react';
import { Check, CheckCircle2, Crown, Edit3, ExternalLink, ShieldCheck, Star } from 'lucide-react';
import type { I18nDict } from '../../i18n';
import { countGhostStars, countTotalStars } from '../../progression/unlocks';
import { normalizeYoutubeSubscribeUrl, type SaveDataV1 } from '../../save/schema';

export const AKKAR_PORTRAIT_SRC = '/assets/aistudio/photo_5843478262808515073_y_c130e370.jpg';

interface LegendProfileCardProps {
  save: SaveDataV1;
  totalLevels: number;
  dict: I18nDict;
  onSaveYoutubeUrl?: (url: string) => void;
  compact?: boolean;
}

function YouTubeGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        fill="currentColor"
        d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z"
      />
    </svg>
  );
}

export function LegendProfileCard({
  save,
  totalLevels,
  dict,
  onSaveYoutubeUrl,
  compact = false,
}: LegendProfileCardProps) {
  const [editingUrl, setEditingUrl] = useState(false);
  const [draftUrl, setDraftUrl] = useState(save.akkarYoutubeUrl ?? '');
  const [savedToast, setSavedToast] = useState(false);

  const totalStars = countTotalStars(save);
  const maxStars = totalLevels * 3;
  const completedMissions = Object.values(save.levels).filter((l) => l.completed).length;
  const ghostStars = countGhostStars(save);
  const endClearedCount = Array.from({ length: totalLevels }, (_, idx) => idx + 1).filter((id) =>
    Boolean(save.achievements[`the_end_L${id}`]),
  ).length;
  const finaleCleared =
    Boolean(save.achievements.the_end_master) || Boolean(save.achievements[`the_end_L${totalLevels}`]);

  const youtubeHref = normalizeYoutubeSubscribeUrl(save.akkarYoutubeUrl);

  const handleSaveUrl = () => {
    if (!onSaveYoutubeUrl) return;
    onSaveYoutubeUrl(draftUrl);
    setEditingUrl(false);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2200);
  };

  return (
    <article
      data-testid="legend-akkar-card"
      className="relative overflow-hidden rounded-2xl bg-[#11192B] border-2 border-[#F2C94C]/80 shadow-[0_20px_50px_rgba(0,0,0,0.65)]"
    >
      {/* Subtle blueprint radial glow */}
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'radial-gradient(circle at 18% 20%, rgba(242,201,76,0.28), transparent 45%), radial-gradient(circle at 85% 80%, rgba(53,224,194,0.20), transparent 50%)',
        }}
        aria-hidden="true"
      />

      <div className={`relative z-10 flex flex-col ${compact ? 'md:flex-row' : 'md:flex-row'} gap-5 p-5 sm:p-6`}>
        {/* Portrait Frame */}
        <div className="mx-auto md:mx-0 shrink-0 flex flex-col items-center gap-2.5">
          <div
            className={`relative ${
              compact ? 'w-36 h-44 sm:w-40 sm:h-48' : 'w-44 h-56 sm:w-48 sm:h-60'
            } rounded-xl overflow-hidden border-2 border-[#F2C94C] bg-[#090F1C] shadow-[0_0_24px_rgba(242,201,76,0.22)]`}
          >
            <img
              src={AKKAR_PORTRAIT_SRC}
              alt={dict.akkar.legendCardTitle}
              className="w-full h-full object-cover object-top"
            />
            {/* Verified VIP Seal */}
            <div className="absolute bottom-2 inset-x-2 px-2 py-1 rounded bg-[#0B1220]/90 border border-[#F2C94C]/70 flex items-center justify-center gap-1.5 text-[11px] font-bold text-[#F2C94C]">
              <Crown className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{dict.akkar.rankLegend}</span>
            </div>
          </div>

          <div className="font-num text-[11px] tracking-widest uppercase text-[#9DB0CE]">
            {dict.akkar.legendCardIdLabel}: <span className="text-[#35E0C2] font-bold">{dict.akkar.legendCardIdValue}</span>
          </div>
        </div>

        {/* Identity, Stats & YouTube CTA */}
        <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F2C94C] tracking-wide">
                <ShieldCheck className="w-4 h-4" />
                <span>{dict.akkar.legendCardBadge}</span>
              </span>

              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold border ${
                  finaleCleared
                    ? 'bg-[#122B30] border-[#35E0C2] text-[#35E0C2]'
                    : 'bg-[#1E1922] border-[#F2C94C]/60 text-[#F2C94C]'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {finaleCleared ? dict.akkar.legendCardStatusCleared : dict.akkar.legendCardStatusPending}
                </span>
              </span>
            </div>

            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#F2C94C] tracking-tight">
                {dict.akkar.legendCardTitle}
              </h2>
              <p className="text-xs sm:text-sm text-[#A9BCD9] mt-0.5">{dict.akkar.legendCardSubtitle}</p>
            </div>

            <blockquote className="rounded-lg bg-[#0B1220]/90 border border-[#293B5A] px-3.5 py-2.5 text-xs sm:text-sm text-[#E8EEF7] leading-relaxed">
              {dict.akkar.legendCardQuote}
            </blockquote>

            {/* Career Stat Chips */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="rounded-lg bg-[#0B1220] border border-[#293B5A] px-3 py-2">
                <div className="text-[11px] text-[#9DB0CE]">{dict.akkar.statMissions}</div>
                <div className="font-num text-base font-bold text-[#E8EEF7] tabular-nums">
                  {completedMissions}/{totalLevels}
                </div>
              </div>
              <div className="rounded-lg bg-[#0B1220] border border-[#293B5A] px-3 py-2">
                <div className="text-[11px] text-[#9DB0CE]">{dict.akkar.statStars}</div>
                <div className="font-num text-base font-bold text-[#F2C94C] flex items-center gap-1 tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-[#F2C94C]" />
                  <span>
                    {totalStars}/{maxStars}
                  </span>
                </div>
              </div>
              <div className="rounded-lg bg-[#0B1220] border border-[#293B5A] px-3 py-2">
                <div className="text-[11px] text-[#9DB0CE]">{dict.akkar.statGhost}</div>
                <div className="font-num text-base font-bold text-[#35E0C2] tabular-nums">
                  {ghostStars}/{totalLevels}
                </div>
              </div>
              <div className="rounded-lg bg-[#0B1220] border border-[#293B5A] px-3 py-2">
                <div className="text-[11px] text-[#9DB0CE]">{dict.akkar.statEndProgress}</div>
                <div className="font-num text-base font-bold text-[#FF4D5E] tabular-nums">
                  {endClearedCount}/{totalLevels}
                </div>
              </div>
            </div>
          </div>

          {/* YouTube Subscribe Action */}
          <div className="pt-2 border-t border-[#243452] flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={youtubeHref}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="akkar-youtube-subscribe-btn"
                className="flex-1 min-w-[230px] min-h-12 px-5 py-2.5 rounded-xl bg-[#FF0033] hover:bg-[#FF244D] active:scale-[0.99] text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2.5 shadow-[0_8px_24px_rgba(255,0,51,0.32)] transition-all"
              >
                <YouTubeGlyph />
                <span>{dict.akkar.youtubeSubscribe}</span>
                <ExternalLink className="w-4 h-4 opacity-90 shrink-0" />
              </a>

              {onSaveYoutubeUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setDraftUrl(save.akkarYoutubeUrl ?? '');
                    setEditingUrl((v) => !v);
                  }}
                  className="min-h-12 px-3.5 rounded-xl bg-[#0B1220] border border-[#3B5278] hover:border-[#35E0C2] text-xs font-semibold text-[#A9BCD9] flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#35E0C2]" />
                  <span>{dict.akkar.youtubeEditBtn}</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9DB0CE]">
              <span>{dict.akkar.youtubeSubscribeHint}</span>
              {savedToast && (
                <span className="text-[#35E0C2] font-semibold flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  <span>{dict.akkar.youtubeSavedNotice}</span>
                </span>
              )}
            </div>

            {editingUrl && onSaveYoutubeUrl && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  type="text"
                  dir="ltr"
                  value={draftUrl}
                  onChange={(e) => setDraftUrl(e.target.value)}
                  placeholder={dict.akkar.youtubeEditPlaceholder}
                  className="flex-1 min-w-[200px] min-h-10 px-3 rounded-lg bg-[#0B1220] border border-[#3B5278] focus:border-[#35E0C2] outline-none text-xs text-[#E8EEF7]"
                />
                <button
                  type="button"
                  onClick={handleSaveUrl}
                  className="min-h-10 px-4 rounded-lg bg-[#35E0C2] text-[#0B1220] font-bold text-xs whitespace-nowrap"
                >
                  {dict.akkar.youtubeSaveBtn}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
