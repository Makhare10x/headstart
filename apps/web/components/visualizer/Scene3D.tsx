'use client';

import { Billboard, Line, Text } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import type { Group } from 'three';
import type { SceneCommit, SceneModel, Zone } from '@/lib/scene';
import { DETACHED_COLOR, FILE_COLORS, HEAD_COLOR, LANE_COLORS, PLATFORM_COLOR } from './colors';

type Vec3 = [number, number, number];

const ZONE_TITLE: Record<Zone, string> = {
  working: 'Working directory',
  staging: 'Staging area',
  repository: 'Repository',
};

interface Layout {
  zoneX: Record<Zone, number>;
  platform: [number, number];
  cardWidth: number;
  cardColumns: number;
  zoneZ: number;
  graphZ: number;
  step: number;
  laneGap: number;
  /** Half the width of the commit row before it starts to scroll. */
  graphHalf: number;
  text: number;
}

const WIDE_LAYOUT: Layout = {
  zoneX: { working: -4.2, staging: 0, repository: 4.2 },
  platform: [3.6, 2.4],
  cardWidth: 1.5,
  cardColumns: 2,
  zoneZ: -2.6,
  graphZ: 2.6,
  step: 1.7,
  laneGap: 1.5,
  graphHalf: 5,
  text: 1,
};

/** Portrait phones: a narrower world, so the camera can stay close and text stays readable. */
const COMPACT_LAYOUT: Layout = {
  zoneX: { working: -2.9, staging: 0, repository: 2.9 },
  platform: [2.7, 2.6],
  cardWidth: 2.2,
  cardColumns: 1,
  zoneZ: -2.4,
  graphZ: 2.4,
  step: 1.4,
  laneGap: 1.4,
  graphHalf: 3.2,
  text: 1.25,
};

/** Width of the world in scene units, used to frame the camera. */
const worldWidth = (l: Layout) => l.zoneX.repository * 2 + l.platform[0];

function useLayout(): Layout {
  return useThree((s) =>
    s.size.width / Math.max(1, s.size.height) < 1 ? COMPACT_LAYOUT : WIDE_LAYOUT,
  );
}

/**
 * Moves a group smoothly toward `target`. The canvas only renders on demand, so the hook
 * asks for the next frame until the group arrives, then lets the GPU rest.
 */
function useGlide(target: Vec3, from?: Vec3, speed = 8) {
  const ref = useRef<Group>(null);
  const invalidate = useThree((s) => s.invalidate);
  const started = useRef(false);

  // biome-ignore lint/correctness/useExhaustiveDependencies: restart the glide only when the target position changes
  useEffect(() => {
    if (!started.current && ref.current && from) ref.current.position.set(...from);
    started.current = true;
    invalidate();
  }, [target[0], target[1], target[2]]);

  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    const k = 1 - Math.exp(-speed * delta);
    g.position.x += (target[0] - g.position.x) * k;
    g.position.y += (target[1] - g.position.y) * k;
    g.position.z += (target[2] - g.position.z) * k;
    const d =
      Math.abs(target[0] - g.position.x) +
      Math.abs(target[1] - g.position.y) +
      Math.abs(target[2] - g.position.z);
    if (d > 0.001) invalidate();
    else g.position.set(...target);
  });
  return ref;
}

const UI_FONT = '/fonts/tektur-latin-600-normal.woff';
const MONO_FONT = '/fonts/jetbrains-mono-latin-400-normal.woff';

/** A flat label drawn in WebGL that always faces the camera. */
function Label({
  children,
  color = '#ffffff',
  size = 0.28,
  mono = false,
  maxWidth,
}: {
  children: string;
  color?: string;
  size?: number;
  mono?: boolean;
  /** Wraps onto more lines past this width. */
  maxWidth?: number;
}) {
  return (
    <Billboard>
      <Text
        font={mono ? MONO_FONT : UI_FONT}
        fontSize={size}
        color={color}
        anchorX="center"
        anchorY="middle"
        textAlign="center"
        maxWidth={maxWidth}
        lineHeight={1.1}
        outlineWidth={size * 0.12}
        outlineColor="#000000"
      >
        {mono ? children : children.toUpperCase()}
      </Text>
    </Billboard>
  );
}

function Platform({ zone }: { zone: Zone }) {
  const l = useLayout();
  return (
    <group position={[l.zoneX[zone], -0.15, l.zoneZ]}>
      <mesh>
        <boxGeometry args={[l.platform[0], 0.2, l.platform[1]]} />
        <meshStandardMaterial color={PLATFORM_COLOR} roughness={0.9} />
      </mesh>
      <group position={[0, 0.25, l.platform[1] / 2 + 0.4]}>
        <Label color="#999999" size={0.3 * l.text} maxWidth={l.platform[0] - 0.2}>
          {ZONE_TITLE[zone]}
        </Label>
      </group>
    </group>
  );
}

