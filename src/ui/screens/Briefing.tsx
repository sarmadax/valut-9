import { useEffect, useState } from 'react';
import { ArrowLeft, FastForward, Play, Shield } from 'lucide-react';
import { EventBus, type CoreEventMap } from '../../core/events';
import type { LevelData } from '../../core/level/types';
import { CameraSystem } from '../../core/systems/CameraSystem';
import { DoorSystem } from '../../core/systems/DoorSystem';
import { GuardSystem } from '../../core/systems/GuardSystem';
import { LaserSystem } from '../../core/systems/LaserSystem';
import { World, type ModifierSet } from '../../core/world/World';
import type { I18nDict } from '../../i18n';
import type { LanguageCode } from '../../save/schema';

interface BriefingProps {
  level: LevelData;
  seed: number;
  modifiers: ModifierSet;
  allowRecon: boolean;
  language: LanguageCode;
  dict: I18nDict;
  onStart: () => void;
  onBack: () => void;
}

interface ReconSnapshot {
  width: number;
  height: number;
  tiles: string[];
  guards: Array<{ id: string; x: number; y: number; facingRad: number }>;
  cameras: Array<{ id: string; x: number; y: number; angleRad: number }>;
  lasers: Array<{ id: string; active: boolean; cells: Array<{ x: number; y: number }> }>;
  vaultX: number;
  vaultY: number;
  exitX: number;
  exitY: number;
  startX: number;
  startY: number;
}

function captureRecon(w: World): ReconSnapshot {
  const tiles: string[] = [];
  for (let y = 0; y < w.grid.height; y++) {
    for (let x = 0; x < w.grid.width; x++) {
      tiles.push(w.grid.getTile(x, y));
    }
  }
  return {
    width: w.grid.width,
    height: w.grid.height,
    tiles,
    guards: w.guards.map((g) => ({ id: g.id, x: g.x, y: g.y, facingRad: g.facingRad })),
    cameras: w.cameras.map((c) => ({ id: c.id, x: c.x, y: c.y, angleRad: c.currentAngleRad })),
    lasers: w.lasers.map((l) => ({ id: l.id, active: l.active, cells: l.cells })),
    vaultX: w.vault.x,
    vaultY: w.vault.y,
    exitX: w.mission.exitX,
    exitY: w.mission.exitY,
    startX: w.player.x,
    startY: w.player.y,
  };
}

