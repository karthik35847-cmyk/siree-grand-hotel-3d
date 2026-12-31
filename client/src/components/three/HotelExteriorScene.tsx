import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { WebGLGuard } from './WebGLGuard';
import { useIsMobileViewport } from '../../utils/webgl';

export type HeroLightingMood = 'bluehour' | 'dusk' | 'night';
export type HeroCameraAngle = 'arrival' | 'facade' | 'aerial';

interface HotelExteriorSceneProps {
  scrollProgressRef: React.MutableRefObject<number>;
  inView: boolean;
  mood: HeroLightingMood;
  cameraAngle: HeroCameraAngle;
}

const PALETTE = {
  travertine: '#d3c5af',
  travertineWarm: '#ddd0bc',
  charcoalStone: '#211f1d',
  walnut: '#3b2b20',
  bronze: '#29211b',
  champagne: '#d9b879',
  amberGlow: '#f2c87e',
  amberSoft: '#d8a55d',
};

const MOOD_PRESETS: Record<
  HeroLightingMood,
  {
    bg: string;
    fog: string;
    skyTop: string;
    skyMid: string;
    skyHorizon: string;
    skyGlow: string;
    ambient: number;
    ambientColor: string;
    hemiTop: string;
    hemiBottom: string;
    hemiIntensity: number;
    dirColor: string;
    dirIntensity: number;
    rimColor: string;
    rimIntensity: number;
    windowScale: number;
    poolDeep: string;
    poolReflect: string;
    poolGold: string;
    sparkleColor: string;
    sparkleOpacity: number;
    starOpacity: number;
  }
> = {
  bluehour: {
    bg: '#0e1118',
    fog: '#171922',
    skyTop: '#0a0d14',
    skyMid: '#182133',
    skyHorizon: '#2f2520',
    skyGlow: '#785636',
    ambient: 0.36,
    ambientColor: '#c4d2ea',
    hemiTop: '#3e4f73',
    hemiBottom: '#2d2118',
    hemiIntensity: 0.62,
    dirColor: '#f6e4c8',
    dirIntensity: 0.92,
    rimColor: '#7b95c4',
    rimIntensity: 0.48,
    windowScale: 1.0,
    poolDeep: '#0d1016',
    poolReflect: '#574330',
    poolGold: '#dfb973',
    sparkleColor: '#ebd094',
    sparkleOpacity: 0.42,
    starOpacity: 0.52,
  },
  dusk: {
    bg: '#1b1412',
    fog: '#291e1a',
    skyTop: '#16131c',
    skyMid: '#3a2729',
    skyHorizon: '#6e4731',
    skyGlow: '#c9884d',
    ambient: 0.44,
    ambientColor: '#f0ccb0',
    hemiTop: '#6b453c',
    hemiBottom: '#33241b',
    hemiIntensity: 0.72,
    dirColor: '#ffd4a3',
    dirIntensity: 1.18,
    rimColor: '#c78b63',
    rimIntensity: 0.45,
    windowScale: 0.85,
    poolDeep: '#16100f',
    poolReflect: '#7d5033',
    poolGold: '#f2c179',
    sparkleColor: '#ffd89c',
    sparkleOpacity: 0.5,
    starOpacity: 0.16,
  },
  night: {
    bg: '#09090c',
    fog: '#0f0f14',
    skyTop: '#050608',
    skyMid: '#0d1018',
    skyHorizon: '#1c1816',
    skyGlow: '#443322',
    ambient: 0.22,
    ambientColor: '#a4b2c9',
    hemiTop: '#242e42',
    hemiBottom: '#261b12',
    hemiIntensity: 0.42,
    dirColor: '#dfd3be',
    dirIntensity: 0.58,
    rimColor: '#697ca1',
    rimIntensity: 0.34,
    windowScale: 1.28,
    poolDeep: '#07080a',
    poolReflect: '#453522',
    poolGold: '#f2cb80',
    sparkleColor: '#f2d393',
    sparkleOpacity: 0.55,
    starOpacity: 0.85,
  },
};

