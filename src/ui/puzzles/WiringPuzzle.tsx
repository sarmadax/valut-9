import { useState } from 'react';
import {
  generateWiringPuzzle,
  verifyWiringMapping,
  type WireRule,
} from '../../core/puzzles/wiring';
import { formatTemplate, type I18nDict } from '../../i18n';
import type { HudSnapshot } from '../../render/HudSnapshot';
import { PuzzleFrame } from './PuzzleFrame';

interface WiringPuzzleProps {
  seed: number;
  stageIndex: number;
  totalStages: number;
  difficulty: number;
  hud: HudSnapshot;
  dict: I18nDict;
  onSuccess: (stageIndex: number) => void;
  onError: () => void;
  onClose: () => void;
}

function wireName(key: 'teal' | 'amber' | 'crimson' | 'azure' | 'violet', dict: I18nDict): string {
  const map = {
    teal: dict.puzzles.wireTeal,
    amber: dict.puzzles.wireAmber,
    crimson: dict.puzzles.wireCrimson,
    azure: dict.puzzles.wireAzure,
    violet: dict.puzzles.wireViolet,
  };
  return map[key];
}

function formatRuleText(rule: WireRule, wires: ReturnType<typeof generateWiringPuzzle>['wires'], dict: I18nDict): string {
  if (rule.type === 'exact') {
    return formatTemplate(dict.puzzles.wiringRuleExact, {
      wire: wireName(wires[rule.wire].key, dict),
      port: rule.port + 1,
    });
  }
  if (rule.type === 'not_port') {
    return formatTemplate(dict.puzzles.wiringRuleNot, {
      wire: wireName(wires[rule.wire].key, dict),
      port: rule.port + 1,
    });
  }
  if (rule.type === 'above') {
    return formatTemplate(dict.puzzles.wiringRuleAbove, {
      wireA: wireName(wires[rule.wireA].key, dict),
      wireB: wireName(wires[rule.wireB].key, dict),
    });
  }
  return formatTemplate(dict.puzzles.wiringRuleAdjacent, {
    wireA: wireName(wires[rule.wireA].key, dict),
    wireB: wireName(wires[rule.wireB].key, dict),
  });
}

export function WiringPuzzleModal({
  seed,
  stageIndex,
  totalStages,
  difficulty,
  hud,
  dict,
  onSuccess,
  onError,
  onClose,
}: WiringPuzzleProps) {
  const [puzzle] = useState(() => generateWiringPuzzle(seed ^ (stageIndex * 571), difficulty));
  const [selectedWire, setSelectedWire] = useState<number>(0);
  const [mapping, setMapping] = useState<number[]>(() => new Array(puzzle.wireCount).fill(-1));

  const assignPort = (portIdx: number) => {
    const next = mapping.map((p, wIdx) => (p === portIdx ? -1 : wIdx === selectedWire ? portIdx : p));
    setMapping(next);

    const nextEmpty = next.findIndex((p) => p === -1);
    if (nextEmpty >= 0) {
      setSelectedWire(nextEmpty);
      return;
    }

    if (verifyWiringMapping(puzzle, next)) {
      onSuccess(stageIndex);
    } else {
      onError();
      setMapping(new Array(puzzle.wireCount).fill(-1));
      setSelectedWire(0);
    }
  };

  return (
    <PuzzleFrame
      title={`${dict.puzzles.wiringTitle} (${stageIndex + 1}/${totalStages})`}
      subtitle={dict.puzzles.wiringHint}
      dangerMeter={hud.maxDetectionMeter}
      alarmLevel={hud.alarmLevel}
      dict={dict}
      onClose={onClose}
    >
      <ul className="space-y-1 bg-[#0B1220] border border-[#3B5278] rounded-lg p-2.5 text-xs text-[#E8EEF7]">
        {puzzle.rules.map((r, i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="font-num text-[#35E0C2]">#{i + 1}</span>
            <span>{formatRuleText(r, puzzle.wires, dict)}</span>
          </li>
        ))}
      </ul>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          {puzzle.wires.map((w) => {
            const assignedPort = mapping[w.index];
            const active = selectedWire === w.index;
            return (
              <button
                key={w.index}
                type="button"
                onClick={() => setSelectedWire(w.index)}
                className={`min-h-12 px-2.5 rounded-lg border text-xs font-semibold flex items-center justify-between ${
                  active
                    ? 'bg-[#1D3550] border-[#35E0C2]'
                    : 'bg-[#0B1220] border-[#3B5278]'
                }`}
              >
                <span style={{ color: w.colorHex }}>{wireName(w.key, dict)}</span>
                <span className="font-num text-[#9DB0CE]">
                  {assignedPort >= 0 ? `P${assignedPort + 1}` : '—'}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-1.5">
          {Array.from({ length: puzzle.wireCount }, (_, portIdx) => {
            const ownerIdx = mapping.findIndex((p) => p === portIdx);
            const owner = ownerIdx >= 0 ? puzzle.wires[ownerIdx] : null;
            return (
              <button
                key={portIdx}
                type="button"
                onClick={() => assignPort(portIdx)}
                className="min-h-12 px-2.5 rounded-lg bg-[#0B1220] border border-[#3B5278] hover:border-[#35E0C2] flex items-center justify-between text-xs font-num"
              >
                <span>PORT {portIdx + 1}</span>
                {owner && (
                  <span
                    className="w-3.5 h-3.5 rounded-full"
                    style={{ backgroundColor: owner.colorHex }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </PuzzleFrame>
  );
}