export function Briefing({
  level,
  seed,
  modifiers,
  allowRecon,
  language,
  dict,
  onStart,
  onBack,
}: BriefingProps) {
  const [speed, setSpeed] = useState<1 | 2 | 4>(1);
  const [recon, setRecon] = useState<ReconSnapshot>(() => {
    const w = new World(level, seed, modifiers);
    return captureRecon(w);
  });

  useEffect(() => {
    if (!allowRecon) return;
    const w = new World(level, seed, modifiers);
    w.player.x = -99;
    w.player.y = -99;
    const bus = new EventBus<CoreEventMap>();
    const guardSys = new GuardSystem();
    const camSys = new CameraSystem();
    const laserSys = new LaserSystem();
    const doorSys = new DoorSystem();
    const u1 = camSys.bind(bus);
    const u2 = laserSys.bind(bus);
    const u3 = doorSys.bind(bus);

    const id = window.setInterval(() => {
      const steps = speed * 3;
      const dt = 1 / 60;
      for (let i = 0; i < steps; i++) {
        w.simTime += dt;
        doorSys.update(w, dt, bus);
        guardSys.update(w, dt, bus);
        camSys.update(w, dt);
        laserSys.update(w, dt, bus);
      }
      setRecon(captureRecon(w));
    }, 50);

    return () => {
      window.clearInterval(id);
      u1();
      u2();
      u3();
    };
  }, [level, seed, modifiers, allowRecon, speed]);

  const title = language === 'ar' ? level.name : level.nameEn;

  return (
    <div className="min-h-screen w-full bg-[#0B1220] text-[#E8EEF7] p-4 sm:p-6 flex flex-col gap-4">
      <header className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-w-12 min-h-12 px-3 rounded-lg bg-[#151F32] border border-[#3B5278] hover:border-[#35E0C2] flex items-center gap-1.5 text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{dict.common.back}</span>
        </button>

        <div className="text-center">
          <span className="font-num text-xs text-[#35E0C2]">
            L{String(level.id).padStart(2, '0')}
          </span>
          <h1 className="text-xl sm:text-2xl font-bold">{title}</h1>
        </div>

        <button
          type="button"
          data-testid="briefing-start-btn"
          onClick={onStart}
          className="min-h-12 px-5 rounded-xl bg-[#35E0C2] text-[#0B1220] font-bold text-sm flex items-center gap-2 hover:opacity-90"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>{dict.common.start}</span>
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 flex-1">
        {/* Recon Tactical Blueprint Preview */}
        <section className="lg:col-span-2 rounded-xl bg-[#151F32] border border-[#3B5278] p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#35E0C2]">{dict.briefing.reconTitle}</h2>
            {allowRecon && (
              <div className="flex items-center gap-1.5">
                <FastForward className="w-4 h-4 text-[#9DB0CE]" />
                {([1, 2, 4] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSpeed(s)}
                    className={`min-h-10 px-3 rounded border font-num text-xs font-bold ${
                      speed === s
                        ? 'bg-[#35E0C2] text-[#0B1220] border-[#35E0C2]'
                        : 'bg-[#0B1220] text-[#E8EEF7] border-[#3B5278]'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            )}
          </div>

          {allowRecon ? (
            <svg
              style={{ direction: 'ltr' }}
              viewBox={`0 0 ${recon.width} ${recon.height}`}
              className="w-full max-h-[55vh] bg-[#0B1220] border border-[#3B5278] rounded-lg"
            >
              {recon.tiles.map((t, idx) => {
                const x = idx % recon.width;
                const y = Math.floor(idx / recon.width);
                if (t === 'wall' || t === 'camera_mount') {
                  return <rect key={idx} x={x} y={y} width={1} height={1} fill="#253654" />;
                }
                if (t === 'shadow') {
                  return <rect key={idx} x={x} y={y} width={1} height={1} fill="#070C16" />;
                }
                if (t === 'closet') {
                  return <rect key={idx} x={x + 0.15} y={y + 0.15} width={0.7} height={0.7} fill="#415B82" />;
                }
                return null;
              })}

              {/* Lasers */}
              {recon.lasers.map((l) =>
                l.active
                  ? l.cells.map((c, ci) => (
                      <rect
                        key={`${l.id}_${ci}`}
                        x={c.x + 0.35}
                        y={c.y + 0.35}
                        width={0.3}
                        height={0.3}
                        fill="#FF4D5E"
                      />
                    ))
                  : null,
              )}

              {/* Cameras */}
              {recon.cameras.map((c) => (
                <g key={c.id}>
                  <line
                    x1={c.x}
                    y1={c.y}
                    x2={c.x + Math.cos(c.angleRad) * 2.8}
                    y2={c.y + Math.sin(c.angleRad) * 2.8}
                    stroke="#35E0C2"
                    strokeWidth={0.14}
                    opacity={0.7}
                  />
                  <circle cx={c.x} cy={c.y} r={0.32} fill="#35E0C2" />
                </g>
              ))}

              {/* Guards patrol preview */}
              {recon.guards.map((g) => (
                <g key={g.id}>
                  <line
                    x1={g.x}
                    y1={g.y}
                    x2={g.x + Math.cos(g.facingRad) * 2.2}
                    y2={g.y + Math.sin(g.facingRad) * 2.2}
                    stroke="#FFB020"
                    strokeWidth={0.15}
                  />
                  <circle cx={g.x} cy={g.y} r={0.38} fill="#FFB020" />
                </g>
              ))}

              {/* Start / Vault / Exit */}
              <circle cx={recon.vaultX} cy={recon.vaultY} r={0.45} fill="#F2C94C" />
              <rect
                x={recon.exitX - 0.4}
                y={recon.exitY - 0.4}
                width={0.8}
                height={0.8}
                fill="none"
                stroke="#35E0C2"
                strokeWidth={0.16}
              />
            </svg>
          ) : (
            <div className="flex-1 min-h-48 rounded-lg bg-[#0B1220] border border-[#3B5278] flex items-center justify-center p-6 text-center text-sm text-[#FFB020]">
              {dict.briefing.reconDisabled}
            </div>
          )}

          <div className="flex flex-wrap gap-4 text-xs text-[#A9BCD9]">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FFB020]" /> {dict.briefing.legendGuard}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#35E0C2]" /> {dict.briefing.legendCamera}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-[#FF4D5E]" /> {dict.briefing.legendLaser}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F2C94C]" /> {dict.briefing.legendVault}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 border border-[#35E0C2]" /> {dict.briefing.legendExit}
            </span>
          </div>
        </section>

        {/* Broker Dossier Card */}
        <aside className="rounded-xl bg-[#151F32] border border-[#3B5278] p-4 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-[#35E0C2] font-bold text-sm">
              <Shield className="w-4 h-4" />
              <span>{dict.briefing.brokerTitle}</span>
            </div>
            <p className="text-sm text-[#E8EEF7] leading-relaxed">
              {level.environment} — {dict.menu.tagline}
            </p>
            <div className="p-3 rounded-lg bg-[#0B1220] border border-[#3B5278] space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#9DB0CE]">{dict.levels.vaultValue}</span>
                <span className="font-num font-bold text-[#F2C94C]">{level.vaultValue}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9DB0CE]">{dict.common.parTime}</span>
                <span className="font-num font-bold text-[#35E0C2]">
                  {level.parSeconds}{dict.common.secondsShort}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9DB0CE]">{dict.levels.difficulty}</span>
                <span className="font-num font-bold">{level.difficulty}/6</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onStart}
            className="w-full min-h-12 rounded-xl bg-[#35E0C2] text-[#0B1220] font-bold text-sm"
          >
            {dict.briefing.skipRecon}
          </button>
        </aside>
      </div>
    </div>
  );
}
