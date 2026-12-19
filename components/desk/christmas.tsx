"use client";
/* eslint-disable react-hooks/immutability -- react-three-fiber is driven by mutating three.js objects inside useFrame */

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { musicBox, playChime, playJingle } from "@/lib/christmas-audio";
import { SPOT, damp, useItem, type Shared } from "./kit";
import { glowTexture } from "./textures";

// Christmas on the desk: a little potted fir with fairy lights and a star,
// which plays carols on a music box when clicked, and a snow globe to shake.
// Only shown for Christmas (see lib/festive.ts).

export const TREE_LIGHTS = ["#ff5a4a", "#ffc94d", "#58d27c", "#6aa8ff", "#ffe7c2"];

// the tiers of the tree, bottom to top: radius, height, centre height
const TIERS: [number, number, number][] = [
  [0.072, 0.085, 0.085],
  [0.058, 0.075, 0.125],
  [0.043, 0.065, 0.162],
  [0.027, 0.05, 0.195],
];

function useMusicBox() {
  const ref = useRef({ playing: false, note: 0 });
  const [playing, setPlaying] = useState(false);
  useEffect(
    () =>
      musicBox().subscribe((s) => {
        ref.current = { playing: s.playing, note: s.note };
        setPlaying(s.playing);
      }),
    [],
  );
  return [playing, ref] as const;
}

