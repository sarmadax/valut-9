import { Calendar, Coins, Map, Play, Settings as SettingsIcon, Star, Wrench } from 'lucide-react';
import type { I18nDict } from '../../i18n';
import type { DailyChallengeSpec } from '../../progression/daily';
import { countTotalStars } from '../../progression/unlocks';
import type { SaveDataV1 } from '../../save/schema';

interface MainMenuProps {
  save: SaveDataV1;
  dict: I18nDict;
  daily: DailyChallengeSpec;
  continueLevelId: number;
  maxStars: number;
  onContinue: () => void;
  onLevelSelect: () => void;
  onDailyChallenge: () => void;
  onUpgrades: () => void;
  onSettings: () => void;
}

export function MainMenu({
  save,
  dict,
  daily,
  continueLevelId,
  maxStars,
  onContinue,
  onLevelSelect,
  onDailyChallenge,
  onUpgrades,
  onSettings,
}: MainMenuProps) {
  const totalStars = countTotalStars(save);

  return (
    <div className="relative min-h-screen w-full bg-[#0B1220] text-[#E8EEF7] flex flex-col justify-between p-5 sm:p-8 overflow-hidden">
      {/* Animated Architectural Blueprint Grid Background (SVG) */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-20"
        viewBox="0 0 800 450"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <pattern id="bpGrid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#35E0C2" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="800" height="450" fill="url(#bpGrid)" />
        <rect x="90" y="70" width="240" height="170" fill="none" stroke="#3B5278" strokeWidth="2" />
        <rect x="440" y="130" width="260" height="210" fill="none" stroke="#3B5278" strokeWidth="2" />
        <circle cx="570" cy="235" r="44" fill="none" stroke="#F2C94C" strokeWidth="1.5" strokeDasharray="6 4" />
        <path d="M 330 155 L 440 155" stroke="#35E0C2" strokeWidth="1.5" strokeDasharray="4 4" />
      </svg>

      {/* Top Resource Bar */}
      <header className="relative z-10 flex items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#35E0C2] font-num">
            {dict.appSubtitle}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-3 py-2 rounded-lg bg-[#151F32] border border-[#3B5278] flex items-center gap-2 font-num text-sm">
            <Star className="w-4 h-4 text-[#F2C94C]" />
            <span>{totalStars}/{maxStars}</span>
          </div>
          <div className="px-3 py-2 rounded-lg bg-[#151F32] border border-[#3B5278] flex items-center gap-2 font-num text-sm text-[#F2C94C]">
            <Coins className="w-4 h-4" />
            <span>{save.cash.toLocaleString()}</span>
          </div>
        </div>
      </header>

      {/* Main Hero & Primary CTA */}
      <main className="relative z-10 max-w-2xl my-auto py-6 flex flex-col gap-6">
        <div className="space-y-2">
          <h1 className="font-num text-5xl sm:text-6xl font-bold tracking-wider text-[#E8EEF7]">
            VAULT <span className="text-[#35E0C2]">09</span>
          </h1>
          <p className="text-sm sm:text-base text-[#A9BCD9] max-w-xl leading-relaxed">
            {dict.menu.tagline}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-testid="menu-continue-btn"
            onClick={onContinue}
            className="min-h-14 px-6 py-3 rounded-xl bg-[#35E0C2] text-[#0B1220] font-bold text-base flex items-center gap-2.5 hover:opacity-90 transition-opacity"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>
              {dict.menu.play} ({dict.common.levelPrefix} {continueLevelId})
            </span>
          </button>

          <button
            type="button"
            data-testid="menu-levels-btn"
            onClick={onLevelSelect}
            className="min-h-14 px-5 py-3 rounded-xl bg-[#151F32] border border-[#3B5278] hover:border-[#35E0C2] font-semibold text-sm flex items-center gap-2"
          >
            <Map className="w-4 h-4 text-[#35E0C2]" />
            <span>{dict.menu.levels}</span>
          </button>
        </div>

        {/* Secondary Actions Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={onDailyChallenge}
            className="min-h-14 p-3.5 rounded-xl bg-[#151F32] border border-[#3B5278] hover:border-[#F2C94C] text-start flex flex-col gap-1"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-sm flex items-center gap-1.5 text-[#F2C94C]">
                <Calendar className="w-4 h-4" />
                {dict.menu.daily}
              </span>
              {daily.alreadyClaimed && (
                <span className="text-[11px] font-bold text-[#35E0C2]">
                  {dict.menu.dailyDone}
                </span>
              )}
            </div>
            <span className="text-xs text-[#9DB0CE]">{dict.dailyMod[daily.modifierKind]}</span>
            <span className="font-num text-[11px] text-[#8EA2C2]">{daily.dateKey}</span>
          </button>

          <button
            type="button"
            onClick={onUpgrades}
            className="min-h-14 p-3.5 rounded-xl bg-[#151F32] border border-[#3B5278] hover:border-[#35E0C2] text-start flex flex-col justify-center gap-1"
          >
            <span className="font-semibold text-sm flex items-center gap-2">
              <Wrench className="w-4 h-4 text-[#35E0C2]" />
              {dict.menu.upgrades}
            </span>
            <span className="text-xs text-[#9DB0CE] font-num">
              {Object.values(save.upgrades).reduce((a, b) => a + b, 0)}/12
            </span>
          </button>

          <button
            type="button"
            onClick={onSettings}
            className="min-h-14 p-3.5 rounded-xl bg-[#151F32] border border-[#3B5278] hover:border-[#35E0C2] text-start flex flex-col justify-center gap-1"
          >
            <span className="font-semibold text-sm flex items-center gap-2">
              <SettingsIcon className="w-4 h-4 text-[#35E0C2]" />
              {dict.menu.settings}
            </span>
            <span className="text-xs text-[#9DB0CE]">AR / EN · Audio</span>
          </button>
        </div>
      </main>

      <footer className="relative z-10 text-xs text-[#6F84A6] font-num">
        v1.0.0 · Blueprint Noir
      </footer>
    </div>
  );
}
