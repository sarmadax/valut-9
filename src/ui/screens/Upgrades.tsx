import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Coins, Play, RotateCcw, Shield } from 'lucide-react';
import { formatTemplate, type I18nDict } from '../../i18n';
import { getNextUpgradeCost, getUpgradeSpec, UPGRADES } from '../../progression/upgrades';
import type { SaveDataV1, UpgradeId } from '../../save/schema';
import { ToolArt } from '../components/ToolArt';

interface UpgradesProps {
  save: SaveDataV1;
  dict: I18nDict;
  onPurchase: (id: UpgradeId) => void;
  onBack: () => void;
}

const SIM_DURATION_MS: Record<UpgradeId, number> = {
  silent_boots: 1800,
  night_suit: 2000,
  nimble_hands: 1400,
  decoy_pocket: 2400,
  emp_cell: 2100,
  scanner_lens: 2100,
};

function GearLabSimulator({
  id,
  tier,
  dict,
}: {
  id: UpgradeId;
  tier: number;
  dict: I18nDict;
}) {
  const [simRun, setSimRun] = useState(0);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);

  const spec = getUpgradeSpec(id);
  const currentEffectVal =
    tier > 0 && spec
      ? spec.levels[tier - 1].effectValue
      : id === 'silent_boots'
        ? 1.0
        : id === 'night_suit'
          ? 0.5
          : id === 'nimble_hands'
            ? 1.0
            : 0;
  const nextEffectVal = spec && tier < spec.maxLevel ? spec.levels[tier].effectValue : null;

  useEffect(() => {
    if (!playing) return;
    const duration = SIM_DURATION_MS[id];
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setProgress(p);
      if (p < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setPlaying(false);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [playing, simRun, id]);

  const handleRunTest = () => {
    setProgress(0);
    setSimRun((n) => n + 1);
    setPlaying(true);
  };

  const handleReset = () => {
    setPlaying(false);
    setProgress(0);
  };

  const actionLabel =
    id === 'silent_boots'
      ? dict.upgrades.simTestStep
      : id === 'night_suit'
        ? dict.upgrades.simTestStealth
        : id === 'nimble_hands'
          ? dict.upgrades.simTestLock
          : id === 'decoy_pocket'
            ? dict.upgrades.simTestToss
            : id === 'emp_cell'
              ? dict.upgrades.simTestPulse
              : dict.upgrades.simTestScan;

  const empSeconds = 6 + (id === 'emp_cell' ? currentEffectVal : 0);
  const scanSeconds = 5 + (id === 'scanner_lens' ? currentEffectVal : 0);

  return (
    <div className="rounded-xl bg-[#0D1626] border border-[#3B5278] p-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-[#35E0C2]" />
          <span className="text-xs font-bold uppercase tracking-wide text-[#35E0C2]">
            {dict.upgrades.previewAction}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {progress > 0 && !playing && (
            <button
              type="button"
              onClick={handleReset}
              aria-label={dict.common.retry}
              className="min-h-10 px-2.5 rounded-lg bg-[#151F32] border border-[#3B5278] hover:border-[#35E0C2] text-[#A9BCD9] flex items-center justify-center"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={handleRunTest}
            className="min-h-10 px-3.5 rounded-lg bg-[#35E0C2] hover:bg-[#52ebd1] text-[#0B1220] text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{actionLabel}</span>
          </button>
        </div>
      </div>

      {/* Interactive Blueprint Viewport */}
      <div className="relative rounded-lg overflow-hidden border border-[#253654] bg-[#08101D]">
        <svg viewBox="0 0 360 156" className="w-full h-44 sm:h-48 block" aria-hidden="true">
          <defs>
            <pattern id="labGrid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#182742" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="360" height="156" fill="#08101D" />
          <rect width="360" height="156" fill="url(#labGrid)" />

          {/* SILENT BOOTS LAB */}
          {id === 'silent_boots' && (() => {
            const pX = 68 + progress * 112;
            const pY = 92;
            const baseR = 62;
            const activeR = baseR * currentEffectVal;
            const pulseT = progress > 0 ? (progress * 2.5) % 1 : 0;
            const alerted = progress > 0.25 && activeR >= 56;
            return (
              <g>
                {/* Wall partition */}
                <rect x="200" y="18" width="14" height="72" rx="2" fill="#1E2C45" stroke="#3B5278" strokeWidth="1.5" />
                {/* Standard noise reference ring */}
                <circle cx={pX} cy={pY} r={baseR} fill="none" stroke="#FF4D5E" strokeOpacity="0.28" strokeDasharray="4 4" strokeWidth="1.4" />
                {/* Upgraded active noise ring */}
                <circle cx={pX} cy={pY} r={activeR} fill="#35E0C2" fillOpacity="0.06" stroke="#35E0C2" strokeOpacity="0.7" strokeWidth="1.8" />
                {progress > 0 && (
                  <circle
                    cx={pX}
                    cy={pY}
                    r={Math.max(8, activeR * pulseT)}
                    fill="none"
                    stroke="#35E0C2"
                    strokeOpacity={Math.max(0, 1 - pulseT)}
                    strokeWidth="2"
                  />
                )}
                {/* Guard beyond wall */}
                <circle cx="255" cy="54" r="11" fill="#1C263B" stroke={alerted ? '#FFB020' : '#FF4D5E'} strokeWidth="2" />
                <circle cx="255" cy="54" r="4" fill={alerted ? '#FFB020' : '#E8EEF7'} />
                {/* Operative Shade */}
                <circle cx={pX} cy={pY} r="10" fill="#1E2D45" stroke="#35E0C2" strokeWidth="2" />
                <circle cx={pX + 3} cy={pY} r="2.2" fill="#35E0C2" />
              </g>
            );
          })()}

          {/* NIGHT SUIT LAB */}
          {id === 'night_suit' && (() => {
            const shadowW = 110;
            const baseRange = 175;
            const effectiveRange = baseRange * currentEffectVal;
            const sweepAngle = progress > 0 ? Math.sin(progress * Math.PI * 2) * 0.28 : -0.1;
            const guardX = 285;
            const guardY = 78;
            const opX = 104;
            const opY = 78;
            const dist = guardX - opX;
            const seen = effectiveRange >= dist && Math.abs(sweepAngle) < 0.18;
            return (
              <g>
                {/* Shadow zone */}
                <rect x="44" y="26" width={shadowW} height="104" rx="8" fill="#050811" stroke="#35E0C2" strokeOpacity="0.35" strokeDasharray="4 3" />
                {/* Guard vision cone */}
                <path
                  d={`M ${guardX} ${guardY} L ${guardX - Math.cos(sweepAngle - 0.35) * baseRange} ${guardY - Math.sin(sweepAngle - 0.35) * baseRange} L ${guardX - Math.cos(sweepAngle + 0.35) * baseRange} ${guardY - Math.sin(sweepAngle + 0.35) * baseRange} Z`}
                  fill="#FF4D5E"
                  fillOpacity="0.12"
                  stroke="#FF4D5E"
                  strokeOpacity="0.3"
                />
                {/* Compressed night-suit sightline */}
                <path
                  d={`M ${guardX} ${guardY} L ${guardX - Math.cos(sweepAngle - 0.35) * effectiveRange} ${guardY - Math.sin(sweepAngle - 0.35) * effectiveRange} L ${guardX - Math.cos(sweepAngle + 0.35) * effectiveRange} ${guardY - Math.sin(sweepAngle + 0.35) * effectiveRange} Z`}
                  fill="#FFB020"
                  fillOpacity="0.18"
                  stroke="#FFB020"
                  strokeOpacity="0.7"
                />
                {/* Guard */}
                <circle cx={guardX} cy={guardY} r="12" fill="#1E293E" stroke="#FF4D5E" strokeWidth="2" />
                {/* Operative in shadow */}
                <circle cx={opX} cy={opY} r="11" fill="#0D192B" stroke={seen ? '#FF4D5E' : '#35E0C2'} strokeWidth="2" />
                <rect x={opX - 5} y={opY - 2} width="3.5" height="2.5" rx="1" fill="#35E0C2" />
                <rect x={opX + 1.5} y={opY - 2} width="3.5" height="2.5" rx="1" fill="#35E0C2" />
              </g>
            );
          })()}

          {/* NIMBLE HANDS LAB */}
          {id === 'nimble_hands' && (() => {
            const cx = 180;
            const cy = 78;
            const r = 50;
            const arcDeg = 52 * currentEffectVal;
            const startRad = ((-90 - arcDeg / 2) * Math.PI) / 180;
            const endRad = ((-90 + arcDeg / 2) * Math.PI) / 180;
            const x1 = cx + Math.cos(startRad) * r;
            const y1 = cy + Math.sin(startRad) * r;
            const x2 = cx + Math.cos(endRad) * r;
            const y2 = cy + Math.sin(endRad) * r;
            const needleRad = progress > 0 ? ((-210 + progress * 120) * Math.PI) / 180 : (-200 * Math.PI) / 180;
            const locked = progress >= 0.92;
            return (
              <g>
                <circle cx={cx} cy={cy} r={r} fill="#0E192B" stroke="#2D4366" strokeWidth="8" />
                {/* Safe target arc */}
                <path
                  d={`M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`}
                  fill="none"
                  stroke={locked ? '#35E0C2' : '#F2C94C'}
                  strokeWidth="9"
                  strokeLinecap="round"
                />
                <circle cx={cx} cy={cy} r="22" fill="#152136" stroke={locked ? '#35E0C2' : '#3B5278'} strokeWidth="2" />
                <line
                  x1={cx}
                  y1={cy}
                  x2={cx + Math.cos(needleRad) * (r + 8)}
                  y2={cy + Math.sin(needleRad) * (r + 8)}
                  stroke={locked ? '#35E0C2' : '#E8EEF7'}
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <circle cx={cx} cy={cy} r="5" fill={locked ? '#35E0C2' : '#F2C94C'} />
              </g>
            );
          })()}

          {/* DECOY POCKET LAB */}
          {id === 'decoy_pocket' && (() => {
            const throwP = Math.min(1, progress / 0.35);
            const lureP = progress > 0.35 ? Math.min(1, (progress - 0.35) / 0.65) : 0;
            const coinX = 62 + throwP * 92;
            const coinY = 108 - Math.sin(throwP * Math.PI) * 32;
            const guardX = 278 - lureP * 102;
            const guardY = 48 + lureP * 48;
            const ringR = lureP > 0 ? 14 + ((lureP * 2.2) % 1) * 58 : 0;
            return (
              <g>
                {/* Vault corridor */}
                <rect x="298" y="20" width="38" height="58" rx="4" fill="#152136" stroke="#F2C94C" strokeWidth="1.8" />
                <text x="317" y="54" textAnchor="middle" fill="#F2C94C" fontSize="11" fontWeight="bold">V</text>
                <rect x="210" y="18" width="14" height="54" rx="2" fill="#1E2C45" stroke="#3B5278" strokeWidth="1.5" />
                {/* Trajectory arc */}
                <path d="M 62 108 Q 108 60 154 108" fill="none" stroke="#FFB020" strokeOpacity="0.4" strokeDasharray="4 4" strokeWidth="1.5" />
                {/* Sound lure rings */}
                {lureP > 0 && (
                  <>
                    <circle cx="154" cy="108" r="68" fill="#FFB020" fillOpacity="0.06" stroke="#FFB020" strokeOpacity="0.35" strokeWidth="1.2" />
                    <circle
                      cx="154"
                      cy="108"
                      r={ringR}
                      fill="none"
                      stroke="#FFB020"
                      strokeOpacity={Math.max(0, 1 - ((lureP * 2.2) % 1))}
                      strokeWidth="2"
                    />
                  </>
                )}
                {/* Acoustic coin */}
                <circle cx={coinX} cy={coinY} r="7" fill="#F2C94C" stroke="#080D16" strokeWidth="1.5" />
                <circle cx={coinX} cy={coinY} r="2.5" fill="#35E0C2" />
                {/* Guard lured away from vault */}
                <circle cx={guardX} cy={guardY} r="11" fill="#1E2A42" stroke={lureP > 0 ? '#FFB020' : '#FF4D5E'} strokeWidth="2" />
                {lureP > 0.1 && (
                  <text x={guardX} y={guardY - 16} textAnchor="middle" fill="#FFB020" fontSize="12" fontWeight="bold">?</text>
                )}
                {/* Operative */}
                <circle cx="62" cy="108" r="10" fill="#1E2D45" stroke="#35E0C2" strokeWidth="2" />
              </g>
            );
          })()}

          {/* EMP CELL LAB */}
          {id === 'emp_cell' && (() => {
            const pulseR = progress > 0 ? Math.min(130, progress * 220) : 0;
            const disabled = progress >= 0.35;
            return (
              <g>
                {/* Security Laser grid */}
                <rect x="200" y="18" width="12" height="10" rx="2" fill="#3B5278" />
                <rect x="200" y="128" width="12" height="10" rx="2" fill="#3B5278" />
                <line
                  x1="206"
                  y1="28"
                  x2="206"
                  y2="128"
                  stroke={disabled ? '#4DA6FF' : '#FF4D5E'}
                  strokeWidth={disabled ? 1.5 : 3.2}
                  strokeDasharray={disabled ? '4 6' : undefined}
                  strokeOpacity={disabled ? 0.35 : 0.9}
                />
                {/* Security Camera */}
                <circle cx="278" cy="44" r="11" fill="#1B2840" stroke={disabled ? '#4DA6FF' : '#FF4D5E'} strokeWidth="2" />
                {!disabled && (
                  <path d="M 278 44 L 222 86 L 266 108 Z" fill="#FF4D5E" fillOpacity="0.16" stroke="#FF4D5E" strokeOpacity="0.35" />
                )}
                {/* EMP radius */}
                <circle cx="116" cy="78" r="104" fill="#4DA6FF" fillOpacity="0.04" stroke="#4DA6FF" strokeOpacity="0.35" strokeDasharray="5 4" />
                {progress > 0 && (
                  <>
                    <circle
                      cx="116"
                      cy="78"
                      r={pulseR}
                      fill="none"
                      stroke="#94FFFF"
                      strokeOpacity={Math.max(0, 1 - progress)}
                      strokeWidth="3"
                    />
                    {progress >= 0.3 && progress < 0.75 && (
                      <path
                        d="M 116 78 L 160 66 L 178 82 L 206 76 M 116 78 L 195 52 L 230 62 L 278 44"
                        fill="none"
                        stroke="#94FFFF"
                        strokeWidth="1.8"
                      />
                    )}
                  </>
                )}
                {/* Operative */}
                <circle cx="116" cy="78" r="11" fill="#1E2D45" stroke="#35E0C2" strokeWidth="2" />
                <circle cx="116" cy="78" r="4" fill="#4DA6FF" />
              </g>
            );
          })()}

          {/* SCANNER LENS LAB */}
          {id === 'scanner_lens' && (() => {
            const waveR = progress > 0 ? Math.min(185, progress * 240) : 0;
            const revealed = progress > 0.35;
            return (
              <g>
                {/* Concealing walls */}
                <rect x="148" y="20" width="14" height="62" rx="2" fill="#1E2C45" stroke="#3B5278" strokeWidth="1.5" />
                <rect x="148" y="102" width="14" height="36" rx="2" fill="#1E2C45" stroke="#3B5278" strokeWidth="1.5" />
                {/* Patrol route & hidden guards */}
                <path
                  d="M 218 42 L 308 42 L 308 118 L 218 118 Z"
                  fill="none"
                  stroke="#35E0C2"
                  strokeOpacity={revealed ? 0.8 : 0.12}
                  strokeWidth="2"
                  strokeDasharray="6 4"
                />
                <circle cx="218" cy="42" r="10" fill="#1E2B42" stroke={revealed ? '#35E0C2' : '#3B5278'} strokeOpacity={revealed ? 1 : 0.25} strokeWidth="2" />
                <circle cx="308" cy="118" r="10" fill="#1E2B42" stroke={revealed ? '#35E0C2' : '#3B5278'} strokeOpacity={revealed ? 1 : 0.25} strokeWidth="2" />
                {revealed && (
                  <>
                    <circle cx="218" cy="42" r="16" fill="none" stroke="#35E0C2" strokeOpacity="0.65" strokeWidth="1.5" />
                    <circle cx="308" cy="118" r="16" fill="none" stroke="#35E0C2" strokeOpacity="0.65" strokeWidth="1.5" />
                  </>
                )}
                {/* Radar sweep ring */}
                {progress > 0 && (
                  <circle
                    cx="78"
                    cy="78"
                    r={waveR}
                    fill="#35E0C2"
                    fillOpacity="0.06"
                    stroke="#35E0C2"
                    strokeOpacity={Math.max(0.15, 1 - progress * 0.7)}
                    strokeWidth="2.4"
                  />
                )}
                {/* Operative */}
                <circle cx="78" cy="78" r="11" fill="#1E2D45" stroke="#35E0C2" strokeWidth="2" />
              </g>
            );
          })()}
        </svg>

        {/* Live Telemetry Readout Bar */}
        <div className="px-3 py-2 bg-[#0B1220] border-t border-[#253654] flex flex-wrap items-center justify-between gap-2 text-xs">
          {id === 'silent_boots' && (
            <span className="font-num text-[#A9BCD9]">
              {dict.upgrades.simNoiseLabel}:{' '}
              <strong className="text-[#35E0C2]">{(5 * currentEffectVal).toFixed(1)}</strong>
              {nextEffectVal !== null && (
                <span className="text-[#F2C94C]"> ({(5 * nextEffectVal).toFixed(1)})</span>
              )}
            </span>
          )}
          {id === 'night_suit' && (
            <span className="font-num text-[#A9BCD9]">
              {dict.upgrades.simStealthCover}:{' '}
              <strong className="text-[#35E0C2]">{currentEffectVal.toFixed(2)}×</strong>
              {nextEffectVal !== null && (
                <span className="text-[#F2C94C]"> ({nextEffectVal.toFixed(2)}×)</span>
              )}
            </span>
          )}
          {id === 'nimble_hands' && (
            <span className="font-num text-[#A9BCD9]">
              {dict.upgrades.simArcLabel}:{' '}
              <strong className="text-[#35E0C2]">{Math.round(52 * currentEffectVal)}°</strong>
              {nextEffectVal !== null && (
                <span className="text-[#F2C94C]"> ({Math.round(52 * nextEffectVal)}°)</span>
              )}
            </span>
          )}
          {id === 'decoy_pocket' && (
            <span className="text-[#FFB020] font-semibold">
              {progress > 0.45 ? dict.upgrades.simGuardLured : dict.upgrades.interactiveSimHint}
            </span>
          )}
          {id === 'emp_cell' && (
            <span className="text-[#4DA6FF] font-semibold">
              {progress >= 0.35
                ? formatTemplate(dict.upgrades.simDevicesOffline, { sec: empSeconds })
                : dict.upgrades.interactiveSimHint}
            </span>
          )}
          {id === 'scanner_lens' && (
            <span className="text-[#35E0C2] font-semibold">
              {progress > 0.35
                ? formatTemplate(dict.upgrades.simRoutesRevealed, { sec: scanSeconds })
                : dict.upgrades.interactiveSimHint}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function UpgradesScreen({ save, dict, onPurchase, onBack }: UpgradesProps) {
  const [selectedId, setSelectedId] = useState<UpgradeId>('decoy_pocket');
  const [confirmingId, setConfirmingId] = useState<UpgradeId | null>(null);

  const selectedSpec = getUpgradeSpec(selectedId) ?? UPGRADES[0];
  const selectedTier = save.upgrades[selectedSpec.id] ?? 0;
  const selectedNextCost = getNextUpgradeCost(save, selectedSpec.id);
  const selectedCopy = dict.upgrades.items[selectedSpec.id];
  const selectedCanAfford = selectedNextCost !== null && save.cash >= selectedNextCost;
  const selectedShortage =
    selectedNextCost !== null ? Math.max(0, selectedNextCost - save.cash) : 0;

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
          <h1 className="text-xl sm:text-2xl font-bold">{dict.upgrades.title}</h1>
        </div>

        <div className="px-3.5 py-2 rounded-lg bg-[#151F32] border border-[#3B5278] flex items-center gap-2 font-num text-sm text-[#F2C94C]">
          <Coins className="w-4 h-4" />
          <span>{save.cash.toLocaleString()}</span>
        </div>
      </header>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Gear Selection Grid */}
        <div className="xl:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {UPGRADES.map((spec) => {
            const tier = save.upgrades[spec.id] ?? 0;
            const nextCost = getNextUpgradeCost(save, spec.id);
            const itemCopy = dict.upgrades.items[spec.id];
            const canAfford = nextCost !== null && save.cash >= nextCost;
            const shortage = nextCost !== null ? Math.max(0, nextCost - save.cash) : 0;
            const isConfirming = confirmingId === spec.id;
            const isSelected = selectedId === spec.id;

            return (
              <div
                key={spec.id}
                onClick={() => {
                  setSelectedId(spec.id);
                  if (confirmingId && confirmingId !== spec.id) {
                    setConfirmingId(null);
                  }
                }}
                className={`p-4 rounded-xl border cursor-pointer transition-colors flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'bg-[#18263E] border-[#35E0C2] shadow-[0_0_24px_rgba(53,224,194,0.12)]'
                    : 'bg-[#151F32] border-[#3B5278] hover:border-[#5D7CAD]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-14 h-14 shrink-0 rounded-xl bg-[#0B1220] border border-[#2B3E5E] flex items-center justify-center p-1.5">
                    <ToolArt kind={spec.id} className="w-11 h-11" />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base font-bold text-[#E8EEF7] truncate">{itemCopy.name}</h2>
                      <span className="font-num text-xs font-semibold text-[#35E0C2] shrink-0">
                        {dict.upgrades.levelTag} {tier}/{spec.maxLevel}
                      </span>
                    </div>

                    <p className="text-xs text-[#A9BCD9] leading-relaxed">{itemCopy.desc}</p>

                    {/* Tier Bars */}
                    <div className="flex items-center gap-1.5 pt-1" aria-hidden="true">
                      {Array.from({ length: spec.maxLevel }, (_, idx) => (
                        <span
                          key={idx}
                          className={`h-1.5 flex-1 rounded-full ${
                            tier > idx ? 'bg-[#35E0C2]' : 'bg-[#253654]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {nextCost === null ? (
                  <div className="min-h-11 rounded-lg bg-[#0B1220] border border-[#35E0C2]/40 text-[#35E0C2] font-bold text-xs flex items-center justify-center gap-1.5">
                    <Check className="w-4 h-4" />
                    <span>{dict.upgrades.maxed}</span>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(spec.id);
                        if (!canAfford) return;
                        if (!isConfirming) {
                          setConfirmingId(spec.id);
                        } else {
                          setConfirmingId(null);
                          onPurchase(spec.id);
                        }
                      }}
                      className={`w-full min-h-11 px-4 rounded-lg font-bold text-sm flex items-center justify-between transition-colors ${
                        canAfford
                          ? isConfirming
                            ? 'bg-[#F2C94C] text-[#0B1220]'
                            : 'bg-[#35E0C2] hover:bg-[#52ebd1] text-[#0B1220]'
                          : 'bg-[#0B1220] border border-[#3B5278] text-[#7D91B0] cursor-not-allowed'
                      }`}
                    >
                      <span>{isConfirming ? dict.upgrades.confirmBuy : dict.upgrades.buy}</span>
                      <span className="font-num">{nextCost.toLocaleString()}</span>
                    </button>
                    {!canAfford && (
                      <p className="text-[11px] text-[#FF4D5E] font-num">
                        {formatTemplate(dict.upgrades.shortage, { amount: shortage.toLocaleString() })}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Interactive Field Purpose & Equipment Lab Bench */}
        <aside className="xl:col-span-5 rounded-2xl bg-[#151F32] border border-[#3B5278] p-5 flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 shrink-0 rounded-2xl bg-[#0B1220] border border-[#35E0C2]/40 flex items-center justify-center p-2">
              <ToolArt kind={selectedSpec.id} className="w-16 h-16" />
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg sm:text-xl font-bold text-[#E8EEF7]">{selectedCopy.name}</h2>
                <span className="font-num text-xs font-bold text-[#F2C94C]">
                  {dict.upgrades.levelTag} {selectedTier}/{selectedSpec.maxLevel}
                </span>
              </div>
              {selectedNextCost !== null ? (
                <p className="text-xs font-semibold text-[#35E0C2]">
                  {formatTemplate(dict.upgrades.beforeAfter, {
                    current: selectedCopy.effects[selectedTier],
                    next: selectedCopy.effects[selectedTier + 1],
                  })}
                </p>
              ) : (
                <p className="text-xs font-semibold text-[#F2C94C]">{selectedCopy.effects[selectedTier]}</p>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-[#0B1220]/70 border border-[#253654] p-3.5 space-y-1.5">
            <h3 className="text-xs font-bold text-[#35E0C2]">{dict.upgrades.purposeTitle}</h3>
            <p className="text-sm text-[#D6E2F5] leading-relaxed">
              {dict.upgrades.purposes[selectedSpec.id]}
            </p>
          </div>

          <GearLabSimulator key={selectedSpec.id} id={selectedSpec.id} tier={selectedTier} dict={dict} />

          {selectedNextCost !== null && (
            <div className="pt-1">
              <button
                type="button"
                disabled={!selectedCanAfford}
                onClick={() => {
                  if (!selectedCanAfford) return;
                  if (confirmingId !== selectedSpec.id) {
                    setConfirmingId(selectedSpec.id);
                  } else {
                    setConfirmingId(null);
                    onPurchase(selectedSpec.id);
                  }
                }}
                className={`w-full min-h-12 px-4 rounded-xl font-bold text-sm flex items-center justify-between transition-colors ${
                  selectedCanAfford
                    ? confirmingId === selectedSpec.id
                      ? 'bg-[#F2C94C] text-[#0B1220]'
                      : 'bg-[#35E0C2] hover:bg-[#52ebd1] text-[#0B1220]'
                    : 'bg-[#0B1220] border border-[#3B5278] text-[#7D91B0] cursor-not-allowed'
                }`}
              >
                <span>
                  {confirmingId === selectedSpec.id ? dict.upgrades.confirmBuy : dict.upgrades.buy}
                </span>
                <span className="font-num">{selectedNextCost.toLocaleString()}</span>
              </button>
              {!selectedCanAfford && (
                <p className="mt-1.5 text-xs text-[#FF4D5E] font-num">
                  {formatTemplate(dict.upgrades.shortage, {
                    amount: selectedShortage.toLocaleString(),
                  })}
                </p>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
