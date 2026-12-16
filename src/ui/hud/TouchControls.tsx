import { useRef, useState } from 'react';
import { EyeOff, Hand } from 'lucide-react';
import type { TouchInputAdapter } from '../../input/touch';
import type { I18nDict } from '../../i18n';
import type { HudSnapshot } from '../../render/HudSnapshot';
import { ToolArt } from '../components/ToolArt';

interface TouchControlsProps {
  touch: TouchInputAdapter;
  hud: HudSnapshot;
  dict: I18nDict;
  scale: number;
  swapHands: boolean;
  toolsDisabled: boolean;
  onDecoy: () => void;
}

export function TouchControls({
  touch,
  hud,
  dict,
  scale,
  swapHands,
  toolsDisabled,
  onDecoy,
}: TouchControlsProps) {
  const stickRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const maxRadius = 42 * scale;

  const updateStickFromClient = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(maxRadius, dist);
    const angle = Math.atan2(dy, dx);
    const ox = dist > 0 ? Math.cos(angle) * clampedDist : 0;
    const oy = dist > 0 ? Math.sin(angle) * clampedDist : 0;
    setKnobOffset({ x: ox, y: oy });
    touch.setStickVector(ox / maxRadius, oy / maxRadius);
  };

  const resetStick = () => {
    activePointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    touch.setStickVector(0, 0);
  };

  const stickBlock = (
    <div
      ref={stickRef}
      dir="ltr"
      data-testid="touch-joystick"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        activePointerId.current = e.pointerId;
        updateStickFromClient(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activePointerId.current === e.pointerId) {
          updateStickFromClient(e.clientX, e.clientY);
        }
      }}
      onPointerUp={(e) => {
        if (activePointerId.current === e.pointerId) resetStick();
      }}
      onPointerCancel={(e) => {
        if (activePointerId.current === e.pointerId) resetStick();
      }}
      style={{
        width: Math.round(108 * scale),
        height: Math.round(108 * scale),
        touchAction: 'none',
      }}
      className="relative rounded-full border-2 border-[#35E0C2]/55 bg-[#0B1220]/70 flex items-center justify-center select-none pointer-events-auto"
    >
      <div
        style={{
          width: Math.round(44 * scale),
          height: Math.round(44 * scale),
          transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
        }}
        className="rounded-full bg-[#35E0C2]/80 border border-[#E8EEF7]"
      />
    </div>
  );

  const btnMinSize = Math.max(48, Math.round(52 * scale));

  const interactLabel = hud.hiding
    ? dict.hud.closetExit
    : hud.nearestInteractable?.kind === 'closet'
      ? dict.hud.closetEnter
      : hud.nearestInteractable?.kind === 'door' || hud.nearestInteractable?.kind === 'keypad'
        ? dict.hud.openDoor
        : hud.nearestInteractable?.kind === 'terminal'
          ? dict.hud.hackTerminal
          : hud.nearestInteractable?.kind === 'vault'
            ? dict.hud.crackVault
            : dict.hud.interact;

  const actionsBlock = (
    <div className="flex flex-col items-end gap-2 pointer-events-auto select-none" style={{ touchAction: 'none' }}>
      {!toolsDisabled && (
        <div className="flex items-center gap-2 md:hidden">
          {hud.levelId >= 7 && (
            <button
              type="button"
              onClick={onDecoy}
              disabled={hud.tools.decoy <= 0 || hud.hiding}
              style={{ minWidth: btnMinSize, minHeight: btnMinSize }}
              className={`px-2.5 py-1 rounded-lg border flex flex-col items-center justify-center text-xs font-medium transition-colors ${
                hud.decoyAimArmed
                  ? 'bg-[#FFB020] text-[#0B1220] border-[#FFB020]'
                  : 'bg-[#151F32]/90 text-[#E8EEF7] border-[#3B5278] disabled:opacity-35'
              }`}
            >
              <ToolArt kind="decoy" className="w-6 h-6" />
              <span className="font-num text-[11px] font-bold">
                {dict.hud.decoy} {hud.tools.decoy}
              </span>
            </button>
          )}
          {hud.levelId >= 8 && (
            <button
              type="button"
              onClick={() => touch.triggerTool(2)}
              disabled={hud.tools.emp <= 0 || hud.hiding}
              style={{ minWidth: btnMinSize, minHeight: btnMinSize }}
              className="px-2.5 py-1 rounded-lg border border-[#3B5278] bg-[#151F32]/90 text-[#E8EEF7] disabled:opacity-35 flex flex-col items-center justify-center text-xs"
            >
              <ToolArt kind="emp" className="w-6 h-6" />
              <span className="font-num text-[11px] font-bold">
                {dict.hud.emp} {hud.tools.emp}
              </span>
            </button>
          )}
          {hud.levelId >= 9 && (
            <button
              type="button"
              onClick={() => touch.triggerTool(3)}
              disabled={hud.tools.scanner <= 0 || hud.hiding}
              style={{ minWidth: btnMinSize, minHeight: btnMinSize }}
              className={`px-2.5 py-1 rounded-lg border flex flex-col items-center justify-center text-xs transition-colors ${
                hud.scannerTimer > 0
                  ? 'border-[#35E0C2] bg-[#18313D]/95 text-[#35E0C2]'
                  : 'border-[#3B5278] bg-[#151F32]/90 text-[#E8EEF7] disabled:opacity-35'
              }`}
            >
              <ToolArt kind="scanner" className="w-6 h-6" />
              <span className="font-num text-[11px] font-bold">
                {hud.scannerTimer > 0
                  ? `${Math.ceil(hud.scannerTimer)}${dict.common.secondsShort}`
                  : `${dict.hud.scanner} ${hud.tools.scanner}`}
              </span>
            </button>
          )}
          {hud.akkarMode && (
            <button
              type="button"
              onClick={() => touch.triggerTool(4)}
              disabled={(hud.tools.neutralizer ?? 0) <= 0 || hud.hiding}
              style={{ minWidth: btnMinSize, minHeight: btnMinSize }}
              className="px-2.5 py-1 rounded-lg border border-[#F2C94C]/70 bg-[#151F32]/90 text-[#F2C94C] disabled:opacity-35 flex flex-col items-center justify-center text-xs"
            >
              <ToolArt kind="neutralizer" className="w-6 h-6" />
              <span className="font-num text-[11px] font-bold">
                {dict.hud.neutralizer} {hud.tools.neutralizer ?? 0}
              </span>
            </button>
          )}
          {hud.akkarMode && (
            <button
              type="button"
              onClick={() => touch.triggerTool(5)}
              disabled={(hud.tools.demolition ?? 0) <= 0 || hud.hiding || Boolean(hud.demolitionArmed)}
              style={{ minWidth: btnMinSize, minHeight: btnMinSize }}
              className={`px-2.5 py-1 rounded-lg border flex flex-col items-center justify-center text-xs ${
                hud.demolitionArmed
                  ? 'border-[#FF4D5E] bg-[#2B1018]/95 text-[#FF4D5E]'
                  : 'border-[#FF4D5E]/70 bg-[#151F32]/90 text-[#E8EEF7] disabled:opacity-35'
              }`}
            >
              <ToolArt kind="demolition" className="w-6 h-6" />
              <span className="font-num text-[11px] font-bold">
                {hud.demolitionArmed
                  ? `${Math.ceil(hud.demolitionCountdown ?? 0)}${dict.common.secondsShort}`
                  : dict.hud.demolition}
              </span>
            </button>
          )}
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => touch.toggleSneak()}
          style={{ minWidth: btnMinSize, minHeight: btnMinSize }}
          aria-label={dict.hud.sneak}
          className={`px-3 rounded-lg border flex items-center justify-center gap-1.5 text-xs font-semibold ${
            hud.gait === 'sneak'
              ? 'bg-[#35E0C2]/25 border-[#35E0C2] text-[#35E0C2]'
              : 'bg-[#151F32]/90 border-[#3B5278] text-[#E8EEF7]'
          }`}
        >
          <EyeOff className="w-4 h-4" />
          <span>{dict.hud.sneak}</span>
        </button>

        <button
          type="button"
          data-testid="interact-btn"
          onClick={() => touch.triggerInteract()}
          disabled={!hud.nearestInteractable}
          style={{ minWidth: Math.round(72 * scale), minHeight: Math.round(58 * scale) }}
          className={`px-3.5 rounded-xl border-2 flex items-center justify-center gap-1.5 text-sm font-bold transition-colors ${
            hud.nearestInteractable
              ? 'bg-[#35E0C2] text-[#0B1220] border-[#E8EEF7]'
              : 'bg-[#151F32]/80 text-[#8EA2C2] border-[#3B5278]/50 opacity-50'
          }`}
        >
          <Hand className="w-5 h-5" />
          <span>{interactLabel}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div
      dir="ltr"
      className="fixed inset-x-0 bottom-0 z-20 pointer-events-none safe-area-hud px-4 pb-4 flex items-end justify-between"
    >
      {swapHands ? actionsBlock : stickBlock}
      {swapHands ? stickBlock : actionsBlock}
    </div>
  );
}