export function ChristmasTree({ shared, night }: { shared: Shared; night: boolean }) {
  const [, box] = useMusicBox();
  const [hovered, bind] = useItem(shared, "tree", () => {
    musicBox().toggle();
    // the radio and the music box shouldn't play over each other
    if (!musicBox().playing) return;
    if (shared.radio.station !== "off") shared.tune("off");
    shared.focus("tree");
  });
  const glow = useMemo(() => glowTexture(), []);

  const geo = useMemo(() => {
    // a tier is a cone with a ragged hem: the bottom ring is pushed in and
    // out so it reads as boughs rather than a party hat
    const tiers = TIERS.map(([r, h], i) => {
      const g = new THREE.ConeGeometry(r, h, 14, 2, true);
      const pos = g.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const y = pos.getY(v);
        if (y < -h / 2 + 0.001) {
          const a = Math.atan2(pos.getZ(v), pos.getX(v));
          const k = 1 + 0.13 * Math.sin(a * 7 + i);
          pos.setX(v, pos.getX(v) * k);
          pos.setZ(v, pos.getZ(v) * k);
          pos.setY(v, y - 0.006 * Math.max(0, Math.sin(a * 7 + i)));
        }
      }
      g.computeVertexNormals();
      return g;
    });
    const pot = new THREE.LatheGeometry(
      [
        [0, 0],
        [0.027, 0],
        [0.031, 0.004],
        [0.034, 0.038],
        [0.037, 0.04],
        [0.037, 0.046],
        [0.033, 0.046],
        [0, 0.044],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      32,
    );
    // a five-point star
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.0075 : 0.018;
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      if (i) star.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else star.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const starGeo = new THREE.ExtrudeGeometry(star, { depth: 0.004, bevelEnabled: true, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 1 });
    starGeo.center();
    return { tiers, pot, star: starGeo };
  }, []);

  // fairy lights in a loose spiral down the tree, sitting just proud of the
  // boughs
  const lights = useMemo(() => {
    const out: { p: THREE.Vector3; color: string; phase: number }[] = [];
    const n = 26;
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1); // 0 top .. 1 bottom
      const y = 0.215 - k * 0.165;
      const r = 0.012 + k * 0.064;
      const a = i * 2.4;
      out.push({ p: new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), color: TREE_LIGHTS[i % TREE_LIGHTS.length], phase: i * 1.7 });
    }
    return out;
  }, []);

  const mats = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const halos = useRef<(THREE.Sprite | null)[]>([]);
  const starMat = useRef<THREE.MeshStandardMaterial>(null);
  const starRef = useRef<THREE.Mesh>(null);
  const light = useRef<THREE.PointLight>(null);
  const bounce = useRef(0);
  const lastNote = useRef(0);

  useFrame((_, dt) => {
    const t = performance.now() / 1000;
    const { playing: on, note } = box.current;
    if (note !== lastNote.current) {
      lastNote.current = note;
      bounce.current = 1;
    }
    bounce.current *= Math.exp(-dt * 7);
    const base = night ? 1 : 0.55;
    lights.forEach((l, i) => {
      // idle: a slow twinkle; with the music: a chase that steps with every
      // note, and the whole tree flares on the beat
      const level = on
        ? ((note + i) % 5 === 0 ? 1 : 0.25) + bounce.current * 0.3
        : 0.6 + 0.4 * Math.sin(t * 1.4 + l.phase) * Math.sin(t * 0.6 + i);
      const m = mats.current[i];
      if (m) m.emissiveIntensity = base * 2.2 * level + (hovered ? 0.3 : 0);
      const h = halos.current[i];
      if (h) (h.material as THREE.SpriteMaterial).opacity = (night ? 0.7 : 0.25) * level;
    });
    if (starMat.current) starMat.current.emissiveIntensity = (night ? 1.6 : 0.7) + bounce.current * 0.8 + Math.sin(t * 2) * 0.1;
    if (starRef.current) starRef.current.rotation.y = Math.sin(t * 0.5) * 0.4;
    if (light.current) {
      const target = (night ? 0.5 : 0.1) + (on ? bounce.current * 0.25 : 0);
      light.current.intensity += (target - light.current.intensity) * damp(dt, 10);
    }
  });

  return (
    <group position={SPOT.tree} rotation={[0, 0.4, 0]} scale={1.25} {...bind}>
      {/* a woven pot with a red ribbon round it */}
      <mesh geometry={geo.pot} castShadow receiveShadow>
        <meshStandardMaterial color="#a8794a" roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.0352, 0.0352, 0.008, 32, 1, true]} />
        <meshStandardMaterial color="#b3262a" roughness={0.5} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.006, 0.008, 0.02, 8]} />
        <meshStandardMaterial color="#5a3b24" roughness={0.9} />
      </mesh>
      {geo.tiers.map((g, i) => (
        <mesh key={i} geometry={g} position={[0, TIERS[i][2], 0]} rotation={[0, i * 0.7, 0]} castShadow receiveShadow>
          <meshStandardMaterial color={i % 2 ? "#2b5a3a" : "#24503a"} roughness={0.85} flatShading side={THREE.DoubleSide} />
        </mesh>
      ))}
      {lights.map((l, i) => (
        <group key={i} position={l.p}>
          <mesh>
            <sphereGeometry args={[0.0042, 8, 6]} />
            <meshStandardMaterial ref={(el) => void (mats.current[i] = el)} color={l.color} emissive={l.color} emissiveIntensity={1} toneMapped={false} />
          </mesh>
          <sprite ref={(el) => void (halos.current[i] = el)} scale={0.04} raycast={() => null}>
            <spriteMaterial map={glow} color={l.color} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0} />
          </sprite>
        </group>
      ))}
      <mesh ref={starRef} geometry={geo.star} position={[0, 0.236, 0]} castShadow>
        <meshStandardMaterial ref={starMat} color="#f5c542" emissive="#ffb42e" emissiveIntensity={1} metalness={0.6} roughness={0.3} />
      </mesh>
      <sprite position={[0, 0.236, 0.004]} scale={0.09} raycast={() => null}>
        <spriteMaterial map={glow} color="#ffd27a" transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={night ? 0.8 : 0.35} />
      </sprite>
      <pointLight ref={light} position={[0, 0.16, 0.08]} color="#ffcf8a" distance={0.8} decay={2} intensity={0} />
    </group>
  );
}

// ---------------------------------------------------------------------------

const FLAKES = 140;
const GLOBE_R = 0.046;
const FLOOR = -GLOBE_R * 0.42; // the snowy ground inside, relative to the globe's centre

