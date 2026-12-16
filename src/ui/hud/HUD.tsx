import { useState } from 'react';
import {
  AlertTriangle,
  Crosshair,
  FileText,
  Flame,
  Gem,
  KeyRound,
  Map as MapIcon,
  Pause,
  ShieldAlert,
  ShieldCheck,
  Timer,
  X,
} from 'lucide-react';
import type { ToolSlot } from '../../input/InputIntent';
import type { I18nDict } from '../../i18n';
import type { HudSnapshot } from '../../render/HudSnapshot';
import { Minimap } from '../components/Minimap';
import { ToolArt, type TacticalArtKind } from '../components/ToolArt';

interface HUDProps {
  hud: HudSnapshot;
  dict: I18nDict;
  mapExpanded: boolean;
  toolsDisabled?: boolean;
  onPause: () => void;
  onToggleMap: () => void;
  onToolUse?: (tool: ToolSlot) => void;
  onToolHover?: (tool: ToolSlot | null) => void;
  onCancelDecoyAim?: () => void;
}

function formatClock(sec: number): string {
  const whole = Math.max(0, Math.floor(sec));
  const m = String(Math.floor(whole / 60)).padStart(2, '0');
  const s = String(whole % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export function HUD({
  hud,
  dict,
  mapExpanded,
  toolsDisabled = false,
  onPause,
  onToggleMap,
  onToolUse,
  onToolHover,
  onCancelDecoyAim,
}: HUDProps) {
  const [hoveredTool, setHoveredTool] = useState<ToolSlot | null>(null);

  const needsRed = hud.minimap.doors.some((d) => d.color === 'red' && !d.open) && !hud.redKey;
  const needsBlue = hud.minimap.doors.some((d) => d.color === 'blue' && !d.open) && !hud.blueKey;
  const needsNote = hud.minimap.doors.some((d) => d.color === 'keypad' && !d.open) && !hud.noteRead;

  const guardsTotal = hud.guardsTotal ?? 0;
  const guardsNeutralized = hud.guardsNeutralized ?? 0;

  let objectiveText = dict.hud.objectiveVault;
  if (hud.akkarMode) {
    if (hud.demolitionArmed || (guardsTotal > 0 && guardsNeutralized >= guardsTotal)) {
      objectiveText = dict.hud.akkarObjectiveEscape;
    } else {
      objectiveText = dict.hud.akkarObjectiveSweep;
    }
  } else if (hud.vaultOpened) {
    if (hud.mandatoryAllLoot && hud.lootCollected < hud.lootTotal) {
      objectiveText = dict.hud.objectiveLoot;
    } else {
      objectiveText = dict.hud.objectiveEscape;
    }
  } else if (needsRed) {
    objectiveText = dict.hud.objectiveKeyRed;
  } else if (needsNote) {
    objectiveText = dict.hud.objectiveNote;
  } else if (needsBlue) {
    objectiveText = dict.hud.objectiveKeyBlue;
  }

  const alarmLabels = [
    dict.hud.alarmQuiet,
    dict.hud.alarmSuspicious,
    dict.hud.alarmAlert,
    dict.hud.alarmTriggered,
    dict.hud.alarmLockdown,
  ];
  const alarmColor =
    hud.alarmLevel >= 3
      ? 'text-[#FF4D5E] border-[#FF4D5E]'
      : hud.alarmLevel >= 1
        ? 'text-[#FFB020] border-[#FFB020]'
        : 'text-[#35E0C2] border-[#35E0C2]/50';

  const noticeMessages: Record<string, string> = {
    need_red_key: dict.hud.needRedKey,
    need_blue_key: dict.hud.needBlueKey,
    need_terminal_gate: dict.hud.needTerminalGate,
    terminal_locked: dict.hud.terminalLocked,
    guard_adapted: dict.hud.guardAdapted,
    akkar_eliminated: dict.hud.akkarEliminated,
    demolition_armed_notice: dict.hud.demolitionArmedNotice,
  };

  const handleSlotHover = (slot: ToolSlot | null) => {
    setHoveredTool(slot);
    onToolHover?.(slot);
  };

  const showDesktopTools =
    !toolsDisabled && !hud.activePuzzle && (hud.levelId >= 7 || Boolean(hud.akkarMode));

  const toolSlots: Array<{
    slot: ToolSlot;
    art: TacticalArtKind;
    label: string;
    desc: string;
    count: number;
    unlocked: boolean;
    accentBorder: string;
    active: boolean;
  }> = [
    {
      slot: 1,
      art: 'decoy',
      label: dict.hud.decoy,
      desc: dict.hud.decoyDesc,
      count: hud.tools.decoy,
      unlocked: hud.levelId >= 7,
      accentBorder: 'border-[#FFB020]',
      active: hud.decoyAimArmed,
    },
    {
      slot: 2,
      art: 'emp',
      label: dict.hud.emp,
      desc: dict.hud.empDesc,
      count: hud.tools.emp,
      unlocked: hud.levelId >= 8,
      accentBorder: 'border-[#4DA6FF]',
      active: false,
    },
    {
      slot: 3,
      art: 'scanner',
      label: dict.hud.scanner,
      desc: dict.hud.scannerDesc,
      count: hud.tools.scanner,
      unlocked: hud.levelId >= 9,
      accentBorder: 'border-[#35E0C2]',
      active: hud.scannerTimer > 0,
    },
    {
      slot: 4,
      art: 'neutralizer',
      label: dict.hud.neutralizer,
      desc: dict.hud.neutralizerDesc,
      count: hud.tools.neutralizer ?? 0,
      unlocked: Boolean(hud.akkarMode),
      accentBorder: 'border-[#F2C94C]',
      active: false,
    },
    {
      slot: 5,
      art: 'demolition',
      label: dict.hud.demolition,
      desc: dict.hud.demolitionDesc,
      count: hud.tools.demolition ?? 0,
      unlocked: Boolean(hud.akkarMode),
      accentBorder: 'border-[#FF4D5E]',
      active: Boolean(hud.demolitionArmed),
    },
  ];

  const hoveredSpec = toolSlots.find((t) => t.slot === hoveredTool);

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-20 pointer-events-none safe-area-hud px-3 pt-2.5 flex flex-col gap-2">
        {/* Top Bar */}
        <div className="flex items-start justify-between gap-2">
          {/* Left/Start Cluster: Pause + Objective + Inventory chips */}
          <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={onPause}
              aria-label={dict.pause.title}
              className="min-w-12 min-h-12 px-3 rounded-lg bg-[#151F32] border border-[#3B5278] text-[#E8EEF7] hover:border-[#35E0C2] flex items-center justify-center"
            >
              <Pause className="w-5 h-5" />
            </button>

            <div className="px-3 py-2 rounded-lg bg-[#151F32] border border-[#3B5278] flex items-center gap-2.5 text-sm">
              <span className="font-semibold text-[#35E0C2]">{objectiveText}</span>
              {hud.akkarMode && guardsTotal > 0 && (
                <span className="font-num text-xs text-[#F2C94C] flex items-center gap-1 border-s border-[#3B5278] ps-2 tabular-nums">
                  <Crosshair className="w-3.5 h-3.5" />
                  {guardsNeutralized}/{guardsTotal}
                </span>
              )}
              {hud.lootTotal > 0 && (
                <span className="font-num text-xs text-[#F2C94C] flex items-center gap-1 border-s border-[#3B5278] ps-2">
                  <Gem className="w-3.5 h-3.5" />
                  {hud.lootCollected}/{hud.lootTotal}
                </span>
              )}
              {hud.redKey && (
                <span className="text-xs text-[#FF4D5E] flex items-center gap-0.5">
                  <KeyRound className="w-3.5 h-3.5" />A
                </span>
              )}
              {hud.blueKey && (
                <span className="text-xs text-[#4DA6FF] flex items-center gap-0.5">
                  <KeyRound className="w-3.5 h-3.5" />B
                </span>
              )}
              {hud.noteRead && (
                <span className="font-num text-xs text-[#E8EEF7] flex items-center gap-1 border-s border-[#3B5278] ps-2">
                  <FileText className="w-3.5 h-3.5 text-[#35E0C2]" />
                  {hud.keypadCode}
                </span>
              )}
            </div>
          </div>

          {/* Right/End Cluster: Alarm + Timer + Minimap toggle */}
          <div className="flex items-start gap-2 pointer-events-auto">
            {hud.demolitionArmed && (
              <div className="px-3 py-2 rounded-lg bg-[#2B1018] border border-[#FF4D5E] font-num text-sm font-bold text-[#FF4D5E] flex items-center gap-1.5 tabular-nums">
                <Flame className="w-4 h-4 shrink-0" />
                <span>
                  {dict.hud.akkarCountdown} {Math.ceil(hud.demolitionCountdown ?? 0)}
                  {dict.common.secondsShort}
                </span>
              </div>
            )}

            <div className={`px-3 py-2 rounded-lg bg-[#151F32] border ${alarmColor} flex items-center gap-2`}>
              {hud.alarmLevel >= 3 ? (
                <ShieldAlert className="w-4 h-4 shrink-0" />
              ) : hud.alarmLevel >= 1 ? (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              ) : (
                <ShieldCheck className="w-4 h-4 shrink-0" />
              )}
              <div className="flex gap-1" aria-hidden="true">
                {[1, 2, 3, 4].map((seg) => (
                  <span
                    key={seg}
                    className={`w-2 h-3.5 rounded-xs ${
                      hud.alarmLevel >= seg
                        ? seg >= 3
                          ? 'bg-[#FF4D5E]'
                          : 'bg-[#FFB020]'
                        : 'bg-[#253654]'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs font-bold">{alarmLabels[hud.alarmLevel]}</span>
              {hud.alarmLevel === 4 && (
                <span className="font-num text-sm font-bold text-[#FF4D5E]">
                  {Math.ceil(hud.lockdownRemaining)}
                  {dict.common.secondsShort}
                </span>
              )}
            </div>

            <div className="px-3 py-2 rounded-lg bg-[#151F32] border border-[#3B5278] font-num text-sm text-[#E8EEF7] flex items-center gap-1.5">
              <Timer className="w-4 h-4 text-[#35E0C2]" />
              <span>{formatClock(hud.elapsedSeconds)}</span>
            </div>

            {hud.adaptedGuardCount > 0 && (
              <div
                title={dict.hud.adaptedGuardsTag}
                className="hidden sm:flex px-2.5 py-2 rounded-lg bg-[#151F32] border border-[#FFB020]/60 font-num text-xs font-semibold text-[#FFB020] items-center gap-1.5"
              >
                <span className="whitespace-nowrap">{dict.hud.adaptedGuardsTag}:</span>
                <span className="tabular-nums">{hud.adaptedGuardCount}</span>
              </div>
            )}

            <div className="flex flex-col items-end gap-1.5">
              <button
                type="button"
                onClick={onToggleMap}
                aria-label="Minimap"
                className="min-w-12 min-h-12 px-2.5 rounded-lg bg-[#151F32] border border-[#3B5278] text-[#E8EEF7] hover:border-[#35E0C2] flex items-center justify-center"
              >
                <MapIcon className="w-5 h-5" />
              </button>
              <Minimap
                map={hud.minimap}
                playerX={hud.playerX}
                playerY={hud.playerY}
                showGuards={hud.scannerTimer > 0}
                className={mapExpanded ? 'w-56 sm:w-72 h-auto' : 'w-28 sm:w-36 h-auto'}
              />
            </div>
          </div>
        </div>

        {/* Transient non-blocking banner notices */}
        {hud.decoyAimArmed && (
          <div className="self-center pointer-events-auto px-3 py-1.5 rounded-lg bg-[#151F32]/95 border border-[#FFB020] text-[#FFB020] text-xs font-semibold flex items-center gap-2.5 shadow-lg">
            <span>{dict.hud.decoyAimHint}</span>
            {onCancelDecoyAim && (
              <button
                type="button"
                onClick={onCancelDecoyAim}
                className="px-2 py-0.5 rounded bg-[#FFB020]/15 hover:bg-[#FFB020]/30 text-[#FFE094] flex items-center gap-1 text-[11px] font-bold"
              >
                <X className="w-3.5 h-3.5" />
                <span>{dict.hud.decoyAimCancel}</span>
              </button>
            )}
          </div>
        )}
        {hud.noticeKey && noticeMessages[hud.noticeKey] && (
          <div className="self-center px-3 py-1.5 rounded bg-[#151F32] border border-[#FF4D5E] text-[#E8EEF7] text-xs font-semibold">
            {noticeMessages[hud.noticeKey]}
          </div>
        )}
      </div>

      {/* Desktop Interactive Tactical Tool Belt */}
      {showDesktopTools && (
        <div
          aria-label={dict.hud.toolsBarLabel}
          className="hidden md:flex fixed inset-x-0 bottom-3 z-20 pointer-events-none flex-col items-center gap-2"
        >
          {hoveredSpec && (
            <div className="px-3.5 py-2 rounded-lg bg-[#0B1220]/95 border border-[#3B5278] text-xs text-[#E8EEF7] max-w-sm text-center shadow-xl">
              <div className="font-bold text-[#35E0C2] mb-0.5">{hoveredSpec.label}</div>
              <p className="text-[#A9BCD9] leading-snug">{hoveredSpec.desc}</p>
            </div>
          )}

          <div className="pointer-events-auto flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[#0B1220]/90 border border-[#3B5278] shadow-2xl">
            {toolSlots
              .filter((t) => t.unlocked)
              .map((tool) => {
                const disabled = tool.count <= 0 || hud.hiding;
                const isEquipped = hud.equippedToolSlot === tool.slot;
                return (
                  <button
                    key={tool.slot}
                    type="button"
                    disabled={disabled}
                    onClick={() => onToolUse?.(tool.slot)}
                    onMouseEnter={() => handleSlotHover(tool.slot)}
                    onMouseLeave={() => handleSlotHover(null)}
                    onFocus={() => handleSlotHover(tool.slot)}
                    onBlur={() => handleSlotHover(null)}
                    className={`relative min-w-28 px-3 py-2 rounded-lg border transition-all flex items-center gap-2.5 text-start ${
                      tool.active
                        ? `bg-[#1B2B45] ${tool.accentBorder} shadow-[0_0_14px_rgba(53,224,194,0.22)]`
                        : disabled
                          ? 'bg-[#101827] border-[#253654] opacity-45 cursor-not-allowed'
                          : isEquipped
                            ? 'bg-[#18253D] border-[#35E0C2] ring-1 ring-[#35E0C2]'
                            : 'bg-[#151F32] border-[#3B5278] hover:border-[#35E0C2]'
                    }`}
                  >
                    <span
                      className={`font-num text-[11px] font-bold px-1.5 py-0.5 rounded border ${
                        isEquipped
                          ? 'bg-[#35E0C2] border-[#35E0C2] text-[#0B1220]'
                          : 'bg-[#0B1220] border-[#3B5278] text-[#A9BCD9]'
                      }`}
                    >
                      {tool.slot}
                    </span>
                    <ToolArt kind={tool.art} className="w-8 h-8 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#E8EEF7] truncate">{tool.label}</div>
                      <div className="font-num text-[11px] text-[#35E0C2] flex items-center gap-1.5">
                        <span>
                          {tool.slot === 3 && hud.scannerTimer > 0
                            ? `${Math.ceil(hud.scannerTimer)}${dict.common.secondsShort}`
                            : tool.slot === 5 && hud.demolitionArmed
                              ? `${Math.ceil(hud.demolitionCountdown ?? 0)}${dict.common.secondsShort}`
                              : `×${tool.count}`}
                        </span>
                        {isEquipped && !disabled && (
                          <span className="text-[10px] text-[#9DB0CE]">[Q]</span>
                        )}
                      </div>
                    </div>

                    {tool.slot === 3 && hud.scannerTimer > 0 && (
                      <span
                        className="absolute bottom-0 inset-x-1 h-0.5 rounded-full bg-[#35E0C2]"
                        style={{
                          width: `${Math.min(100, Math.round((hud.scannerTimer / 9) * 100))}%`,
                        }}
                      />
                    )}
                  </button>
                );
              })}
          </div>
          <span className="text-[11px] font-num text-[#9DB0CE] bg-[#0B1220]/80 px-2.5 py-0.5 rounded border border-[#253654]">
            {dict.hud.slotUseHint}
          </span>
        </div>
      )}
    </>
  );
}
