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
      className={`bg-[#09101D] border border-[#3B5278] rounded ${className}`}
      shapeRendering="crispEdges"
    >
      <defs>
        <pattern id="minimapBpGrid" width="1" height="1" patternUnits="userSpaceOnUse">
          <path d="M 1 0 L 0 0 0 1" fill="none" stroke="#35E0C2" strokeWidth="0.03" strokeOpacity="0.16" />
        </pattern>
      </defs>
      <rect width={map.width} height={map.height} fill="url(#minimapBpGrid)" />

      {map.tiles.map((t, idx) => {
        const x = idx % map.width;
        const y = Math.floor(idx / map.width);
        if (t === 'wall' || t === 'camera_mount') {
          return (
            <g key={idx}>
              <rect x={x} y={y} width={1} height={1} fill="#1E2D47" />
              <rect x={x + 0.08} y={y + 0.08} width={0.84} height={0.84} fill="#2A3E61" />
            </g>
          );
        }
        if (t === 'shadow') {
          return <rect key={idx} x={x} y={y} width={1} height={1} fill="#040812" fillOpacity={0.78} />;
        }
        if (t === 'closet') {
          return <rect key={idx} x={x + 0.16} y={y + 0.16} width={0.68} height={0.68} fill="#365078" />;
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
            y={d.tileY + 0.28}
            width={0.8}
            height={0.44}
            fill={col}
            opacity={d.open ? 0.25 : 0.95}
          />
        );
      })}

      {/* Uncollected Collectibles */}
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
          return <circle key={c.id} cx={c.x} cy={c.y} r={0.28} fill={col} />;
        })}

      {/* Exit E */}
      <rect
        x={map.exitX - 0.38}
        y={map.exitY - 0.38}
        width={0.76}
        height={0.76}
        fill="#0A1B26"
        stroke="#35E0C2"
        strokeWidth={0.18}
      />

      {/* Vault V */}
      <circle cx={map.vaultX} cy={map.vaultY} r={0.44} fill="#253349" stroke="#F2C94C" strokeWidth={0.15} />

      {/* Guards (when Scanner active or Briefing/Fail snapshot) */}
      {showGuards &&
        map.guards.map((g) => (
          <circle
            key={g.id}
            cx={g.x}
            cy={g.y}
            r={0.38}
            fill={g.state === 'Chase' ? '#FF4D5E' : '#FFB020'}
            stroke="#09101D"
            strokeWidth={0.1}
          />
        ))}

      {/* Player dot */}
      <circle cx={playerX} cy={playerY} r={0.4} fill="#35E0C2" stroke="#09101D" strokeWidth={0.1} />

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
