import { LogOut, RotateCcw, ShieldAlert } from 'lucide-react';
import type { I18nDict } from '../../i18n';
import type { HudSnapshot } from '../../render/HudSnapshot';
import { Minimap } from '../components/Minimap';

interface MissionFailedProps {
  hud: HudSnapshot;
  dict: I18nDict;
  onRetryInstant: () => void;
  onRetryCheckpoint: () => void;
  onQuitToLevels: () => void;
}

export function MissionFailedScreen({
  hud,
  dict,
  onRetryInstant,
  onRetryCheckpoint,
  onQuitToLevels,
}: MissionFailedProps) {
  const isLockdown = hud.outcome === 'lockdown';
  const isDetonated = hud.outcomeReason === 'facility_detonated';
  const isGhostBreach = hud.outcomeReason === 'ghost_protocol';

  const failReason = isDetonated
    ? dict.failed.reasonDetonated
    : isLockdown
      ? dict.failed.reasonLockdown
      : isGhostBreach
        ? dict.failed.reasonGhost
        : dict.failed.reasonCaught;
  const failHint = isDetonated
    ? dict.failed.hintDetonated
    : isLockdown
      ? dict.failed.hintLockdown
      : isGhostBreach
        ? dict.failed.hintGhost
        : dict.failed.hintCaught;

  return (
    <div className="fixed inset-0 z-40 bg-[#0B1220]/90 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-xl bg-[#151F32] border border-[#FF4D5E] p-6 text-[#E8EEF7] flex flex-col gap-4">
        <div className="flex items-center gap-2.5 text-[#FF4D5E]">
          <ShieldAlert className="w-6 h-6 shrink-0" />
          <h2 className="text-xl font-bold">{dict.failed.title}</h2>
        </div>

        <p className="text-sm text-[#E8EEF7]">
          {failReason}
        </p>

        <div className="space-y-1.5">
          <span className="text-xs text-[#9DB0CE]">{dict.failed.snapshotTitle}</span>
          <Minimap
            map={hud.minimap}
            playerX={hud.failAtX}
            playerY={hud.failAtY}
            showGuards
            failMarker={{ x: hud.failAtX, y: hud.failAtY }}
            className="w-full max-h-44"
          />
        </div>

        <p className="text-xs text-[#FFB020] bg-[#0B1220] border border-[#3B5278] rounded-lg p-3">
          {failHint}
        </p>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            data-testid="fail-retry-btn"
            onClick={onRetryInstant}
            className="min-h-12 rounded-lg bg-[#35E0C2] text-[#0B1220] font-bold flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{dict.failed.retryFull}</span>
          </button>

          {hud.hasCheckpoint && (
            <button
              type="button"
              onClick={onRetryCheckpoint}
              className="min-h-12 rounded-lg bg-[#0B1220] border border-[#35E0C2] text-[#35E0C2] font-semibold"
            >
              {dict.failed.retryCheckpoint}
            </button>
          )}

          <button
            type="button"
            onClick={onQuitToLevels}
            className="min-h-12 rounded-lg bg-[#0B1220] border border-[#3B5278] text-[#E8EEF7] font-semibold flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            <span>{dict.common.back}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
