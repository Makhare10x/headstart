import type { SceneModel, Zone } from '@/lib/scene';
import { DETACHED_COLOR, FILE_COLORS, HEAD_COLOR, LANE_COLORS } from './colors';

const ZONES: { zone: Zone; title: string }[] = [
  { zone: 'working', title: 'Working directory' },
  { zone: 'staging', title: 'Staging area' },
  { zone: 'repository', title: 'Repository' },
];

const STEP = 72;
const LANE = 56;
const R = 14;

/** The flat view: used on weak devices, with reduced motion, or when the learner picks 2D. */
export function Graph2D({ scene }: { scene: SceneModel }) {
  const lanes = Math.max(1, ...scene.commits.map((c) => c.lane + 1));
  const width = Math.max(320, scene.commits.length * STEP + 80);
  const height = lanes * LANE + 60;
  const pos = new Map(
    scene.commits.map((c) => [c.hash, { x: 40 + c.x * STEP, y: 50 + c.lane * LANE }]),
  );
  const headPos = scene.head.hash ? pos.get(scene.head.hash) : undefined;

  return (
    <div className="flex h-full flex-col gap-3 overflow-auto p-3">
      <div className="grid grid-cols-3 gap-2">
        {ZONES.map(({ zone, title }) => (
          <div key={zone} className="min-h-24 rounded-md bg-bg-300 p-2">
            <h3 className="mb-1 font-ui text-[11px] text-text-secondary uppercase">{title}</h3>
            <ul className="flex flex-col gap-1">
              {scene.files
                .filter((f) => f.zone === zone)
                .map((f) => (
                  <li
                    key={f.path}
                    className="truncate rounded-sm px-1.5 py-0.5 font-mono text-xs text-bg-000"
                    style={{ background: FILE_COLORS[f.state] }}
                    title={`${f.path}: ${f.state}`}
                  >
                    {f.path}
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
      {scene.initialized && scene.commits.length > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label="Commit graph"
          className="shrink-0"
        >
          {scene.commits.flatMap((c) =>
            c.parents.map((p) => {
              const a = pos.get(p);
              const b = pos.get(c.hash);
              if (!a || !b) return null;
              return (
                <line
                  key={`${p}-${c.hash}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="#999"
                  strokeWidth={3}
                />
              );
            }),
          )}
          {scene.commits.map((c) => {
            const p = pos.get(c.hash)!;
            return (
              <g key={c.hash}>
                <circle cx={p.x} cy={p.y} r={R} fill={LANE_COLORS[c.lane % LANE_COLORS.length]} />
                <text
                  x={p.x}
                  y={p.y + R + 14}
                  textAnchor="middle"
                  className="fill-text-secondary font-mono text-[10px]"
                >
                  {c.short}
                </text>
              </g>
            );
          })}
          {scene.branches.map((b, i) => {
            const p = pos.get(b.hash);
            if (!p) return null;
            const isHead = scene.head.branch === b.name;
            return (
              <text
                key={b.name}
                x={p.x}
                y={p.y - R - 8 - i * 12}
                textAnchor="middle"
                className="font-ui text-[11px]"
                fill={isHead ? HEAD_COLOR : '#fff'}
              >
                {isHead ? `HEAD → ${b.name}` : b.name}
              </text>
            );
          })}
          {scene.head.detached && headPos && (
            <text
              x={headPos.x}
              y={headPos.y - R - 8}
              textAnchor="middle"
              className="font-ui text-[11px]"
              fill={DETACHED_COLOR}
            >
              HEAD (detached)
            </text>
          )}
        </svg>
      )}
    </div>
  );
}
