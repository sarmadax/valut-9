import { Calendar, ChevronLeft, ChevronRight, Coins, Crosshair, Flame, Map, Play, Settings as SettingsIcon, Star, Target, Wrench } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { I18nDict } from '../../i18n';
import { LEVELS } from '../../levels';
import { countCompletedChallenges, SPECIAL_CHALLENGES } from '../../progression/challenges';
import type { DailyChallengeSpec } from '../../progression/daily';
import { countTotalStars } from '../../progression/unlocks';
import type { DifficultyMode, SaveDataV1 } from '../../save/schema';

interface MainMenuProps {
  save: SaveDataV1;
  dict: I18nDict;
  daily: DailyChallengeSpec;
  continueLevelId: number;
  maxStars: number;
  difficulty: DifficultyMode;
  onChangeDifficulty: (mode: DifficultyMode) => void;
  onContinue: () => void;
  onLevelSelect: () => void;
  onDailyChallenge: () => void;
  onChallenges: () => void;
  onAkkarEnd: () => void;
  onUpgrades: () => void;
  onSettings: () => void;
}

interface GallerySlide {
  id: string;
  src: string;
  titleKey: 'slideHeroTitle' | 'slideVaultTitle' | 'slideMuseumTitle' | 'slideOpsTitle';
  descKey: 'slideHeroDesc' | 'slideVaultDesc' | 'slideMuseumDesc' | 'slideOpsDesc';
}

const GALLERY_SLIDES: readonly GallerySlide[] = [
  {
    id: 'hero',
    src: '/src/assets/images/hero_shade_stealth_1797115388976.jpg',
    titleKey: 'slideHeroTitle',
    descKey: 'slideHeroDesc',
  },
  {
    id: 'vault',
    src: '/src/assets/images/scene_topdown_vault_1797115389448.jpg',
    titleKey: 'slideVaultTitle',
    descKey: 'slideVaultDesc',
  },
  {
    id: 'museum',
    src: '/src/assets/images/scene_topdown_patrol_1797115390417.jpg',
    titleKey: 'slideMuseumTitle',
    descKey: 'slideMuseumDesc',
  },
  {
    id: 'ops',
    src: '/src/assets/images/scene_gear_dossier_1797115391012.jpg',
    titleKey: 'slideOpsTitle',
    descKey: 'slideOpsDesc',
  },
];

