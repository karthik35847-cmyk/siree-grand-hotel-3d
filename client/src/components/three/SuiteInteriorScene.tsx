import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, ContactShadows } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { WebGLGuard } from './WebGLGuard';
import { useIsMobileViewport } from '../../utils/webgl';

export type RoomCameraPreset = 'overview' | 'bed' | 'lounge' | 'window';
export type RoomLightingMood = 'twilight' | 'warm' | 'morning';

const PRESET_VIEWS: Record<RoomCameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  overview: { pos: [7.2, 4.9, 7.6], target: [0, 1.1, -0.3] },
  bed: { pos: [1.8, 2.35, 4.15], target: [0, 1.15, -1.6] },
  lounge: { pos: [4.9, 2.15, 2.7], target: [2.45, 0.9, -0.2] },
  window: { pos: [0.4, 2.3, 4.6], target: [-3.5, 1.5, -0.2] },
};

const MOOD_CONFIG: Record<
  RoomLightingMood,
  { sky: string; ambient: number; lamp: number; key: string; keyIntensity: number; bg: string }
> = {
  twilight: {
    sky: '#212b3f',
    ambient: 0.42,
    lamp: 8.5,
    key: '#e8c897',
    keyIntensity: 0.85,
    bg: '#151311',
  },
  warm: {
    sky: '#181414',
    ambient: 0.28,
    lamp: 15,
    key: '#f1c27a',
    keyIntensity: 1.05,
    bg: '#12100e',
  },
  morning: {
    sky: '#9fb4cb',
    ambient: 0.82,
    lamp: 2.2,
    key: '#fff2de',
    keyIntensity: 1.35,
    bg: '#1b1a18',
  },
};

