import type { MinimapSnapshot } from '../../render/HudSnapshot';

interface MinimapProps {
  map: MinimapSnapshot;
  playerX: number;
  playerY: number;
  showGuards?: boolean;
  failMarker?: { x: number; y: number } | null;
  className?: string;
}

export function Minimap({
  map,
  playerX,
  playerY,
  showGuards = false,
  failMarker = null,
  className = '',
}: MinimapProps) {
  return (
    <svg
      style={{ direction: 'ltr' }}
      viewBox={`0 0 ${map.width} ${map.height}`}
      className={`bg-[#0B1220] border border-[#3B5278] rounded ${className}`}
      shapeRendering="crispEdges"
    >
      {map.tiles.map((t, idx) => {
        const x = idx % map.width;
        const y = Math.floor(idx / map.width);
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

      {/* Doors */}
      {map.doors.map((d) => {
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
            y={d.tileY + 0.25}
            width={0.8}
            height={0.5}
            fill={col}
            opacity={d.open ? 0.25 : 0.95}
          />
        );
      })}

      {/* Uncollected Collectibles (always visible on blueprint minimap for fair planning) */}
      {map.collectibles
        .filter((c) => !c.collected)
        .map((c) => {
          const col =
            c.kind === 'key_red'
              ? '#FF4D5E'
              : c.kind === 'key_blue'
                ? '#4DA6FF'
                : c.kind === 'note'
                  ? '#E8EEF7'
                  : '#F2C94C';
          return <circle key={c.id} cx={c.x} cy={c.y} r={0.3} fill={col} />;
        })}

      {/* Exit E */}
      <rect
        x={map.exitX - 0.4}
        y={map.exitY - 0.4}
        width={0.8}
        height={0.8}
        fill="none"
        stroke="#35E0C2"
        strokeWidth={0.2}
      />

      {/* Vault V */}
      <circle cx={map.vaultX} cy={map.vaultY} r={0.42} fill="#F2C94C" />

      {/* Guards (when Scanner active or Briefing/Fail snapshot) */}
      {showGuards &&
        map.guards.map((g) => (
          <circle
            key={g.id}
            cx={g.x}
            cy={g.y}
            r={0.38}
            fill={g.state === 'Chase' ? '#FF4D5E' : '#FFB020'}
          />
        ))}

      {/* Player dot */}
      <circle cx={playerX} cy={playerY} r={0.4} fill="#35E0C2" />

      {/* Fail location cross */}
      {failMarker && (
        <g stroke="#FF4D5E" strokeWidth={0.28}>
          <line x1={failMarker.x - 0.55} y1={failMarker.y - 0.55} x2={failMarker.x + 0.55} y2={failMarker.y + 0.55} />
          <line x1={failMarker.x + 0.55} y1={failMarker.y - 0.55} x2={failMarker.x - 0.55} y2={failMarker.y + 0.55} />
        </g>
      )}
    </svg>
  );
}
