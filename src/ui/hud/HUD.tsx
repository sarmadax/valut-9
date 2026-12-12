import {
  AlertTriangle,
  FileText,
  Gem,
  KeyRound,
  Map as MapIcon,
  Pause,
  ShieldAlert,
  ShieldCheck,
  Timer,
} from 'lucide-react';
import type { I18nDict } from '../../i18n';
import type { HudSnapshot } from '../../render/HudSnapshot';
import { Minimap } from '../components/Minimap';

interface HUDProps {
  hud: HudSnapshot;
  dict: I18nDict;
  mapExpanded: boolean;
  onPause: () => void;
  onToggleMap: () => void;
}

function formatClock(sec: number): string {
  const whole = Math.max(0, Math.floor(sec));
  const m = String(Math.floor(whole / 60)).padStart(2, '0');
  const s = String(whole % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export function HUD({ hud, dict, mapExpanded, onPause, onToggleMap }: HUDProps) {
  const needsRed = hud.minimap.doors.some((d) => d.color === 'red' && !d.open) && !hud.redKey;
  const needsBlue = hud.minimap.doors.some((d) => d.color === 'blue' && !d.open) && !hud.blueKey;
  const needsNote = hud.minimap.doors.some((d) => d.color === 'keypad' && !d.open) && !hud.noteRead;

  let objectiveText = dict.hud.objectiveVault;
  if (hud.vaultOpened) {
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
  };

  return (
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
            <span className="text-xs font-bold">
              {alarmLabels[hud.alarmLevel]}
            </span>
            {hud.alarmLevel === 4 && (
              <span className="font-num text-sm font-bold text-[#FF4D5E]">
                {Math.ceil(hud.lockdownRemaining)}{dict.common.secondsShort}
              </span>
            )}
          </div>

          <div className="px-3 py-2 rounded-lg bg-[#151F32] border border-[#3B5278] font-num text-sm text-[#E8EEF7] flex items-center gap-1.5">
            <Timer className="w-4 h-4 text-[#35E0C2]" />
            <span>{formatClock(hud.elapsedSeconds)}</span>
          </div>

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
        <div className="self-center px-3 py-1.5 rounded bg-[#151F32] border border-[#FFB020] text-[#FFB020] text-xs font-semibold">
          {dict.hud.decoyAimHint}
        </div>
      )}
      {hud.noticeKey && noticeMessages[hud.noticeKey] && (
        <div className="self-center px-3 py-1.5 rounded bg-[#151F32] border border-[#FF4D5E] text-[#E8EEF7] text-xs font-semibold">
          {noticeMessages[hud.noticeKey]}
        </div>
      )}
    </div>
  );
}