const CAMERA_ANGLES: Record<
  HeroCameraAngle,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  arrival: { pos: [5.2, 3.6, 20.8], target: [0.4, 4.6, -1.6] },
  facade: { pos: [-1.4, 4.4, 24.4], target: [0, 5.1, -1.8] },
  aerial: { pos: [12.5, 10.6, 21.6], target: [0, 4.0, -1.2] },
};

// Lightweight procedural travertine stone texture generated in-memory (zero network fetch)
function useTravertineTexture() {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#d3c5af';
      ctx.fillRect(0, 0, 256, 256);
      // Subtle horizontal honed limestone striations
      for (let y = 0; y < 256; y += 2) {
        const shade = 200 + Math.sin(y * 0.24) * 9 + ((y * 37) % 11) - 5;
        ctx.fillStyle = `rgba(${shade}, ${shade - 12}, ${shade - 29}, 0.28)`;
        ctx.fillRect(0, y, 256, 2);
      }
      // Subtle ashlar stone slab seams
      ctx.strokeStyle = 'rgba(72, 58, 44, 0.14)';
      ctx.lineWidth = 1;
      for (let y = 64; y < 256; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
      }
      for (let x = 128; x < 256; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 64);
        ctx.moveTo(x - 64, 64);
        ctx.lineTo(x - 64, 128);
        ctx.moveTo(x, 128);
        ctx.lineTo(x, 192);
        ctx.moveTo(x - 64, 192);
        ctx.lineTo(x - 64, 256);
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  return texture;
}

