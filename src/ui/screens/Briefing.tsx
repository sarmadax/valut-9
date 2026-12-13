import { useEffect, useState } from 'react';
import { ArrowLeft, FastForward, Play, Shield } from 'lucide-react';
import { resolveEnvironmentTheme } from '../../assets/manifest';
import { EventBus, type CoreEventMap } from '../../core/events';
import type { LevelData } from '../../core/level/types';
import { castVisionRay } from '../../core/math/los';
import { CameraSystem } from '../../core/systems/CameraSystem';
import { DoorSystem } from '../../core/systems/DoorSystem';
import { GuardSystem } from '../../core/systems/GuardSystem';
import { LaserSystem } from '../../core/systems/LaserSystem';
import { World, type ModifierSet } from '../../core/world/World';
import type { I18nDict } from '../../i18n';
import type { DifficultyMode, LanguageCode } from '../../save/schema';

interface BriefingProps {
  level: LevelData;
  seed: number;
  modifiers: ModifierSet;
  allowRecon: boolean;
  language: LanguageCode;
  difficulty?: DifficultyMode;
  onChangeDifficulty?: (mode: DifficultyMode) => void;
  dict: I18nDict;
  onStart: () => void;
  onBack: () => void;
}

interface ReconConeEntity {
  id: string;
  x: number;
  y: number;
  isChief?: boolean;
  conePoints: string;
}

interface ReconSnapshot {
  width: number;
  height: number;
  tiles: string[];
  doors: Array<{ id: string; tileX: number; tileY: number; color: string; open: boolean }>;
  terminals: Array<{ id: string; tileX: number; tileY: number }>;
  guards: ReconConeEntity[];
  cameras: ReconConeEntity[];
  lasers: Array<{
    id: string;
    active: boolean;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  }>;
  vaultX: number;
  vaultY: number;
  exitX: number;
  exitY: number;
  startX: number;
  startY: number;
}