export function SnowGlobe({ shared }: { shared: Shared }) {
  const shake = useRef(0);
  const swirl = useRef(0);
  const glass = useRef<THREE.Group>(null);
  const [, bind] = useItem(shared, "snowglobe", () => {
    shared.focus("snowglobe");
    shake.current = 1;
    swirl.current = 1;
    playChime(0.04);
    setTimeout(() => playJingle(0.02, 1), 120);
    // every flake gets thrown up into the water
    for (let i = 0; i < FLAKES; i++) {
      vel[i * 3] = (Math.random() - 0.5) * 0.12;
      vel[i * 3 + 1] = 0.05 + Math.random() * 0.12;
      vel[i * 3 + 2] = (Math.random() - 0.5) * 0.12;
    }
  });

  const { geometry, vel } = useMemo(() => {
    const pos = new Float32Array(FLAKES * 3);
    const v = new Float32Array(FLAKES * 3);
    // most of the snow starts settled on the ground, a little still falling.
    // A small seeded generator keeps the first render the same every time.
    let seed = 0x5eed;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < FLAKES; i++) {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * GLOBE_R * 0.8;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = i % 6 === 0 ? FLOOR + rand() * GLOBE_R * 1.2 : FLOOR + 0.001;
      pos[i * 3 + 2] = Math.sin(a) * r;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return { geometry: g, vel: v };
  }, []);

  const flakeTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const x = c.getContext("2d")!;
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.5, "rgba(255,255,255,0.8)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(c);
  }, []);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const t = performance.now() / 1000;
    shake.current *= Math.exp(-dt * 3);
    swirl.current *= Math.exp(-dt * 0.35);
    if (glass.current) {
      // a quick wobble when it's picked up and shaken
      glass.current.rotation.z = Math.sin(t * 28) * 0.18 * shake.current;
      glass.current.rotation.x = Math.cos(t * 23) * 0.1 * shake.current;
    }
    const pos = geometry.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    const max = GLOBE_R * 0.9;
    for (let i = 0; i < FLAKES; i++) {
      const ix = i * 3;
      let x = arr[ix];
      let y = arr[ix + 1];
      let z = arr[ix + 2];
      if (y <= FLOOR + 0.0012 && vel[ix + 1] <= 0 && swirl.current < 0.05) continue;
      // sinking slowly through the water, turning with the swirl
      vel[ix + 1] += (-0.012 - vel[ix + 1]) * dt * 2.2;
      const s = swirl.current * 0.5;
      vel[ix] += (-z * s - vel[ix] * 0.8) * dt * 2;
      vel[ix + 2] += (x * s - vel[ix + 2] * 0.8) * dt * 2;
      x += vel[ix] * dt;
      y += vel[ix + 1] * dt;
      z += vel[ix + 2] * dt;
      // stay inside the glass, and settle on the ground
      const d = Math.hypot(x, y, z);
      if (d > max) {
        x *= max / d;
        y *= max / d;
        z *= max / d;
      }
      if (y < FLOOR + 0.001) {
        y = FLOOR + 0.001;
        vel[ix + 1] = 0;
      }
      arr[ix] = x;
      arr[ix + 1] = y;
      arr[ix + 2] = z;
    }
    pos.needsUpdate = true;
  });

  return (
    <group position={SPOT.snowglobe} scale={1.2} {...bind}>
      {/* a turned walnut base with a brass band */}
      <mesh position={[0, 0.012, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.036, 0.042, 0.024, 40]} />
        <meshStandardMaterial color="#4a2e1d" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.0235, 0]}>
        <cylinderGeometry args={[0.0345, 0.0355, 0.003, 40]} />
        <meshStandardMaterial color="#c9a14a" metalness={0.8} roughness={0.3} />
      </mesh>
      <group ref={glass} position={[0, 0.025 + GLOBE_R * 0.92, 0]}>
        {/* the scene inside: a drift of snow, a fir and a red cabin with a lit window */}
        <mesh position={[0, FLOOR, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[GLOBE_R * 0.9, 32]} />
          <meshStandardMaterial color="#f4f7fb" roughness={0.9} />
        </mesh>
        <mesh position={[-0.012, FLOOR + 0.016, -0.006]}>
          <coneGeometry args={[0.011, 0.032, 10]} />
          <meshStandardMaterial color="#2b5a3a" roughness={0.8} flatShading />
        </mesh>
        <group position={[0.013, FLOOR + 0.007, 0.006]} rotation={[0, -0.5, 0]}>
          <mesh>
            <boxGeometry args={[0.016, 0.013, 0.012]} />
            <meshStandardMaterial color="#9e2b25" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.0095, 0]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.0105, 0.0105, 0.0135]} />
            <meshStandardMaterial color="#f4f7fb" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0, 0.0061]}>
            <planeGeometry args={[0.0045, 0.0045]} />
            <meshBasicMaterial color="#ffd27a" toneMapped={false} />
          </mesh>
        </group>
        <points geometry={geometry} raycast={() => null}>
          <pointsMaterial map={flakeTex} size={0.0035} sizeAttenuation transparent depthWrite={false} color="#ffffff" />
        </points>
        {/* the glass */}
        <mesh castShadow>
          <sphereGeometry args={[GLOBE_R, 40, 28]} />
          <meshPhysicalMaterial
            color="#eaf3ff"
            transparent
            opacity={0.16}
            roughness={0.04}
            metalness={0}
            clearcoat={1}
            clearcoatRoughness={0.05}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}