export function MainMenu({
  save,
  dict,
  daily,
  continueLevelId,
  maxStars,
  difficulty,
  onChangeDifficulty,
  onContinue,
  onLevelSelect,
  onDailyChallenge,
  onChallenges,
  onAkkarEnd,
  onUpgrades,
  onSettings,
}: MainMenuProps) {
  const totalStars = countTotalStars(save);
  const installedUpgrades = Object.values(save.upgrades).reduce((a, b) => a + b, 0);
  const clearedChallenges = countCompletedChallenges(save);
  const akkarEndCleared = LEVELS.filter((l) => Boolean(save.achievements[`the_end_L${l.id}`])).length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [manualOverride, setManualOverride] = useState(false);
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (manualOverride || save.settings.reducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % GALLERY_SLIDES.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [manualOverride, save.settings.reducedMotion]);

  const activeSlide = GALLERY_SLIDES[activeIndex];
  const isRtl = save.settings.language === 'ar';
  const DirectionalChevron = isRtl ? ChevronLeft : ChevronRight;

  const handleSelectSlide = (idx: number) => {
    setManualOverride(true);
    setActiveIndex(idx);
  };

  const handleImageError = (src: string) => {
    setFailedSrcs((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
  };

  return (
    <div className="relative min-h-screen w-full bg-[#070B14] text-[#E8EEF7] flex flex-col justify-between overflow-x-hidden overflow-y-auto">
      {/* Full-Bleed Character-Matched Game Key-Art Backdrop */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {GALLERY_SLIDES.map((slide, idx) => {
          const isCurrent = idx === activeIndex;
          if (failedSrcs[slide.src]) return null;
          return (
            <img
              key={slide.id}
              src={slide.src}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => handleImageError(slide.src)}
              className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 ${
                isCurrent ? 'opacity-40' : 'opacity-0'
              }`}
            />
          );
        })}

        {/* Directional Contrast Scrim for Crisp Menu Legibility */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#070B14]/85 via-[#070B14]/55 to-[#070B14]" />
        <div className="absolute inset-0 bg-gradient-to-r rtl:bg-gradient-to-l from-[#070B14]/95 via-[#070B14]/78 to-[#070B14]/25" />

        {/* Subtle Architectural Blueprint Grid Overlay */}
        <svg
          className="absolute inset-0 w-full h-full opacity-[0.07]"
          viewBox="0 0 800 450"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <pattern id="menuBpGrid" width="44" height="44" patternUnits="userSpaceOnUse">
              <path d="M 44 0 L 0 0 0 44" fill="none" stroke="#35E0C2" strokeWidth="0.6" />
            </pattern>
          </defs>
          <rect width="800" height="450" fill="url(#menuBpGrid)" />
        </svg>
      </div>

      {/* Top Game Bar */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-10 pt-5 sm:pt-7 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-md bg-[#0E1728]/90 border border-[#35E0C2]/40 flex items-center justify-center">
            <Crosshair className="w-4 h-4 text-[#35E0C2]" />
          </div>
          <span className="text-xs tracking-widest text-[#9DB4D4] font-num whitespace-nowrap">
            {dict.appSubtitle}
          </span>
        </div>

        <div className="flex items-center gap-5 font-num text-sm shrink-0">
          <div className="flex items-center gap-2 text-[#E8EEF7] tabular-nums">
            <Star className="w-4 h-4 text-[#F2C94C] fill-[#F2C94C]/30" />
            <span>
              {totalStars}/{maxStars}
            </span>
          </div>
          <span aria-hidden="true" className="h-4 w-px bg-[#293B5A]" />
          <div className="flex items-center gap-2 text-[#F2C94C] tabular-nums">
            <Coins className="w-4 h-4" />
            <span>{save.cash.toLocaleString()}</span>
          </div>
        </div>
      </header>

      {/* Main Title Screen Layout */}
      <main className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-10 py-6 sm:py-8 my-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left / Start Game Menu Column */}
        <section className="lg:col-span-5 flex flex-col gap-6">
          <div className="space-y-3">
            <div className="h-0.5 w-14 bg-[#35E0C2]" />
            <h1 className="font-num text-5xl sm:text-6xl font-extrabold tracking-wider text-[#F4F7FB] drop-shadow-[0_6px_24px_rgba(0,0,0,0.75)]">
              VAULT <span className="text-[#35E0C2]">09</span>
            </h1>
            <p className="text-sm sm:text-base text-[#B6C7E0] leading-relaxed max-w-md">
              {dict.menu.tagline}
            </p>
          </div>

          {/* Primary Play CTA */}
          <button
            type="button"
            data-testid="menu-continue-btn"
            onClick={onContinue}
            className="group min-h-14 w-full px-6 py-3.5 rounded-lg bg-[#35E0C2] hover:bg-[#49ECCF] text-[#070B14] font-bold text-base flex items-center justify-between gap-4 shadow-[0_12px_32px_-8px_rgba(53,224,194,0.45)] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8EEF7]"
          >
            <div className="flex items-center gap-3.5">
              <Play className="w-5 h-5 fill-current shrink-0" />
              <div className="flex flex-col text-start">
                <span className="text-base sm:text-lg leading-tight whitespace-nowrap">
                  {dict.menu.play}
                </span>
                <span className="text-xs font-num opacity-80 whitespace-nowrap">
                  {dict.menu.continueTag} · {dict.common.levelPrefix} {continueLevelId}
                </span>
              </div>
            </div>
            <DirectionalChevron className="w-5 h-5 transition-transform duration-150 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
          </button>

          {/* Difficulty Mode Selector */}
          <div className="p-3 rounded-lg bg-[#0D1525]/88 border border-[#293C5E] flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#9BB0CF] whitespace-nowrap">
                {dict.difficulty.title}
              </span>
              <div className="grid grid-cols-3 gap-1.5 flex-1 max-w-xs">
                {(['easy', 'normal', 'hard'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    data-testid={`menu-diff-${mode}-btn`}
                    onClick={() => onChangeDifficulty(mode)}
                    className={`min-h-10 px-2 rounded border text-xs font-bold whitespace-nowrap transition-colors ${
                      difficulty === mode
                        ? 'bg-[#35E0C2] text-[#070B14] border-[#35E0C2]'
                        : 'bg-[#0B1220] text-[#E8EEF7] border-[#293C5E] hover:border-[#35E0C2]/70'
                    }`}
                  >
                    {dict.difficulty[mode]}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-[11px] text-[#8FA5C7] leading-snug">
              {dict.difficulty[`${difficulty}Desc`]}
            </p>
          </div>

          {/* Classic Game Menu Vertical Navigation Stack */}
          <nav aria-label="Main Menu" className="flex flex-col gap-2.5">
            <button
              type="button"
              data-testid="menu-levels-btn"
              onClick={onLevelSelect}
              className="group min-h-14 w-full px-4 py-3 rounded-lg bg-[#0D1525]/88 hover:bg-[#142038]/95 border border-[#293C5E] hover:border-[#35E0C2]/70 flex items-center justify-between gap-3 text-start transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35E0C2]"
            >
              <div className="flex items-center gap-3.5">
                <Map className="w-5 h-5 text-[#35E0C2] shrink-0" />
                <span className="font-semibold text-sm sm:text-base whitespace-nowrap">
                  {dict.menu.levels}
                </span>
              </div>
              <span className="font-num text-xs text-[#8FA5C7] group-hover:text-[#E8EEF7] tabular-nums">
                01–{String(LEVELS.length).padStart(2, '0')}
              </span>
            </button>

            <button
              type="button"
              onClick={onDailyChallenge}
              className="group min-h-14 w-full px-4 py-3 rounded-lg bg-[#0D1525]/88 hover:bg-[#142038]/95 border border-[#293C5E] hover:border-[#F2C94C]/70 flex items-center justify-between gap-3 text-start transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2C94C]"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <Calendar className="w-5 h-5 text-[#F2C94C] shrink-0" />
                <div className="flex flex-col min-w-0">
                  <span className="font-semibold text-sm sm:text-base text-[#F7E5AF] whitespace-nowrap">
                    {dict.menu.daily}
                  </span>
                  <span className="text-xs text-[#9BB0CF] truncate">
                    {dict.dailyMod[daily.modifierKind]}
                  </span>
                </div>
              </div>
              <div className="flex flex-col items-end shrink-0 font-num text-xs tabular-nums">
                {daily.alreadyClaimed ? (
                  <span className="text-[#35E0C2] font-bold">{dict.menu.dailyDone}</span>
                ) : (
                  <span className="text-[#F2C94C]">{daily.dateKey}</span>
                )}
              </div>
            </button>

            <button
              type="button"
              onClick={onChallenges}
              className="group min-h-14 w-full px-4 py-3 rounded-lg bg-[#0D1525]/88 hover:bg-[#142038]/95 border border-[#293C5E] hover:border-[#35E0C2]/70 flex items-center justify-between gap-3 text-start transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35E0C2]"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <Target className="w-5 h-5 text-[#FFB020] shrink-0" />
                <div className="flex flex-col min-w-0">
                  <span className="font-semibold text-sm sm:text-base whitespace-nowrap">
                    {dict.menu.challenges}
                  </span>
                  <span className="text-xs text-[#9BB0CF] truncate">
                    {dict.menu.challengesSub}
                  </span>
                </div>
              </div>
              <span className="font-num text-xs text-[#FFB020] font-semibold tabular-nums shrink-0">
                {clearedChallenges}/{SPECIAL_CHALLENGES.length}
              </span>
            </button>

            <button
              type="button"
              data-testid="menu-akkar-end-btn"
              onClick={onAkkarEnd}
              className="group min-h-14 w-full px-4 py-3 rounded-lg bg-[#1A1019]/90 hover:bg-[#271522]/95 border border-[#FF4D5E]/65 hover:border-[#F2C94C] flex items-center justify-between gap-3 text-start transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2C94C]"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <Flame className="w-5 h-5 text-[#FF4D5E] shrink-0" />
                <div className="flex flex-col min-w-0">
                  <span className="font-semibold text-sm sm:text-base text-[#F7D774] whitespace-nowrap truncate">
                    {dict.menu.akkarEndTitle}
                  </span>
                  <span className="text-xs text-[#C7A7B8] truncate">
                    {dict.menu.akkarEndSub}
                  </span>
                </div>
              </div>
              <span className="font-num text-xs text-[#FF4D5E] font-bold tabular-nums shrink-0">
                {akkarEndCleared}/{LEVELS.length}
              </span>
            </button>

            <button
              type="button"
              onClick={onUpgrades}
              className="group min-h-14 w-full px-4 py-3 rounded-lg bg-[#0D1525]/88 hover:bg-[#142038]/95 border border-[#293C5E] hover:border-[#35E0C2]/70 flex items-center justify-between gap-3 text-start transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35E0C2]"
            >
              <div className="flex items-center gap-3.5">
                <Wrench className="w-5 h-5 text-[#35E0C2] shrink-0" />
                <div className="flex flex-col">
                  <span className="font-semibold text-sm sm:text-base whitespace-nowrap">
                    {dict.menu.upgrades}
                  </span>
                  <span className="text-xs text-[#9BB0CF]">{dict.menu.gearInstalled}</span>
                </div>
              </div>
              <span className="font-num text-xs text-[#35E0C2] font-semibold tabular-nums">
                {installedUpgrades}/12
              </span>
            </button>

            <button
              type="button"
              onClick={onSettings}
              className="group min-h-14 w-full px-4 py-3 rounded-lg bg-[#0D1525]/88 hover:bg-[#142038]/95 border border-[#293C5E] hover:border-[#35E0C2]/70 flex items-center justify-between gap-3 text-start transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35E0C2]"
            >
              <div className="flex items-center gap-3.5">
                <SettingsIcon className="w-5 h-5 text-[#35E0C2] shrink-0" />
                <span className="font-semibold text-sm sm:text-base whitespace-nowrap">
                  {dict.menu.settings}
                </span>
              </div>
              <span className="text-xs text-[#8FA5C7] font-num whitespace-nowrap">
                {dict.menu.langAudioTag}
              </span>
            </button>
          </nav>
        </section>

        {/* Right / End Game Preview Showcase Column */}
        <section className="lg:col-span-7 flex flex-col gap-3.5">
          <div className="flex items-center justify-between text-xs text-[#9BB0CF]">
            <span>{dict.menu.galleryTitle}</span>
            <span className="font-num text-[#35E0C2] tabular-nums">
              0{activeIndex + 1} / 0{GALLERY_SLIDES.length}
            </span>
          </div>

          {/* Primary Game Scene Frame */}
          <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-[#2D4368] bg-[#0B1220] shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
            {failedSrcs[activeSlide.src] ? (
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_60%_35%,#1E3254_0%,#0B1220_75%)] flex items-center justify-center">
                <Crosshair className="w-16 h-16 text-[#35E0C2]/30" />
              </div>
            ) : (
              <img
                src={activeSlide.src}
                alt={dict.menu[activeSlide.titleKey]}
                referrerPolicy="no-referrer"
                onError={() => handleImageError(activeSlide.src)}
                className="w-full h-full object-cover object-center transition-all duration-500"
              />
            )}

            {/* Tactical Corner Reticles */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-3">
              <div className="absolute top-0 start-0 w-4 h-4 border-t-2 border-s-2 border-[#35E0C2]/70" />
              <div className="absolute top-0 end-0 w-4 h-4 border-t-2 border-e-2 border-[#35E0C2]/70" />
              <div className="absolute bottom-0 start-0 w-4 h-4 border-b-2 border-s-2 border-[#35E0C2]/70" />
              <div className="absolute bottom-0 end-0 w-4 h-4 border-b-2 border-e-2 border-[#35E0C2]/70" />
            </div>

            {/* Bottom Caption Scrim */}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#060A12] via-[#060A12]/80 to-transparent p-4 sm:p-6 pt-12">
              <h2 className="text-base sm:text-xl font-bold text-[#F4F7FB]">
                {dict.menu[activeSlide.titleKey]}
              </h2>
              <p className="text-xs sm:text-sm text-[#B8CAE3] mt-1 max-w-xl">
                {dict.menu[activeSlide.descKey]}
              </p>
            </div>
          </div>

          {/* Interactive Scene Thumbnail Selector */}
          <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
            {GALLERY_SLIDES.map((slide, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => handleSelectSlide(idx)}
                  aria-label={dict.menu[slide.titleKey]}
                  aria-pressed={selected}
                  className={`group relative aspect-video rounded-lg overflow-hidden border transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35E0C2] ${
                    selected
                      ? 'border-[#35E0C2] ring-1 ring-[#35E0C2]/60'
                      : 'border-[#263856] opacity-70 hover:opacity-100 hover:border-[#5374A6]'
                  }`}
                >
                  {failedSrcs[slide.src] ? (
                    <div className="w-full h-full bg-[#132038]" />
                  ) : (
                    <img
                      src={slide.src}
                      alt={dict.menu[slide.titleKey]}
                      referrerPolicy="no-referrer"
                      onError={() => handleImageError(slide.src)}
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                    />
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#060A12]/95 to-transparent px-2 py-1 text-start">
                    <span className="block text-[10px] sm:text-xs font-medium text-[#E8EEF7] truncate">
                      {dict.menu[slide.titleKey]}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-10 pb-4 flex items-center justify-between text-xs text-[#6F84A6] font-num">
        <span>VAULT 09</span>
      </footer>
    </div>
  );
}
