import type { UpgradeId } from '../../save/schema';

export type TacticalArtKind =
  | UpgradeId
  | 'decoy'
  | 'emp'
  | 'scanner'
  | 'neutralizer'
  | 'demolition';

interface ToolArtProps {
  kind: TacticalArtKind;
  className?: string;
}

export function ToolArt({ kind, className = 'w-10 h-10' }: ToolArtProps) {
  if (kind === 'neutralizer') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="akkarBarrel" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F2C94C" />
            <stop offset="55%" stopColor="#B8861A" />
            <stop offset="100%" stopColor="#4A3408" />
          </linearGradient>
        </defs>
        <path
          d="M10 34 L22 28 L52 28 L56 32 L52 36 L26 36 L21 48 L14 48 L17 37 L10 37 Z"
          fill="#1B2840"
          stroke="#080D16"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <rect x="23" y="25" width="28" height="6.5" rx="2" fill="url(#akkarBarrel)" stroke="#080D16" strokeWidth="1.4" />
        <rect x="44" y="29" width="12" height="4" rx="1.5" fill="#35E0C2" />
        <path d="M56 31 L61 28 M57 32 L62 32 M56 33 L61 36" stroke="#FFD700" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === 'demolition') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="demoCase" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3B4F73" />
            <stop offset="100%" stopColor="#121B2B" />
          </linearGradient>
        </defs>
        <rect x="12" y="18" width="40" height="30" rx="5" fill="url(#demoCase)" stroke="#080C15" strokeWidth="2.2" />
        <rect x="18" y="24" width="28" height="12" rx="2" fill="#08101C" stroke="#FF4D5E" strokeWidth="1.4" />
        <path d="M23 30 L29 30 M32 27 L32 33 M35 30 L41 30" stroke="#FF4D5E" strokeWidth="2" strokeLinecap="round" />
        <circle cx="20" cy="42" r="2.5" fill="#FFB020" />
        <circle cx="32" cy="42" r="2.5" fill="#FF4D5E" />
        <circle cx="44" cy="42" r="2.5" fill="#35E0C2" />
        <path d="M26 18 L26 12 L38 12 L38 18" fill="none" stroke="#F2C94C" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  const normalized: UpgradeId =
    kind === 'decoy'
      ? 'decoy_pocket'
      : kind === 'emp'
        ? 'emp_cell'
        : kind === 'scanner'
          ? 'scanner_lens'
          : kind;

  if (normalized === 'silent_boots') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="bootUpper" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3B4F73" />
            <stop offset="55%" stopColor="#1E2B42" />
            <stop offset="100%" stopColor="#0E1524" />
          </linearGradient>
          <linearGradient id="bootSole" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#1D9E8A" />
            <stop offset="100%" stopColor="#35E0C2" />
          </linearGradient>
        </defs>
        {/* Acoustic damping waves under sole */}
        <path d="M12 53 Q32 58 54 53" fill="none" stroke="#35E0C2" strokeWidth="1.6" strokeOpacity="0.65" strokeDasharray="3 2" />
        <path d="M18 57 Q32 61 48 57" fill="none" stroke="#35E0C2" strokeWidth="1.2" strokeOpacity="0.35" />
        {/* Tactical boot body */}
        <path
          d="M17 13 L31 13 L33 28 L49 35 C53 37 54 42 52 46 L14 46 L14 33 L17 13 Z"
          fill="url(#bootUpper)"
          stroke="#0A101C"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Ankle collar & lace bars */}
        <path d="M17 17 L31 17" stroke="#6E8BB8" strokeWidth="2" strokeLinecap="round" />
        <path d="M29 22 L34 22 M30 27 L36 27" stroke="#9BB4D8" strokeWidth="2" strokeLinecap="round" />
        {/* Shock-absorbing stealth rubber sole */}
        <rect x="13" y="44" width="40" height="5.5" rx="2.5" fill="url(#bootSole)" stroke="#08121A" strokeWidth="1.4" />
        <path d="M20 46.5 L20 49 M28 46.5 L28 49 M36 46.5 L36 49 M44 46.5 L44 49" stroke="#08121A" strokeWidth="1.5" />
      </svg>
    );
  }

  if (normalized === 'night_suit') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <defs>
          <radialGradient id="suitHood" cx="45%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#354D75" />
            <stop offset="65%" stopColor="#18243A" />
            <stop offset="100%" stopColor="#090F1A" />
          </radialGradient>
        </defs>
        {/* Stealth shoulder cloak */}
        <path
          d="M10 54 C12 41 20 36 32 36 C44 36 52 41 54 54 Z"
          fill="#152136"
          stroke="#080D16"
          strokeWidth="2"
        />
        <path d="M20 40 L26 52 M44 40 L38 52" stroke="#35E0C2" strokeWidth="1.6" strokeOpacity="0.65" />
        {/* Sculpted hood & mask */}
        <path
          d="M18 36 C16 20 22 10 32 10 C42 10 48 20 46 36 C42 40 22 40 18 36 Z"
          fill="url(#suitHood)"
          stroke="#070B14"
          strokeWidth="2"
        />
        <ellipse cx="32" cy="28" rx="9" ry="7.5" fill="#090E18" />
        {/* Dual glowing stealth visor optics */}
        <rect x="24.5" y="24.5" width="6.2" height="5" rx="1.8" fill="#35E0C2" />
        <rect x="33.3" y="24.5" width="6.2" height="5" rx="1.8" fill="#35E0C2" />
        <rect x="26" y="25.8" width="2" height="1.6" fill="#E8FFFF" />
        <rect x="34.8" y="25.8" width="2" height="1.6" fill="#E8FFFF" />
      </svg>
    );
  }

  if (normalized === 'nimble_hands') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="pickSteel" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#E6EFFC" />
            <stop offset="100%" stopColor="#6D86AD" />
          </linearGradient>
        </defs>
        {/* Tumbler ring */}
        <circle cx="32" cy="32" r="21" fill="#111C2E" stroke="#3B5278" strokeWidth="3" />
        <path
          d="M 19 15.5 A 21 21 0 0 1 46 16.5"
          fill="none"
          stroke="#35E0C2"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <circle cx="32" cy="32" r="11" fill="#1A2840" stroke="#F2C94C" strokeWidth="2" />
        {/* Precision lockpick & tension wrench */}
        <path d="M12 46 L35 23 L40 26 L38 29 L43 31" fill="none" stroke="url(#pickSteel)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="10" y="44" width="11" height="4.5" rx="2" transform="rotate(-45 15 46)" fill="#F2C94C" stroke="#080D16" strokeWidth="1.2" />
      </svg>
    );
  }

  if (normalized === 'decoy_pocket') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <defs>
          <radialGradient id="decoyBrass" cx="38%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FFF2B8" />
            <stop offset="52%" stopColor="#EBB434" />
            <stop offset="100%" stopColor="#7C5310" />
          </radialGradient>
        </defs>
        {/* Acoustic sonar rings */}
        <circle cx="32" cy="32" r="27" fill="none" stroke="#FFB020" strokeWidth="1.5" strokeOpacity="0.35" strokeDasharray="5 4" />
        <circle cx="32" cy="32" r="22" fill="none" stroke="#FFB020" strokeWidth="1.8" strokeOpacity="0.6" />
        {/* Machined brass acoustic coin puck */}
        <circle cx="32" cy="32" r="15.5" fill="url(#decoyBrass)" stroke="#090D16" strokeWidth="2.2" />
        <circle cx="32" cy="32" r="10.5" fill="none" stroke="#573909" strokeWidth="1.6" />
        {/* Sound emitter vents & teal resonator core */}
        <path d="M32 23 L32 26 M32 38 L32 41 M23 32 L26 32 M38 32 L41 32" stroke="#3E2806" strokeWidth="2" strokeLinecap="round" />
        <circle cx="32" cy="32" r="4.5" fill="#35E0C2" stroke="#08121B" strokeWidth="1.2" />
      </svg>
    );
  }

  if (normalized === 'emp_cell') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="empMetal" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#6A83AD" />
            <stop offset="50%" stopColor="#2A3B59" />
            <stop offset="100%" stopColor="#121B2B" />
          </linearGradient>
          <linearGradient id="empCore" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#2AA8FF" />
            <stop offset="50%" stopColor="#94FFFF" />
            <stop offset="100%" stopColor="#35E0C2" />
          </linearGradient>
        </defs>
        {/* Electric arc discharge */}
        <path d="M12 18 L18 14 L15 22 M52 46 L46 50 L49 42" fill="none" stroke="#4DA6FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {/* Capacitor cylinder */}
        <rect x="11" y="21" width="42" height="22" rx="6" fill="url(#empMetal)" stroke="#080C15" strokeWidth="2.2" />
        {/* Copper induction coils */}
        <rect x="17" y="19" width="4.5" height="26" rx="1.5" fill="#D98A3C" stroke="#080C15" strokeWidth="1.2" />
        <rect x="42.5" y="19" width="4.5" height="26" rx="1.5" fill="#D98A3C" stroke="#080C15" strokeWidth="1.2" />
        {/* Glowing plasma tube */}
        <rect x="23" y="25" width="18" height="14" rx="3" fill="#071824" stroke="#4DA6FF" strokeWidth="1.4" />
        <rect x="25" y="28" width="14" height="8" rx="2" fill="url(#empCore)" />
        <path d="M27 32 L31 28 L33 34 L37 30" fill="none" stroke="#081C26" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  // scanner_lens
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="lensGlass" cx="38%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#A6FFF0" />
          <stop offset="45%" stopColor="#28C9AE" />
          <stop offset="100%" stopColor="#08242C" />
        </radialGradient>
      </defs>
      {/* Radar wave arcs */}
      <path d="M46 14 A 24 24 0 0 1 54 32" fill="none" stroke="#35E0C2" strokeWidth="2" strokeOpacity="0.65" strokeLinecap="round" />
      <path d="M50 9 A 30 30 0 0 1 59 32" fill="none" stroke="#35E0C2" strokeWidth="1.6" strokeOpacity="0.35" strokeLinecap="round" />
      {/* Armored housing */}
      <circle cx="30" cy="34" r="19" fill="#1E2C45" stroke="#080C15" strokeWidth="2.2" />
      <circle cx="30" cy="34" r="15" fill="#0E1726" stroke="#6E89B3" strokeWidth="1.8" />
      {/* Optical glass dome & crosshair */}
      <circle cx="30" cy="34" r="11.5" fill="url(#lensGlass)" />
      <circle cx="30" cy="34" r="6" fill="none" stroke="#0B2228" strokeWidth="1.2" strokeOpacity="0.7" />
      <path d="M30 23 L30 45 M19 34 L41 34" stroke="#0B2228" strokeWidth="1.2" strokeOpacity="0.65" />
      <ellipse cx="26" cy="29" rx="3.5" ry="2" transform="rotate(-30 26 29)" fill="#FFFFFF" fillOpacity="0.6" />
    </svg>
  );
}