function SuiteGeometry({ mood }: { mood: RoomLightingMood }) {
  const cfg = MOOD_CONFIG[mood];
  const slats = [-2.2, -1.96, -1.72, -1.48, -1.24, -1.0, -0.76, -0.52, -0.28, -0.04, 0.2, 0.44, 0.68, 0.92, 1.16, 1.4, 1.64, 1.88, 2.12];

  return (
    <group>
      {/* Floor (warm dark oak) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <boxGeometry args={[8.4, 7.2, 0.16]} />
        <meshStandardMaterial color="#3c2f24" roughness={0.62} />
      </mesh>
      {/* Woven warm ivory rug */}
      <mesh position={[-0.1, 0.095, -0.5]} receiveShadow>
        <boxGeometry args={[4.4, 0.03, 3.8]} />
        <meshStandardMaterial color="#d2c6b3" roughness={0.96} />
      </mesh>

      {/* Back wall (warm plaster) */}
      <mesh position={[0, 1.85, -3.55]} receiveShadow>
        <boxGeometry args={[8.4, 3.7, 0.16]} />
        <meshStandardMaterial color="#c8bda9" roughness={0.9} />
      </mesh>

      {/* Left wall with panoramic terrace window opening */}
      <mesh position={[-4.15, 1.85, -2.55]}>
        <boxGeometry args={[0.16, 3.7, 2.0]} />
        <meshStandardMaterial color="#bfb39f" roughness={0.9} />
      </mesh>
      <mesh position={[-4.15, 1.85, 2.55]}>
        <boxGeometry args={[0.16, 3.7, 2.0]} />
        <meshStandardMaterial color="#bfb39f" roughness={0.9} />
      </mesh>
      <mesh position={[-4.15, 3.3, 0]}>
        <boxGeometry args={[0.16, 0.8, 3.1]} />
        <meshStandardMaterial color="#bfb39f" roughness={0.9} />
      </mesh>
      {/* Terrace window sky backdrop */}
      <mesh position={[-4.45, 1.65, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[3.4, 3.1]} />
        <meshBasicMaterial color={cfg.sky} />
      </mesh>
      {/* Window bronze mullions */}
      <mesh position={[-4.12, 1.5, 0]}>
        <boxGeometry args={[0.1, 2.9, 0.08]} />
        <meshStandardMaterial color="#2a221b" roughness={0.4} metalness={0.6} />
      </mesh>
      {/* Charcoal woven drapes framing window */}
      <mesh position={[-3.85, 1.72, -1.35]}>
        <boxGeometry args={[0.28, 3.35, 0.55]} />
        <meshStandardMaterial color="#2d2926" roughness={0.95} />
      </mesh>
      <mesh position={[-3.85, 1.72, 1.35]}>
        <boxGeometry args={[0.28, 3.35, 0.55]} />
        <meshStandardMaterial color="#2d2926" roughness={0.95} />
      </mesh>

      {/* Fluted dark walnut headboard feature wall */}
      <mesh position={[-0.05, 1.82, -3.4]}>
        <boxGeometry args={[4.75, 3.3, 0.14]} />
        <meshStandardMaterial color="#34251a" roughness={0.65} />
      </mesh>
      {slats.map((x, idx) => (
        <mesh key={idx} position={[x, 1.82, -3.31]} castShadow>
          <boxGeometry args={[0.09, 3.24, 0.07]} />
          <meshStandardMaterial color="#483324" roughness={0.58} />
        </mesh>
      ))}
      {/* Recessed champagne-gold LED cove line */}
      <mesh position={[-0.05, 3.46, -3.34]}>
        <boxGeometry args={[4.6, 0.05, 0.05]} />
        <meshStandardMaterial color="#f5cf87" emissive="#f2c46d" emissiveIntensity={mood === 'morning' ? 0.45 : 1.4} />
      </mesh>

      {/* Low Platform King Bed */}
      <group position={[-0.1, 0.08, -1.9]}>
        {/* Walnut frame */}
        <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.5, 0.36, 2.55]} />
          <meshStandardMaterial color="#3a291d" roughness={0.6} />
        </mesh>
        {/* Upholstered ivory headboard */}
        <mesh position={[0, 0.85, -1.24]} castShadow>
          <boxGeometry args={[2.65, 1.15, 0.18]} />
          <meshStandardMaterial color="#dcd3c3" roughness={0.9} />
        </mesh>
        {/* Mattress & crisp warm ivory duvet */}
        <mesh position={[0, 0.52, 0.06]} castShadow receiveShadow>
          <boxGeometry args={[2.22, 0.36, 2.25]} />
          <meshStandardMaterial color="#f0e9dd" roughness={0.88} />
        </mesh>
        {/* Charcoal folded bed throw */}
        <mesh position={[0, 0.72, 0.72]}>
          <boxGeometry args={[2.26, 0.06, 0.78]} />
          <meshStandardMaterial color="#2f2b28" roughness={0.95} />
        </mesh>
        {/* Pillows */}
        {[-0.55, 0.55].map((x, idx) => (
          <group key={idx} position={[x, 0.78, -0.78]}>
            <mesh rotation={[-0.24, 0, 0]} castShadow>
              <boxGeometry args={[0.88, 0.24, 0.44]} />
              <meshStandardMaterial color="#f5efe4" roughness={0.92} />
            </mesh>
            <mesh position={[0, 0.04, 0.26]} rotation={[-0.3, 0, 0]}>
              <boxGeometry args={[0.52, 0.18, 0.26]} />
              <meshStandardMaterial color="#403830" roughness={0.94} />
            </mesh>
          </group>
        ))}
        {/* Foot bench */}
        <mesh position={[0, 0.28, 1.62]} castShadow>
          <boxGeometry args={[1.9, 0.38, 0.48]} />
          <meshStandardMaterial color="#342e2a" roughness={0.86} />
        </mesh>
      </group>

      {/* Floating walnut nightstands & champagne-gold bedside sconces */}
      {[-1.85, 1.65].map((x, idx) => (
        <group key={idx} position={[x, 0.62, -2.95]}>
          <mesh castShadow>
            <boxGeometry args={[0.68, 0.28, 0.52]} />
            <meshStandardMaterial color="#3f2d20" roughness={0.58} />
          </mesh>
          {/* Brass sconce backplate & glowing shade */}
          <mesh position={[0, 0.85, -0.28]}>
            <cylinderGeometry args={[0.04, 0.04, 0.32, 10]} />
            <meshStandardMaterial color="#c9a96e" roughness={0.28} metalness={0.85} />
          </mesh>
          <mesh position={[0, 1.0, -0.18]}>
            <cylinderGeometry args={[0.1, 0.14, 0.24, 14]} />
            <meshStandardMaterial
              color="#fff0cc"
              emissive="#f4c772"
              emissiveIntensity={mood === 'morning' ? 0.35 : 1.5}
              roughness={0.4}
            />
          </mesh>
          <pointLight position={[0, 0.9, 0.2]} color="#ffd08a" intensity={cfg.lamp} distance={6} decay={2} />
        </group>
      ))}

      {/* Lounge Corner (bouclé armchair, bronze-travertine side table, floor lamp) */}
      <group position={[2.65, 0.08, -0.25]} rotation={[0, -0.58, 0]}>
        <mesh position={[0, 0.3, 0]} castShadow>
          <cylinderGeometry args={[0.56, 0.48, 0.46, 18]} />
          <meshStandardMaterial color="#dfd6c5" roughness={0.94} />
        </mesh>
        <mesh position={[0, 0.68, -0.28]} castShadow>
          <boxGeometry args={[0.88, 0.56, 0.26]} />
          <meshStandardMaterial color="#dcd3c1" roughness={0.94} />
        </mesh>
        {/* Brass legs */}
        <mesh position={[0, 0.05, 0]}>
          <cylinderGeometry args={[0.38, 0.38, 0.08, 16]} />
          <meshStandardMaterial color="#c9a96e" roughness={0.3} metalness={0.8} />
        </mesh>
      </group>

      {/* Marble-top side table */}
      <group position={[3.05, 0.08, -1.25]}>
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.08, 0.16, 0.56, 12]} />
          <meshStandardMaterial color="#c9a96e" roughness={0.3} metalness={0.82} />
        </mesh>
        <mesh position={[0, 0.6, 0]} castShadow>
          <cylinderGeometry args={[0.34, 0.34, 0.05, 20]} />
          <meshStandardMaterial color="#dfd6c7" roughness={0.35} />
        </mesh>
      </group>

      {/* Minimalist architectural floor lamp */}
      <group position={[3.35, 0.08, -2.15]}>
        <mesh position={[0, 0.85, 0]}>
          <cylinderGeometry args={[0.03, 0.04, 1.7, 10]} />
          <meshStandardMaterial color="#b9975b" roughness={0.35} metalness={0.82} />
        </mesh>
        <mesh position={[0, 1.72, 0]}>
          <cylinderGeometry args={[0.2, 0.28, 0.34, 18]} />
          <meshStandardMaterial
            color="#fff0d2"
            emissive="#f4c772"
            emissiveIntensity={mood === 'morning' ? 0.3 : 1.2}
          />
        </mesh>
      </group>

      {/* Minimalist low media console along front edge */}
      <mesh position={[-0.1, 0.36, 2.35]} castShadow>
        <boxGeometry args={[3.4, 0.48, 0.48]} />
        <meshStandardMaterial color="#34261c" roughness={0.62} />
      </mesh>
      <mesh position={[-0.1, 0.62, 2.35]}>
        <boxGeometry args={[3.42, 0.04, 0.5]} />
        <meshStandardMaterial color="#c9a96e" roughness={0.32} metalness={0.78} />
      </mesh>
    </group>
  );
}