function buildConePolygonPoints(
  w: World,
  ox: number,
  oy: number,
  facingRad: number,
  fovRad: number,
  range: number,
  isCameraMount: boolean,
): string {
  const rays = 18;
  const half = fovRad * 0.5;
  const tileOx = Math.floor(ox);
  const tileOy = Math.floor(oy);
  const isOpaque = (tx: number, ty: number) => {
    if (isCameraMount && tx === tileOx && ty === tileOy && w.grid.getTile(tx, ty) === 'camera_mount') {
      return false;
    }
    return w.grid.isOpaque(tx, ty);
  };

  const pts: string[] = [`${ox.toFixed(2)},${oy.toFixed(2)}`];
  for (let i = 0; i <= rays; i++) {
    const a = facingRad - half + (fovRad * i) / rays;
    const hit = castVisionRay(ox, oy, a, range, isOpaque);
    pts.push(`${hit.hitX.toFixed(2)},${hit.hitY.toFixed(2)}`);
  }
  return pts.join(' ');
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
    doors: w.doors.map((d) => ({
      id: d.id,
      tileX: d.tileX,
      tileY: d.tileY,
      color: d.color,
      open: d.open,
    })),
    terminals: w.terminals.map((t) => ({
      id: t.id,
      tileX: t.tileX,
      tileY: t.tileY,
    })),
    guards: w.guards.map((g) => ({
      id: g.id,
      x: g.x,
      y: g.y,
      isChief: g.isChief,
      conePoints: buildConePolygonPoints(w, g.x, g.y, g.facingRad, g.visionFovRad, g.visionRange, false),
    })),
    cameras: w.cameras.map((c) => ({
      id: c.id,
      x: c.x,
      y: c.y,
      conePoints: buildConePolygonPoints(w, c.x, c.y, c.currentAngleRad, c.fovRad, c.range, true),
    })),
    lasers: w.lasers
      .filter((l) => l.cells.length > 0)
      .map((l) => {
        const first = l.cells[0];
        const last = l.cells[l.cells.length - 1];
        return {
          id: l.id,
          active: l.active,
          x1: first.x + 0.5,
          y1: first.y + 0.5,
          x2: last.x + 0.5,
          y2: last.y + 0.5,
        };
      }),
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
  difficulty = 'normal',
  onChangeDifficulty,
  dict,
  onStart,
  onBack,
}: BriefingProps) {
  const [speed, setSpeed] = useState<1 | 2 | 4>(1);
  const [recon, setRecon] = useState<ReconSnapshot>(() => {
    const w = new World(level, seed, modifiers);
    const snap = captureRecon(w);
    return snap;
  });

  useEffect(() => {
    if (!allowRecon) return;
    const w = new World(level, seed, modifiers);
    const startX = w.player.x;
    const startY = w.player.y;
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
      const next = captureRecon(w);
      next.startX = startX;
      next.startY = startY;
      setRecon(next);
    }, 50);

    return () => {
      window.clearInterval(id);
      u1();
      u2();
      u3();
    };
  }, [level, seed, modifiers, allowRecon, speed]);

  const title = language === 'ar' ? level.name : level.nameEn;
  const theme = resolveEnvironmentTheme(level.environment);

  const activeRules: string[] = [];
  if (modifiers.mirrorMap) activeRules.push(dict.dailyMod.mirror);
  if (modifiers.disableTools) activeRules.push(dict.dailyMod.no_tools);
  if (!allowRecon) activeRules.push(dict.dailyMod.no_recon);
  if (modifiers.mandatoryAllLoot) activeRules.push(dict.dailyMod.mandatory_loot);
  if (modifiers.ghostOnly) activeRules.push(dict.dailyMod.ghost_protocol);
  if (modifiers.fastGuards) activeRules.push(dict.dailyMod.high_alert);
  if (modifiers.noRunning) activeRules.push(dict.dailyMod.no_running);
  if (modifiers.doubleTools && !modifiers.disableTools) activeRules.push(dict.dailyMod.double_tools);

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
              style={{ direction: 'ltr', backgroundColor: theme.floorHex }}
              viewBox={`0 0 ${recon.width} ${recon.height}`}
              className="w-full max-h-[55vh] border border-[#3B5278] rounded-lg"
            >
              <defs>
                <pattern id="reconGrid" width="1" height="1" patternUnits="userSpaceOnUse">
                  <path d="M 1 0 L 0 0 0 1" fill="none" stroke={theme.accentStrokeHex} strokeWidth="0.03" strokeOpacity="0.22" />
                </pattern>
              </defs>
              <rect width={recon.width} height={recon.height} fill="url(#reconGrid)" />

              {recon.tiles.map((t, idx) => {
                const x = idx % recon.width;
                const y = Math.floor(idx / recon.width);
                if (t === 'wall' || t === 'camera_mount') {
                  return (
                    <g key={idx}>
                      <rect x={x} y={y} width={1} height={1} fill={theme.wallHex} />
                      <rect
                        x={x + 0.08}
                        y={y + 0.08}
                        width={0.84}
                        height={0.84}
                        fill="none"
                        stroke={theme.accentStrokeHex}
                        strokeWidth={0.04}
                        strokeOpacity={0.35}
                      />
                    </g>
                  );
                }
                if (t === 'shadow') {
                  return <rect key={idx} x={x} y={y} width={1} height={1} fill="#040812" fillOpacity={0.72} />;
                }
                if (t === 'closet') {
                  return (
                    <rect
                      key={idx}
                      x={x + 0.14}
                      y={y + 0.14}
                      width={0.72}
                      height={0.72}
                      rx={0.08}
                      fill="#2C3E5E"
                      stroke="#6F8CB8"
                      strokeWidth={0.06}
                    />
                  );
                }
                return null;
              })}

              {/* Terminals */}
              {recon.terminals.map((t) => (
                <rect
                  key={t.id}
                  x={t.tileX + 0.16}
                  y={t.tileY + 0.16}
                  width={0.68}
                  height={0.68}
                  rx={0.08}
                  fill="#123045"
                  stroke="#35E0C2"
                  strokeWidth={0.06}
                />
              ))}

              {/* Doors */}
              {recon.doors.map((d) => {
                const col =
                  d.color === 'red'
                    ? '#FF4D5E'
                    : d.color === 'blue'
                      ? '#4DA6FF'
                      : d.color === 'keypad'
                        ? '#FFB020'
                        : '#9B5DE5';
                return (
                  <rect
                    key={d.id}
                    x={d.tileX + 0.1}
                    y={d.tileY + 0.34}
                    width={0.8}
                    height={0.32}
                    rx={0.05}
                    fill={col}
                    fillOpacity={d.open ? 0.25 : 0.9}
                  />
                );
              })}

              {/* Real wall-occluded camera vision cones */}
              {recon.cameras.map((c) => (
                <polygon
                  key={`cam_cone_${c.id}`}
                  points={c.conePoints}
                  fill="#35E0C2"
                  fillOpacity={0.18}
                  stroke="#35E0C2"
                  strokeWidth={0.05}
                  strokeOpacity={0.5}
                />
              ))}

              {/* Real wall-occluded guard vision cones */}
              {recon.guards.map((g) => (
                <polygon
                  key={`guard_cone_${g.id}`}
                  points={g.conePoints}
                  fill={g.isChief ? '#F2C94C' : '#FFB020'}
                  fillOpacity={0.2}
                  stroke={g.isChief ? '#F2C94C' : '#FFB020'}
                  strokeWidth={0.05}
                  strokeOpacity={0.55}
                />
              ))}

              {/* Lasers */}
              {recon.lasers.map((l) => (
                <g key={l.id}>
                  <circle cx={l.x1} cy={l.y1} r={0.14} fill="#5C759E" />
                  <circle cx={l.x2} cy={l.y2} r={0.14} fill="#5C759E" />
                  {l.active && (
                    <line
                      x1={l.x1}
                      y1={l.y1}
                      x2={l.x2}
                      y2={l.y2}
                      stroke="#FF4D5E"
                      strokeWidth={0.14}
                      strokeLinecap="round"
                    />
                  )}
                </g>
              ))}

              {/* Cameras */}
              {recon.cameras.map((c) => (
                <circle key={c.id} cx={c.x} cy={c.y} r={0.28} fill="#192740" stroke="#35E0C2" strokeWidth={0.09} />
              ))}

              {/* Guards */}
              {recon.guards.map((g) => (
                <circle
                  key={g.id}
                  cx={g.x}
                  cy={g.y}
                  r={0.35}
                  fill={g.isChief ? '#3A2648' : '#243757'}
                  stroke={g.isChief ? '#F2C94C' : '#FFB020'}
                  strokeWidth={0.1}
                />
              ))}

              {/* Start / Vault / Exit */}
              <circle cx={recon.startX} cy={recon.startY} r={0.34} fill="#15243B" stroke="#35E0C2" strokeWidth={0.1} />
              <circle cx={recon.vaultX} cy={recon.vaultY} r={0.44} fill="#253349" stroke="#F2C94C" strokeWidth={0.13} />
              <rect
                x={recon.exitX - 0.38}
                y={recon.exitY - 0.38}
                width={0.76}
                height={0.76}
                rx={0.08}
                fill="#0D1C2B"
                stroke="#35E0C2"
                strokeWidth={0.14}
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
              <div className="pt-2 border-t border-[#1E2B44] flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[#9DB0CE]">{dict.difficulty.title}</span>
                  {!onChangeDifficulty && (
                    <span className="font-bold text-[#35E0C2]">{dict.difficulty[difficulty]}</span>
                  )}
                </div>
                {onChangeDifficulty && (
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['easy', 'normal', 'hard'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => onChangeDifficulty(mode)}
                        className={`min-h-10 px-2 rounded border text-xs font-bold whitespace-nowrap ${
                          difficulty === mode
                            ? 'bg-[#35E0C2] text-[#0B1220] border-[#35E0C2]'
                            : 'bg-[#151F32] text-[#E8EEF7] border-[#3B5278] hover:border-[#35E0C2]'
                        }`}
                      >
                        {dict.difficulty[mode]}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-[#0B1220] border border-[#3B5278] space-y-1.5 text-xs">
              <div className="font-bold text-[#35E0C2]">{dict.controls.title}</div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] text-[#9DB0CE] font-num">
                <span>{dict.controls.move}</span>
                <span>{dict.controls.run}</span>
                <span>{dict.controls.sneak}</span>
                <span>{dict.controls.interact}</span>
                <span>{dict.controls.toolSelect}</span>
                <span>{dict.controls.toolUse}</span>
                <span>{dict.controls.map}</span>
                <span>{dict.controls.pause}</span>
              </div>
            </div>

            {activeRules.length > 0 && (
              <div className="p-3 rounded-lg bg-[#0B1220] border border-[#F2C94C]/50 space-y-1.5 text-xs">
                <div className="font-bold text-[#F2C94C] pb-1 border-b border-[#253552]">
                  {dict.briefing.activeModifiersTitle}
                </div>
                <ul className="divide-y divide-[#1E2B44]">
                  {activeRules.map((rule, idx) => (
                    <li key={idx} className="py-1.5 text-[#E8EEF7] leading-snug">
                      {rule}
                    </li>
                  ))}
                </ul>
              </div>
            )}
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
