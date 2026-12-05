import React from 'react';
import { useCurrentFrame, useVideoConfig, interpolate } from 'remotion';

type Key = [number, number, number];
type Entity = { id: string; side?: 'home' | 'away'; role?: 'gk' | 'ref'; num?: string; highlight?: boolean; track: Key[] };
type Replay = { view: { x: number; y: number; w: number; h: number }; duration: number; entities: Entity[]; ball: Key[]; captions?: [number, string][] };
export type ReplayProps = { replay: Replay; clubs: Record<string, { color: string; gk?: string }>; home: string; away: string; caption: string };

// Same easing as the in-browser pitch (js/pitch.js), so the video matches the game.
function sample(track: Key[] | undefined, t: number) {
  if (!track || !track.length) return null;
  if (t <= track[0][0]) return { x: track[0][1], y: track[0][2] };
  for (let i = 1; i < track.length; i++) {
    const a = track[i - 1];
    const b = track[i];
    if (t <= b[0]) {
      const span = b[0] - a[0] || 1;
      const u = (t - a[0]) / span;
      const e = u * u * (3 - 2 * u) * 0.35 + u * 0.65;
      return { x: a[1] + (b[1] - a[1]) * e, y: a[2] + (b[2] - a[2]) * e };
    }
  }
  const last = track[track.length - 1];
  return { x: last[1], y: last[2] };
}

const L = '#ffffff';
const GRASS = '#2f7d3a';

const Pitch: React.FC<{ v: Replay['view'] }> = ({ v }) => {
  const sw = 0.18;
  return (
    <g>
      <rect x={0} y={0} width={105} height={68} fill={GRASS} />
      <g stroke={L} strokeWidth={sw} fill="none">
        <rect x={0} y={0} width={105} height={68} />
        <line x1={52.5} y1={0} x2={52.5} y2={68} />
        <circle cx={52.5} cy={34} r={9.15} />
        <rect x={0} y={13.84} width={16.5} height={40.32} />
        <rect x={88.5} y={13.84} width={16.5} height={40.32} />
        <rect x={0} y={24.84} width={5.5} height={18.32} />
        <rect x={99.5} y={24.84} width={5.5} height={18.32} />
        <circle cx={11} cy={34} r={0.3} fill={L} />
        <circle cx={94} cy={34} r={0.3} fill={L} />
      </g>
    </g>
  );
};

const isLight = (hex?: string) => {
  if (!hex || hex.length < 7) return false;
  const n = parseInt(hex.slice(1, 7), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 150;
};

export const Replay: React.FC<ReplayProps> = ({ replay, clubs, home, away, caption }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const dur = replay.duration;
  // widen the framing by 40% around the replay's centre so players don't crowd
  const rv = replay.view;
  const v = { x: rv.x + rv.w * (1 - 1.4) / 2, y: rv.y + rv.h * (1 - 1.4) / 2, w: rv.w * 1.4, h: rv.h * 1.4 };
  const shown = Math.min(t, dur);
  const fade = interpolate(t, [0, 0.3], [0, 1], { extrapolateRight: 'clamp' });
  const ball = sample(replay.ball, shown);
  const captionText =
    (replay.captions || []).filter(([ct]) => ct <= shown).map(([, s]) => s).pop() || caption;

  return (
    <div style={{ width, height, background: '#0b1220', position: 'relative', fontFamily: 'Inter, system-ui, sans-serif', overflow: 'hidden' }}>
      <svg viewBox={`${v.x} ${v.y} ${v.w} ${v.h}`} width={width} height={height} preserveAspectRatio="xMidYMid meet" style={{ opacity: fade }}>
        <Pitch v={v} />
        {replay.entities.map((e) => {
          const p = sample(e.track, shown);
          if (!p) return null;
          const club = e.role ? null : clubs[e.side === 'away' ? away : home];
          const fill = e.role === 'ref' ? '#facc15' : e.role === 'gk' ? (club?.gk || '#facc15') : (club?.color || '#888');
          const r = 1.15;
          return (
            <g key={e.id} transform={`translate(${p.x} ${p.y})`}>
              {e.highlight && <circle r={r + 0.9} fill="none" stroke="#facc15" strokeWidth={0.22} />}
              <circle r={r} fill={fill} stroke="#0b1220" strokeWidth={0.12} />
              {e.num && (
                <text y={0.45} fontSize={1.25} textAnchor="middle" fill={isLight(fill) ? '#111' : '#fff'} fontWeight={700}>
                  {e.num}
                </text>
              )}
            </g>
          );
        })}
        {ball && (
          <g transform={`translate(${ball.x} ${ball.y})`}>
            <circle r={0.55} fill="#fff" stroke="#111" strokeWidth={0.1} />
          </g>
        )}
      </svg>
      <div style={{ position: 'absolute', left: 24, right: 24, bottom: 20, color: '#fff', fontSize: 26, fontWeight: 600, textShadow: '0 2px 8px #000' }}>
        {captionText}
      </div>
      <div style={{ position: 'absolute', left: 24, top: 18, color: '#e2e8f0', fontSize: 18, letterSpacing: 1 }}>
        {home} v {away} · schematic replay
      </div>
    </div>
  );
};