// Smooth damped camera transition when switching viewpoint presets while preserving user OrbitControls
function PresetCameraController({
  preset,
  controlsRef,
  transitionActiveRef,
}: {
  preset: RoomCameraPreset;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  transitionActiveRef: React.MutableRefObject<boolean>;
}) {
  const targetPos = useRef(new THREE.Vector3(...PRESET_VIEWS.overview.pos));
  const targetLook = useRef(new THREE.Vector3(...PRESET_VIEWS.overview.target));

  useFrame(({ camera }, delta) => {
    const view = PRESET_VIEWS[preset];
    targetPos.current.set(...view.pos);
    targetLook.current.set(...view.target);

    if (!transitionActiveRef.current || !controlsRef.current) return;

    const dt = Math.min(delta, 0.05);
    const alpha = 1 - Math.exp(-dt * 4.5);

    camera.position.lerp(targetPos.current, alpha);
    controlsRef.current.target.lerp(targetLook.current, alpha);
    controlsRef.current.update();

    if (camera.position.distanceTo(targetPos.current) < 0.04) {
      transitionActiveRef.current = false;
    }
  });

  return null;
}

export function SuiteInteriorScene({
  preset,
  mood,
  transitionSignal,
  inView = true,
}: {
  preset: RoomCameraPreset;
  mood: RoomLightingMood;
  transitionSignal: number;
  inView?: boolean;
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const transitionActiveRef = useRef(true);
  const cleanupRef = useRef<(() => void) | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const isMobile = useIsMobileViewport();

  useEffect(() => {
    transitionActiveRef.current = true;
  }, [transitionSignal, preset]);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  const cfg = MOOD_CONFIG[mood];

  const fallback = (
    <div className="relative h-full w-full overflow-hidden rounded-sm bg-[#181614]">
      <img
        src="/images/grand-suite.jpg"
        alt="Siree Grand Hotel interactive 3D suite fallback preview"
        width={1280}
        height={720}
        className="h-full w-full object-cover"
      />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#121110]/90 to-transparent p-5 text-xs text-[#DFD6C7]">
        Static architectural preview active (WebGL unavailable or reduced-motion preferred).
      </div>
    </div>
  );

  if (contextLost) return fallback;

  return (
    <WebGLGuard fallback={fallback}>
      <Canvas
        frameloop={inView ? 'always' : 'demand'}
        shadows="percentage"
        dpr={[1, isMobile ? 1.4 : 2]}
        camera={{ position: PRESET_VIEWS.overview.pos, fov: 40, near: 0.2, far: 60 }}
        gl={{
          antialias: !isMobile,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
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
        <ambientLight intensity={cfg.ambient} color="#d9d1c5" />
        <directionalLight position={[5, 8, 6]} intensity={cfg.keyIntensity} color={cfg.key} castShadow />
        <directionalLight
          position={[-6, 4, 2]}
          intensity={mood === 'morning' ? 1.1 : 0.45}
          color={mood === 'morning' ? '#dbe8f8' : '#7b8fb0'}
        />

        <SuiteGeometry mood={mood} />
        <ContactShadows position={[0, 0.085, 0]} opacity={0.42} scale={12} blur={2.4} far={4} />

        <OrbitControls
          ref={controlsRef}
          enableDamping
          dampingFactor={0.07}
          minDistance={3.4}
          maxDistance={12.5}
          maxPolarAngle={Math.PI * 0.48}
          minPolarAngle={0.28}
          onStart={() => {
            transitionActiveRef.current = false;
          }}
        />
        <PresetCameraController
          preset={preset}
          controlsRef={controlsRef}
          transitionActiveRef={transitionActiveRef}
        />
      </Canvas>
    </WebGLGuard>
  );
}