function FileCard({ path, color, target }: { path: string; color: string; target: Vec3 }) {
  const ref = useGlide(target, [target[0], target[1] + 2, target[2]]);
  const l = useLayout();
  return (
    <group ref={ref}>
      <mesh>
        <boxGeometry args={[l.cardWidth, 0.12, 0.5]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>
      <group position={[0, 0.28, 0]}>
        <Label color={color} size={0.22 * l.text} mono>
          {path.split('/').pop()!}
        </Label>
      </group>
    </group>
  );
}

function CommitStone({ commit, position }: { commit: SceneCommit; position: Vec3 }) {
  const ref = useGlide(position, [position[0], position[1] + 5, position[2]], 6);
  const color = LANE_COLORS[commit.lane % LANE_COLORS.length]!;
  const l = useLayout();
  return (
    <group ref={ref}>
      <mesh>
        <icosahedronGeometry args={[0.45, 0]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} flatShading />
      </mesh>
      <group position={[0, -0.75 * l.text, 0]}>
        <Label color="#cccccc" size={0.26 * l.text} mono>
          {commit.short}
        </Label>
      </group>
    </group>
  );
}

/** Hedi, the HEAD guide: an arrow that floats above the commit HEAD points at. */
function Hedi({ target, detached }: { target: Vec3; detached: boolean }) {
  const ref = useGlide(target, target, 5);
  const color = detached ? DETACHED_COLOR : HEAD_COLOR;
  const l = useLayout();
  return (
    <group ref={ref}>
      <mesh rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.3, 0.6, 4]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.4} flatShading />
      </mesh>
      <group position={[0.75, 0, 0]}>
        <Label color={color} size={0.24 * l.text}>
          {detached ? 'HEAD (detached)' : 'HEAD'}
        </Label>
      </group>
    </group>
  );
}

function World({ scene }: { scene: SceneModel }) {
  const l = useLayout();
  const count = scene.commits.length;
  // Centre a short history; once it grows wide, keep the newest commits in view.
  const span = Math.max(0, count - 1) * l.step;
  const half = l.graphHalf;
  const start = span <= half * 2 ? -span / 2 : half - span;
  const commitPos = useMemo(() => {
    const map = new Map<string, Vec3>();
    for (const c of scene.commits)
      map.set(c.hash, [start + c.x * l.step, 0, l.graphZ + c.lane * l.laneGap]);
    return map;
  }, [scene.commits, start, l]);

  const filesByZone = (zone: Zone) => scene.files.filter((f) => f.zone === zone);
  const cards = (['working', 'staging', 'repository'] as const).flatMap((zone) =>
    filesByZone(zone)
      .slice(0, 8)
      .map((f, i) => {
        const col = i % l.cardColumns;
        const row = Math.floor(i / l.cardColumns);
        const left = l.zoneX[zone] - ((l.cardColumns - 1) * (l.cardWidth + 0.1)) / 2;
        const target: Vec3 = [
          left + col * (l.cardWidth + 0.1),
          0.06,
          l.zoneZ - l.platform[1] / 2 + 0.4 + row * 0.55,
        ];
        return <FileCard key={f.path} path={f.path} color={FILE_COLORS[f.state]} target={target} />;
      }),
  );

  const headTarget: Vec3 = scene.head.hash
    ? (() => {
        const p = commitPos.get(scene.head.hash)!;
        return [p[0], 1.3, p[2]];
      })()
    : [l.zoneX.repository, 1.3, l.zoneZ];

  // Branch labels sit under the commit and stack when several branches point at it.
  const stacked = new Map<string, number>();

  return (
    <>
      {(['working', 'staging', 'repository'] as const).map((zone) => (
        <Platform key={zone} zone={zone} />
      ))}
      {cards}
      {scene.commits.flatMap((c) =>
        c.parents.map((p) => {
          const a = commitPos.get(p);
          const b = commitPos.get(c.hash);
          return a && b ? (
            <Line key={`${p}-${c.hash}`} points={[a, b]} color="#999999" lineWidth={3} />
          ) : null;
        }),
      )}
      {scene.commits.map((c) => (
        <CommitStone key={c.hash} commit={c} position={commitPos.get(c.hash)!} />
      ))}
      {scene.branches.map((b) => {
        const p = commitPos.get(b.hash);
        if (!p) return null;
        const n = stacked.get(b.hash) ?? 0;
        stacked.set(b.hash, n + 1);
        const current = scene.head.branch === b.name;
        return (
          <group key={b.name} position={[p[0], -1.3 - n * 0.45 * l.text, p[2]]}>
            <Label color={current ? HEAD_COLOR : '#ffffff'} size={0.32 * l.text}>
              {b.name}
            </Label>
          </group>
        );
      })}
      {scene.initialized && <Hedi target={headTarget} detached={scene.head.detached} />}
    </>
  );
}

/** Frames the whole world: narrow phone screens get a camera further back. */
function ResponsiveCamera() {
  const camera = useThree((s) => s.camera);
  const aspect = useThree((s) => s.size.width / s.size.height);
  const invalidate = useThree((s) => s.invalidate);
  const layout = useLayout();
  useEffect(() => {
    // Pull back until the whole world fits the screen width (vertical field of view is 45°).
    const a = Math.max(aspect, 0.3);
    const fit = (worldWidth(layout) + 1) / 2 / (Math.tan((22.5 * Math.PI) / 180) * a);
    const distance = Math.max(8, fit);
    const tilt = a < 1 ? 0.9 : 0.62; // a steeper view on portrait screens uses their height
    camera.position.set(0, distance * Math.sin(tilt), distance * Math.cos(tilt));
    camera.lookAt(0, 0, 1);
    camera.updateProjectionMatrix();
    invalidate();
  }, [aspect, camera, invalidate, layout]);
  return null;
}

export default function Scene3D({ scene }: { scene: SceneModel }) {
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ position: [0, 7, 9], fov: 45 }}
      gl={{ antialias: true, powerPreference: 'low-power' }}
    >
      <ResponsiveCamera />
      <color attach="background" args={['#000000']} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[4, 8, 6]} intensity={1.4} />
      <pointLight position={[0, 3, 4]} intensity={8} color="#ff2257" distance={14} />
      <World scene={scene} />
    </Canvas>
  );
}