// Faint twilight star points high in the upper sky dome
function TwilightStars({ opacity }: { opacity: number }) {
  const geometry = useMemo(() => {
    const count = 90;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-random distribution (no Math.random inside render)
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 19341.123;
      const r1 = s1 - Math.floor(s1);
      const r2 = s2 - Math.floor(s2);
      const theta = r1 * Math.PI * 2;
      const phi = 0.28 + r2 * 0.65;
      const radius = 64;
      positions[i * 3] = Math.cos(theta) * Math.sin(phi) * radius;
      positions[i * 3 + 1] = Math.cos(phi) * radius + 12;
      positions[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * radius - 10;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  return (
    <points geometry={geometry}>
      <pointsMaterial
        color="#f5ecd8"
        size={0.28}
        transparent
        opacity={opacity}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

function TwilightSkyDome({ mood }: { mood: HeroLightingMood }) {
  const cfg = MOOD_PRESETS[mood];
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTop: { value: new THREE.Color(MOOD_PRESETS.bluehour.skyTop) },
          uMid: { value: new THREE.Color(MOOD_PRESETS.bluehour.skyMid) },
          uHorizon: { value: new THREE.Color(MOOD_PRESETS.bluehour.skyHorizon) },
          uGlow: { value: new THREE.Color(MOOD_PRESETS.bluehour.skyGlow) },
        },
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform vec3 uTop;
          uniform vec3 uMid;
          uniform vec3 uHorizon;
          uniform vec3 uGlow;
          varying vec3 vWorldPos;
          void main() {
            vec3 dir = normalize(vWorldPos);
            float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
            vec3 col = mix(uHorizon, uMid, smoothstep(0.45, 0.68, h));
            col = mix(col, uTop, smoothstep(0.62, 0.96, h));
            float warmBand = exp(-pow((dir.y - 0.04) * 5.0, 2.0));
            col += uGlow * warmBand * 0.42;
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    []
  );

  const targets = useRef({
    top: new THREE.Color(),
    mid: new THREE.Color(),
    horizon: new THREE.Color(),
    glow: new THREE.Color(),
  });

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  useFrame((_, delta) => {
    if (!matRef.current) return;
    const alpha = 1 - Math.exp(-Math.min(delta, 0.05) * 2.2);
    targets.current.top.set(cfg.skyTop);
    targets.current.mid.set(cfg.skyMid);
    targets.current.horizon.set(cfg.skyHorizon);
    targets.current.glow.set(cfg.skyGlow);
    matRef.current.uniforms.uTop.value.lerp(targets.current.top, alpha);
    matRef.current.uniforms.uMid.value.lerp(targets.current.mid, alpha);
    matRef.current.uniforms.uHorizon.value.lerp(targets.current.horizon, alpha);
    matRef.current.uniforms.uGlow.value.lerp(targets.current.glow, alpha);
  });

  return (
    <mesh>
      <sphereGeometry args={[75, 28, 18]} />
      <primitive object={material} ref={matRef} attach="material" />
    </mesh>
  );
}

function ReflectingPool({ mood }: { mood: HeroLightingMood }) {
  const cfg = MOOD_PRESETS[mood];
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const shaderMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uDeep: { value: new THREE.Color(MOOD_PRESETS.bluehour.poolDeep) },
          uReflect: { value: new THREE.Color(MOOD_PRESETS.bluehour.poolReflect) },
          uGold: { value: new THREE.Color(MOOD_PRESETS.bluehour.poolGold) },
        },
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vWorld;
          void main() {
            vUv = uv;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorld = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uDeep;
          uniform vec3 uReflect;
          uniform vec3 uGold;
          varying vec2 vUv;
          varying vec3 vWorld;
          void main() {
            float waveA = sin(vWorld.x * 1.45 + uTime * 0.72) * cos(vWorld.z * 2.1 - uTime * 0.5);
            float waveB = sin(vWorld.x * 3.1 - uTime * 0.42 + vWorld.z * 1.8);
            float ripple = (waveA * 0.6 + waveB * 0.4) * 0.5 + 0.5;

            float distFade = exp(-abs(vWorld.z - 8.2) * 0.13);
            float centerX = exp(-pow(vWorld.x * 0.082, 2.0));
            float bayColumns = 0.52 + 0.48 * cos(vWorld.x * 1.48);
            float shimmer = smoothstep(0.28, 0.92, ripple) * distFade * centerX * bayColumns;

            vec3 col = mix(uDeep, uReflect, distFade * 0.56 + ripple * 0.08);
            col += uGold * shimmer * 0.58;

            float edge = smoothstep(0.0, 0.07, vUv.x) * smoothstep(1.0, 0.93, vUv.x)
                       * smoothstep(0.0, 0.1, vUv.y) * smoothstep(1.0, 0.9, vUv.y);
            col = mix(uDeep * 0.85, col, edge);

            gl_FragColor = vec4(col, 0.97);
          }
        `,
        transparent: true,
      }),
    []
  );

  const targetColors = useRef({
    deep: new THREE.Color(),
    reflect: new THREE.Color(),
    gold: new THREE.Color(),
  });

  useEffect(() => {
    return () => {
      shaderMat.dispose();
    };
  }, [shaderMat]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!matRef.current) return;
    matRef.current.uniforms.uTime.value += dt;
    const alpha = 1 - Math.exp(-dt * 2.2);
    targetColors.current.deep.set(cfg.poolDeep);
    targetColors.current.reflect.set(cfg.poolReflect);
    targetColors.current.gold.set(cfg.poolGold);
    matRef.current.uniforms.uDeep.value.lerp(targetColors.current.deep, alpha);
    matRef.current.uniforms.uReflect.value.lerp(targetColors.current.reflect, alpha);
    matRef.current.uniforms.uGold.value.lerp(targetColors.current.gold, alpha);
  });

  return (
    <group position={[0, 0.01, 10.6]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 10.6, 1, 1]} />
        <primitive object={shaderMat} ref={matRef} attach="material" />
      </mesh>
      <mesh position={[0, 0.06, -5.35]}>
        <boxGeometry args={[28.4, 0.14, 0.35]} />
        <meshStandardMaterial color={PALETTE.charcoalStone} roughness={0.65} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.06, 5.35]}>
        <boxGeometry args={[28.4, 0.14, 0.35]} />
        <meshStandardMaterial color={PALETTE.charcoalStone} roughness={0.65} metalness={0.2} />
      </mesh>
      {/* Low illuminated bronze path bollards flanking the reflecting pool */}
      {[-11.5, -6.2, 6.2, 11.5].map((x, idx) => (
        <group key={idx} position={[x, 0.35, -5.55]}>
          <mesh>
            <boxGeometry args={[0.18, 0.56, 0.18]} />
            <meshStandardMaterial color={PALETTE.bronze} roughness={0.48} metalness={0.55} />
          </mesh>
          <mesh position={[0, 0.16, 0]}>
            <boxGeometry args={[0.2, 0.12, 0.2]} />
            <meshStandardMaterial
              color="#ffe9bf"
              emissive={PALETTE.amberGlow}
              emissiveIntensity={1.25 * cfg.windowScale}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function DistantHills() {
  const hills = [
    { pos: [-26, -0.5, -28] as [number, number, number], scale: [18, 6.2, 8] as [number, number, number], color: '#171922' },
    { pos: [-6, -0.6, -34] as [number, number, number], scale: [24, 8.8, 10] as [number, number, number], color: '#141720' },
    { pos: [19, -0.6, -30] as [number, number, number], scale: [22, 7.6, 9] as [number, number, number], color: '#181a23' },
    { pos: [36, -0.8, -26] as [number, number, number], scale: [16, 5.8, 8] as [number, number, number], color: '#151820' },
  ];

  return (
    <group>
      {hills.map((h, i) => (
        <mesh key={i} position={h.pos} scale={h.scale}>
          <sphereGeometry args={[1, 18, 12]} />
          <meshStandardMaterial color={h.color} roughness={1} metalness={0} />
        </mesh>
      ))}
    </group>
  );
}

function StylizedPalm({
  position,
  height = 5.4,
  seed = 0,
}: {
  position: [number, number, number];
  height?: number;
  seed?: number;
}) {
  const crownRef = useRef<THREE.Group>(null);
  const fronds = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 9; i++) {
      arr.push({
        angle: (i / 9) * Math.PI * 2 + seed * 0.4,
        tilt: 0.52 + (i % 3) * 0.22,
        len: 1.9 + (i % 2) * 0.4,
      });
    }
    return arr;
  }, [seed]);

  useFrame(({ clock }) => {
    if (crownRef.current) {
      const t = clock.getElapsedTime();
      crownRef.current.rotation.z = Math.sin(t * 0.65 + seed) * 0.036;
      crownRef.current.rotation.x = Math.cos(t * 0.52 + seed * 1.3) * 0.025;
    }
  });

  return (
    <group position={position}>
      <mesh position={[0, height * 0.5, 0]} rotation={[0.02 * Math.sin(seed), 0, 0.03 * Math.cos(seed)]} castShadow>
        <cylinderGeometry args={[0.1, 0.19, height, 8]} />
        <meshStandardMaterial color="#3c3026" roughness={0.92} />
      </mesh>
      <group ref={crownRef} position={[0.04 * Math.cos(seed), height, 0]}>
        {fronds.map((f, idx) => (
          <group key={idx} rotation={[0, f.angle, f.tilt]}>
            <mesh position={[f.len * 0.5, 0, 0]} rotation={[0, 0, -0.18]}>
              <boxGeometry args={[f.len, 0.04, 0.28]} />
              <meshStandardMaterial color="#253224" roughness={0.85} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function SuiteBay({
  position,
  width = 3.2,
  height = 2.6,
  glowIntensity = 0.85,
  hasLouvers = true,
  stoneTex,
}: {
  position: [number, number, number];
  width?: number;
  height?: number;
  glowIntensity?: number;
  hasLouvers?: boolean;
  stoneTex: THREE.CanvasTexture;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0, -0.42]}>
        <planeGeometry args={[width - 0.18, height - 0.2]} />
        <meshStandardMaterial
          color="#ffe3b3"
          emissive={PALETTE.amberGlow}
          emissiveIntensity={glowIntensity}
          roughness={0.4}
        />
      </mesh>

      <mesh position={[0, height / 2 - 0.08, -0.18]}>
        <boxGeometry args={[width, 0.16, 0.65]} />
        <meshStandardMaterial color={PALETTE.bronze} roughness={0.55} metalness={0.4} />
      </mesh>
      <mesh position={[0, -height / 2 + 0.08, 0.12]}>
        <boxGeometry args={[width + 0.12, 0.16, 1.05]} />
        <meshStandardMaterial map={stoneTex} color={PALETTE.travertine} roughness={0.78} />
      </mesh>

      <mesh position={[0, 0, -0.36]}>
        <boxGeometry args={[0.07, height - 0.16, 0.06]} />
        <meshStandardMaterial color={PALETTE.bronze} roughness={0.4} metalness={0.62} />
      </mesh>

      <mesh position={[0, -height / 2 + 0.56, 0.52]}>
        <boxGeometry args={[width - 0.1, 0.82, 0.04]} />
        <meshPhysicalMaterial
          color="#d9e2ea"
          transparent
          opacity={0.22}
          roughness={0.12}
          metalness={0.1}
        />
      </mesh>
      <mesh position={[0, -height / 2 + 0.98, 0.52]}>
        <boxGeometry args={[width - 0.04, 0.04, 0.08]} />
        <meshStandardMaterial color={PALETTE.champagne} roughness={0.28} metalness={0.82} />
      </mesh>

      {hasLouvers && (
        <group position={[width * 0.34, 0, 0.42]}>
          {[-0.22, -0.08, 0.06, 0.2, 0.34].map((x, idx) => (
            <mesh key={idx} position={[x, 0, 0]} castShadow>
              <boxGeometry args={[0.055, height - 0.16, 0.14]} />
              <meshStandardMaterial color={PALETTE.walnut} roughness={0.62} metalness={0.18} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}

function HotelArchitecture({ mood }: { mood: HeroLightingMood }) {
  const stoneTex = useTravertineTexture();
  const cfg = MOOD_PRESETS[mood];
  const crownGlowRef = useRef<THREE.MeshStandardMaterial>(null);
  const entranceLightRef = useRef<THREE.PointLight>(null);

  // Subtle living breath on the warm architectural lighting
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const breathe = 1 + Math.sin(t * 0.9) * 0.08;
    if (crownGlowRef.current) {
      crownGlowRef.current.emissiveIntensity = 1.15 * cfg.windowScale * breathe;
    }
    if (entranceLightRef.current) {
      entranceLightRef.current.intensity = 20 * cfg.windowScale * breathe;
    }
  });

  const glowLevels = [
    [0.9, 0.55, 1.05, 0.72, 0.96],
    [0.65, 1.1, 0.82, 0.48, 0.88],
    [0.78, 0.62, 0.95, 1.08, 0.66],
  ];

  const bayXs = [-7.8, -3.9, 0, 3.9, 7.8];

  return (
    <group position={[0, 0, -2]}>
      <mesh position={[0, 0.14, 1.5]} receiveShadow>
        <boxGeometry args={[34, 0.28, 12]} />
        <meshStandardMaterial color="#1a1816" roughness={0.85} />
      </mesh>

      <mesh position={[0, 1.75, -0.8]} castShadow receiveShadow>
        <boxGeometry args={[21.8, 3.2, 6.6]} />
        <meshStandardMaterial color={PALETTE.charcoalStone} roughness={0.68} metalness={0.22} />
      </mesh>

      {/* Lobby glass bays + framed bronze entrance portal */}
      {bayXs.map((x, i) => (
        <group key={i} position={[x, 1.65, 2.52]}>
          <mesh>
            <planeGeometry args={[i === 2 ? 3.5 : 2.9, 2.45]} />
            <meshStandardMaterial
              color="#ffe5bc"
              emissive={i === 2 ? PALETTE.amberGlow : PALETTE.amberSoft}
              emissiveIntensity={(i === 2 ? 1.42 : 0.74) * cfg.windowScale}
              roughness={0.35}
            />
          </mesh>
          {i === 2 && (
            <>
              <mesh position={[0, 0, 0.04]}>
                <boxGeometry args={[0.09, 2.48, 0.08]} />
                <meshStandardMaterial color={PALETTE.bronze} roughness={0.35} metalness={0.75} />
              </mesh>
              <mesh position={[0, 1.24, 0.04]}>
                <boxGeometry args={[3.62, 0.12, 0.1]} />
                <meshStandardMaterial color={PALETTE.champagne} roughness={0.3} metalness={0.82} />
              </mesh>
            </>
          )}
        </group>
      ))}

      {/* Upper textured travertine massing */}
      <mesh position={[0, 7.4, -1.2]} castShadow receiveShadow>
        <boxGeometry args={[21.2, 8.6, 6.2]} />
        <meshStandardMaterial map={stoneTex} color={PALETTE.travertine} roughness={0.78} />
      </mesh>

      <mesh position={[-7.8, 7.2, 1.95]} castShadow receiveShadow>
        <boxGeometry args={[4.4, 8.3, 1.3]} />
        <meshStandardMaterial map={stoneTex} color={PALETTE.travertineWarm} roughness={0.76} />
      </mesh>
      <mesh position={[7.8, 7.2, 1.95]} castShadow receiveShadow>
        <boxGeometry args={[4.4, 8.3, 1.3]} />
        <meshStandardMaterial map={stoneTex} color={PALETTE.travertineWarm} roughness={0.76} />
      </mesh>

      {[-10.2, -5.85, -1.95, 1.95, 5.85, 10.2].map((x, i) => (
        <mesh key={i} position={[x, 7.35, 2.02]} castShadow>
          <boxGeometry args={[0.72, 8.6, 1.38]} />
          <meshStandardMaterial map={stoneTex} color={PALETTE.travertineWarm} roughness={0.74} />
        </mesh>
      ))}

      {[4.75, 7.6, 10.45].map((y, rowIdx) =>
        bayXs.map((x, colIdx) => (
          <SuiteBay
            key={`${rowIdx}-${colIdx}`}
            position={[x, y, colIdx === 0 || colIdx === 4 ? 2.58 : 2.1]}
            width={3.18}
            height={2.48}
            glowIntensity={glowLevels[rowIdx][colIdx] * cfg.windowScale}
            hasLouvers={colIdx % 2 === 0}
            stoneTex={stoneTex}
          />
        ))
      )}

      {[3.35, 11.95].map((y, i) => (
        <group key={i} position={[0, y, 2.2]}>
          <mesh castShadow>
            <boxGeometry args={[23.2, 0.34, 7.8]} />
            <meshStandardMaterial color={PALETTE.bronze} roughness={0.55} metalness={0.35} />
          </mesh>
          <mesh position={[0, -0.14, 3.88]}>
            <boxGeometry args={[23.2, 0.06, 0.06]} />
            <meshStandardMaterial
              color={PALETTE.champagne}
              emissive={PALETTE.champagne}
              emissiveIntensity={0.45 * cfg.windowScale}
              roughness={0.3}
              metalness={0.82}
            />
          </mesh>
        </group>
      ))}

      {/* Crown penthouse setback + architectural pergola ribs */}
      <mesh position={[0, 12.75, -1.6]} castShadow>
        <boxGeometry args={[12.8, 1.4, 4.6]} />
        <meshStandardMaterial color={PALETTE.charcoalStone} roughness={0.62} metalness={0.28} />
      </mesh>
      <mesh position={[0, 13.52, -1.6]}>
        <boxGeometry args={[14.6, 0.22, 5.8]} />
        <meshStandardMaterial color={PALETTE.bronze} roughness={0.5} metalness={0.42} />
      </mesh>
      {[-5.6, -4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2, 5.6].map((x, idx) => (
        <mesh key={idx} position={[x, 12.75, 0.95]}>
          <boxGeometry args={[0.08, 1.4, 0.08]} />
          <meshStandardMaterial color={PALETTE.bronze} roughness={0.42} metalness={0.65} />
        </mesh>
      ))}
      <mesh position={[0, 12.22, 0.72]}>
        <boxGeometry args={[11.6, 0.06, 0.06]} />
        <meshStandardMaterial
          ref={crownGlowRef}
          color={PALETTE.amberGlow}
          emissive={PALETTE.amberGlow}
          emissiveIntensity={1.2}
        />
      </mesh>

      {/* Grand cantilevered porte-cochère entrance canopy */}
      <group position={[0, 0, 5.2]}>
        <mesh position={[0, 3.55, 0.6]} castShadow receiveShadow>
          <boxGeometry args={[8.4, 0.48, 5.8]} />
          <meshStandardMaterial color={PALETTE.bronze} roughness={0.5} metalness={0.42} />
        </mesh>
        <mesh position={[0, 3.29, 0.6]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[7.2, 4.6]} />
          <meshStandardMaterial
            color="#ffe1ae"
            emissive={PALETTE.amberGlow}
            emissiveIntensity={0.85 * cfg.windowScale}
            roughness={0.4}
          />
        </mesh>
        <mesh position={[0, 3.55, 3.52]}>
          <boxGeometry args={[8.46, 0.08, 0.08]} />
          <meshStandardMaterial
            color={PALETTE.champagne}
            emissive={PALETTE.champagne}
            emissiveIntensity={0.55 * cfg.windowScale}
            roughness={0.28}
            metalness={0.85}
          />
        </mesh>
        {[
          [-3.2, 1.75, 2.5],
          [3.2, 1.75, 2.5],
          [-3.2, 1.75, -1.2],
          [3.2, 1.75, -1.2],
        ].map((pos, idx) => (
          <group key={idx} position={pos as [number, number, number]}>
            <mesh castShadow>
              <boxGeometry args={[0.72, 3.4, 0.72]} />
              <meshStandardMaterial map={stoneTex} color={PALETTE.travertineWarm} roughness={0.75} />
            </mesh>
            <mesh position={[0, -1.58, 0]}>
              <boxGeometry args={[0.84, 0.08, 0.84]} />
              <meshStandardMaterial
                color={PALETTE.champagne}
                emissive={PALETTE.amberGlow}
                emissiveIntensity={1.15 * cfg.windowScale}
              />
            </mesh>
          </group>
        ))}

        {/* Stepping-stone arrival apron */}
        <mesh position={[0, 0.2, -1.8]}>
          <boxGeometry args={[5.6, 0.2, 1.9]} />
          <meshStandardMaterial color={PALETTE.charcoalStone} roughness={0.72} />
        </mesh>
      </group>

      {[-11.8, 11.8].map((x, idx) => (
        <mesh key={idx} position={[x, 0.58, 4.4]} castShadow receiveShadow>
          <boxGeometry args={[5.6, 0.78, 2.2]} />
          <meshStandardMaterial map={stoneTex} color={PALETTE.travertine} roughness={0.8} />
        </mesh>
      ))}

      <StylizedPalm position={[-12.2, 0.85, 4.4]} height={6.2} seed={0.4} />
      <StylizedPalm position={[-9.8, 0.2, 6.2]} height={4.6} seed={1.6} />
      <StylizedPalm position={[11.6, 0.85, 4.4]} height={5.8} seed={2.8} />
      <StylizedPalm position={[13.6, 0.85, 3.8]} height={4.9} seed={4.1} />

      <pointLight
        ref={entranceLightRef}
        position={[0, 2.8, 5.2]}
        color="#f5cb82"
        intensity={20}
        distance={18}
        decay={2}
      />
      <pointLight
        position={[-6.8, 4.2, 3.5]}
        color="#e8b86b"
        intensity={9 * cfg.windowScale}
        distance={13}
        decay={2}
      />
      <pointLight
        position={[6.8, 4.2, 3.5]}
        color="#e8b86b"
        intensity={9 * cfg.windowScale}
        distance={13}
        decay={2}
      />
    </group>
  );
}

function CinematicCameraRig({
  scrollProgressRef,
  cameraAngle,
}: {
  scrollProgressRef: React.MutableRefObject<number>;
  cameraAngle: HeroCameraAngle;
}) {
  const { camera, pointer, size } = useThree();
  const elapsedRef = useRef(0);
  const currentPos = useRef(new THREE.Vector3(14, 5.8, 25));
  const currentTarget = useRef(new THREE.Vector3(0.4, 4.6, -1.6));
  const desiredPos = useRef(new THREE.Vector3());
  const desiredTarget = useRef(new THREE.Vector3());

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    elapsedRef.current += dt;
    const t = elapsedRef.current;

    const isMobile = size.width < 768;
    const scroll = Math.max(0, Math.min(1, scrollProgressRef.current));
    const preset = CAMERA_ANGLES[cameraAngle];

    const intro = Math.min(1, t / 2.4);
    const easedIntro = 1 - Math.pow(1 - intro, 3);

    const driftX = Math.sin(t * 0.14) * (isMobile ? 1.4 : 2.1);
    const driftY = Math.sin(t * 0.18) * 0.28;

    const parallaxX = isMobile ? 0 : pointer.x * 1.3;
    const parallaxY = isMobile ? 0 : pointer.y * 0.55;

    const mobileZoomOut = isMobile ? 5.2 : 0;

    desiredPos.current.set(
      preset.pos[0] + (1 - easedIntro) * 7.5 + driftX + parallaxX - scroll * 2.2,
      preset.pos[1] + (1 - easedIntro) * 2.0 + driftY + parallaxY + scroll * 2.8,
      preset.pos[2] + mobileZoomOut + (1 - easedIntro) * 4.5 - scroll * 6.5
    );

    desiredTarget.current.set(
      preset.target[0] + parallaxX * 0.22,
      preset.target[1] + scroll * 1.15,
      preset.target[2]
    );

    const lerpFactor = 1 - Math.exp(-dt * 2.6);
    currentPos.current.lerp(desiredPos.current, lerpFactor);
    currentTarget.current.lerp(desiredTarget.current, lerpFactor);

    camera.position.copy(currentPos.current);
    camera.lookAt(currentTarget.current);
  });

  return null;
}

function HeroStaticFallback() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#121110]">
      <img
        src="/images/hero-twilight.jpg"
        alt="Siree Grand Hotel twilight architectural concept exterior"
        width={1280}
        height={720}
        fetchPriority="high"
        className="h-full w-full object-cover animate-ken-burns opacity-90"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#121110] via-[#121110]/35 to-[#121110]/55" />
    </div>
  );
}

export function HotelExteriorScene({
  scrollProgressRef,
  inView,
  mood,
  cameraAngle,
}: HotelExteriorSceneProps) {
  const [contextLost, setContextLost] = useState(false);
  const cleanupRef = useRef<(() => void) | null>(null);
  const isMobile = useIsMobileViewport();
  const cfg = MOOD_PRESETS[mood];

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  if (contextLost) {
    return <HeroStaticFallback />;
  }

  return (
    <WebGLGuard fallback={<HeroStaticFallback />} allowReducedMotionFallback>
      <div className="absolute inset-0">
        <Canvas
          frameloop={inView ? 'always' : 'demand'}
          shadows="percentage"
          dpr={[1, isMobile ? 1.4 : 2]}
          camera={{ position: [14, 5.8, 25], fov: 39, near: 0.5, far: 140 }}
          gl={{
            antialias: !isMobile,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.1,
          }}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            const handleLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            canvas.addEventListener('webglcontextlost', handleLost, false);
            cleanupRef.current = () => {
              canvas.removeEventListener('webglcontextlost', handleLost, false);
            };
          }}
        >
          <color attach="background" args={[cfg.bg]} />
          <fog attach="fog" args={[cfg.fog, 26, 72]} />

          <TwilightSkyDome mood={mood} />
          <TwilightStars opacity={cfg.starOpacity} />

          <ambientLight intensity={cfg.ambient} color={cfg.ambientColor} />
          <hemisphereLight args={[cfg.hemiTop, cfg.hemiBottom, cfg.hemiIntensity]} />
          <directionalLight
            position={[14, 18, 12]}
            intensity={cfg.dirIntensity}
            color={cfg.dirColor}
            castShadow
            shadow-mapSize={[isMobile ? 512 : 1024, isMobile ? 512 : 1024]}
          />
          <directionalLight
            position={[-16, 8, -10]}
            intensity={cfg.rimIntensity}
            color={cfg.rimColor}
          />

          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 4]} receiveShadow>
            <planeGeometry args={[120, 120]} />
            <meshStandardMaterial color="#141312" roughness={0.94} />
          </mesh>

          <DistantHills />
          <HotelArchitecture mood={mood} />
          <ReflectingPool mood={mood} />

          <Sparkles
            count={isMobile ? 22 : 46}
            scale={[24, 10, 18]}
            position={[0, 5.5, 4]}
            size={1.85}
            speed={0.22}
            opacity={cfg.sparkleOpacity}
            color={cfg.sparkleColor}
          />

          <CinematicCameraRig
            scrollProgressRef={scrollProgressRef}
            cameraAngle={cameraAngle}
          />
        </Canvas>
        {/* Layered cinematic editorial scrims keeping facade luminous and text effortless to read */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#121110] via-[#121110]/20 to-[#121110]/50" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#121110]/72 via-[#121110]/18 to-transparent" />
      </div>
    </WebGLGuard>
  );
}
