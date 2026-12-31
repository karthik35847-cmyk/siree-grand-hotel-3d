import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { WebGLGuard } from './WebGLGuard';

interface HotelExteriorSceneProps {
  scrollProgressRef: React.MutableRefObject<number>;
}

const PALETTE = {
  travertine: '#cfc2ae',
  travertineWarm: '#d8cbb7',
  charcoalStone: '#211f1d',
  walnut: '#3b2b20',
  bronze: '#2c241e',
  champagne: '#d4b375',
  amberGlow: '#f1c77d',
  amberSoft: '#d8a65e',
  poolBase: '#111318',
};

// Twilight gradient sky dome shader for calm dusk atmosphere
function TwilightSkyDome() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTop: { value: new THREE.Color('#0c0e14') },
          uMid: { value: new THREE.Color('#191f2d') },
          uHorizon: { value: new THREE.Color('#2d2521') },
          uGlow: { value: new THREE.Color('#6b4f34') },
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
            float warmBand = exp(-pow((dir.y - 0.04) * 5.2, 2.0));
            col += uGlow * warmBand * 0.35;
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    []
  );

  return (
    <mesh>
      <sphereGeometry args={[75, 32, 20]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}

// Gentle rippling reflecting pool echoing the warm glowing facade
function ReflectingPool() {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const shaderMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uDeep: { value: new THREE.Color('#0e1014') },
          uReflect: { value: new THREE.Color('#5a4630') },
          uGold: { value: new THREE.Color('#d9b26f') },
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
            float waveA = sin(vWorld.x * 1.45 + uTime * 0.8) * cos(vWorld.z * 2.1 - uTime * 0.55);
            float waveB = sin(vWorld.x * 3.1 - uTime * 0.45 + vWorld.z * 1.8);
            float ripple = (waveA * 0.6 + waveB * 0.4) * 0.5 + 0.5;

            // Golden facade reflection bands across the water near the hotel
            float distFade = exp(-abs(vWorld.z - 8.2) * 0.14);
            float centerX = exp(-pow(vWorld.x * 0.088, 2.0));
            float bayColumns = 0.55 + 0.45 * cos(vWorld.x * 1.48);
            float shimmer = smoothstep(0.32, 0.92, ripple) * distFade * centerX * bayColumns;

            vec3 col = mix(uDeep, uReflect, distFade * 0.55 + ripple * 0.08);
            col += uGold * shimmer * 0.52;

            // Subtle dark edge vignette
            float edge = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x)
                       * smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
            col = mix(uDeep * 0.85, col, edge);

            gl_FragColor = vec4(col, 0.96);
          }
        `,
        transparent: true,
      }),
    []
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (matRef.current) {
      matRef.current.uniforms.uTime.value += dt;
    }
  });

  return (
    <group position={[0, 0.01, 10.6]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 10.6, 1, 1]} />
        <primitive object={shaderMat} ref={matRef} attach="material" />
      </mesh>
      {/* Charcoal pool coping borders */}
      <mesh position={[0, 0.06, -5.35]}>
        <boxGeometry args={[28.4, 0.14, 0.35]} />
        <meshStandardMaterial color={PALETTE.charcoalStone} roughness={0.65} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.06, 5.35]}>
        <boxGeometry args={[28.4, 0.14, 0.35]} />
        <meshStandardMaterial color={PALETTE.charcoalStone} roughness={0.65} metalness={0.2} />
      </mesh>
    </group>
  );
}

// Distant serene Tirupati-inspired hills silhouetted behind the property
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
          <sphereGeometry args={[1, 20, 14]} />
          <meshStandardMaterial color={h.color} roughness={1} metalness={0} />
        </mesh>
      ))}
    </group>
  );
}

// Stylized palm tree with subtle evening breeze sway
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
    for (let i = 0; i < 8; i++) {
      arr.push({
        angle: (i / 8) * Math.PI * 2 + seed * 0.4,
        tilt: 0.55 + (i % 3) * 0.22,
        len: 1.9 + (i % 2) * 0.35,
      });
    }
    return arr;
  }, [seed]);

  useFrame(({ clock }) => {
    if (crownRef.current) {
      const t = clock.getElapsedTime();
      crownRef.current.rotation.z = Math.sin(t * 0.7 + seed) * 0.035;
      crownRef.current.rotation.x = Math.cos(t * 0.55 + seed * 1.3) * 0.025;
    }
  });

  return (
    <group position={position}>
      {/* Slightly angled trunk */}
      <mesh position={[0, height * 0.5, 0]} rotation={[0.02 * Math.sin(seed), 0, 0.03 * Math.cos(seed)]} castShadow>
        <cylinderGeometry args={[0.1, 0.18, height, 8]} />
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

// Illuminated recessed suite bay with warm interior glow, glass rail, and walnut louvers
function SuiteBay({
  position,
  width = 3.2,
  height = 2.6,
  glowIntensity = 0.85,
  hasLouvers = true,
}: {
  position: [number, number, number];
  width?: number;
  height?: number;
  glowIntensity?: number;
  hasLouvers?: boolean;
}) {
  return (
    <group position={position}>
      {/* Warm glowing suite interior backdrop */}
      <mesh position={[0, 0, -0.42]}>
        <planeGeometry args={[width - 0.18, height - 0.2]} />
        <meshStandardMaterial
          color="#ffe3b3"
          emissive={PALETTE.amberGlow}
          emissiveIntensity={glowIntensity}
          roughness={0.4}
        />
      </mesh>

      {/* Dark recessed ceiling & side reveals */}
      <mesh position={[0, height / 2 - 0.08, -0.18]}>
        <boxGeometry args={[width, 0.16, 0.65]} />
        <meshStandardMaterial color={PALETTE.bronze} roughness={0.6} metalness={0.35} />
      </mesh>
      <mesh position={[0, -height / 2 + 0.08, 0.12]}>
        <boxGeometry args={[width + 0.12, 0.16, 1.05]} />
        <meshStandardMaterial color={PALETTE.travertine} roughness={0.78} />
      </mesh>

      {/* Window mullions */}
      <mesh position={[0, 0, -0.36]}>
        <boxGeometry args={[0.07, height - 0.16, 0.06]} />
        <meshStandardMaterial color={PALETTE.bronze} roughness={0.4} metalness={0.6} />
      </mesh>

      {/* Balcony glass balustrade with champagne gold rail */}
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
        <meshStandardMaterial color={PALETTE.champagne} roughness={0.32} metalness={0.75} />
      </mesh>

      {/* Architectural vertical dark walnut louver screen */}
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

// Procedural luxury boutique hotel building assembly
function HotelArchitecture() {
  const glowLevels = [
    [0.9, 0.55, 1.05, 0.72, 0.96],
    [0.65, 1.1, 0.82, 0.48, 0.88],
    [0.78, 0.62, 0.95, 1.08, 0.66],
  ];

  const bayXs = [-7.8, -3.9, 0, 3.9, 7.8];

  return (
    <group position={[0, 0, -2]}>
      {/* Ground stone terrace plinth */}
      <mesh position={[0, 0.14, 1.5]} receiveShadow>
        <boxGeometry args={[34, 0.28, 12]} />
        <meshStandardMaterial color="#1a1816" roughness={0.85} />
      </mesh>

      {/* Main ground-floor charcoal basalt podium */}
      <mesh position={[0, 1.75, -0.8]} castShadow receiveShadow>
        <boxGeometry args={[21.8, 3.2, 6.6]} />
        <meshStandardMaterial color={PALETTE.charcoalStone} roughness={0.68} metalness={0.22} />
      </mesh>

      {/* Illuminated ground-floor lobby glass strip */}
      {[-7.8, -3.9, 0, 3.9, 7.8].map((x, i) => (
        <mesh key={i} position={[x, 1.65, 2.52]}>
          <planeGeometry args={[i === 2 ? 3.5 : 2.9, 2.45]} />
          <meshStandardMaterial
            color="#ffe5bc"
            emissive={i === 2 ? PALETTE.amberGlow : PALETTE.amberSoft}
            emissiveIntensity={i === 2 ? 1.35 : 0.72}
            roughness={0.35}
          />
        </mesh>
      ))}

      {/* Upper architectural travertine core massing */}
      <mesh position={[0, 7.4, -1.2]} castShadow receiveShadow>
        <boxGeometry args={[21.2, 8.6, 6.2]} />
        <meshStandardMaterial color={PALETTE.travertine} roughness={0.78} />
      </mesh>

      {/* Subtle forward wing step (left & right pavilion depth) */}
      <mesh position={[-7.8, 7.2, 1.95]} castShadow receiveShadow>
        <boxGeometry args={[4.4, 8.3, 1.3]} />
        <meshStandardMaterial color={PALETTE.travertineWarm} roughness={0.76} />
      </mesh>
      <mesh position={[7.8, 7.2, 1.95]} castShadow receiveShadow>
        <boxGeometry args={[4.4, 8.3, 1.3]} />
        <meshStandardMaterial color={PALETTE.travertineWarm} roughness={0.76} />
      </mesh>

      {/* Structural vertical travertine pilasters separating bays */}
      {[-10.2, -5.85, -1.95, 1.95, 5.85, 10.2].map((x, i) => (
        <mesh key={i} position={[x, 7.35, 2.02]} castShadow>
          <boxGeometry args={[0.72, 8.6, 1.38]} />
          <meshStandardMaterial color={PALETTE.travertineWarm} roughness={0.74} />
        </mesh>
      ))}

      {/* Suite bays across 3 upper stories */}
      {[4.75, 7.6, 10.45].map((y, rowIdx) =>
        bayXs.map((x, colIdx) => (
          <SuiteBay
            key={`${rowIdx}-${colIdx}`}
            position={[x, y, colIdx === 0 || colIdx === 4 ? 2.58 : 2.1]}
            width={3.18}
            height={2.48}
            glowIntensity={glowLevels[rowIdx][colIdx]}
            hasLouvers={colIdx % 2 === 0}
          />
        ))
      )}

      {/* Horizontal projecting roof cornice slabs with champagne-gold trim */}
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
              emissiveIntensity={0.45}
              roughness={0.3}
              metalness={0.8}
            />
          </mesh>
        </group>
      ))}

      {/* Sculpted upper penthouse crown setback */}
      <mesh position={[0, 12.75, -1.6]} castShadow>
        <boxGeometry args={[12.8, 1.4, 4.6]} />
        <meshStandardMaterial color={PALETTE.charcoalStone} roughness={0.62} metalness={0.28} />
      </mesh>
      <mesh position={[0, 13.52, -1.6]}>
        <boxGeometry args={[14.2, 0.22, 5.4]} />
        <meshStandardMaterial color={PALETTE.bronze} roughness={0.5} metalness={0.4} />
      </mesh>
      {/* Warm crown glow line */}
      <mesh position={[0, 12.22, 0.72]}>
        <boxGeometry args={[11.4, 0.06, 0.06]} />
        <meshStandardMaterial
          color={PALETTE.amberGlow}
          emissive={PALETTE.amberGlow}
          emissiveIntensity={1.2}
        />
      </mesh>

      {/* Grand cantilevered porte-cochère entrance canopy */}
      <group position={[0, 0, 5.2]}>
        {/* Canopy roof */}
        <mesh position={[0, 3.55, 0.6]} castShadow receiveShadow>
          <boxGeometry args={[8.4, 0.48, 5.8]} />
          <meshStandardMaterial color={PALETTE.bronze} roughness={0.5} metalness={0.4} />
        </mesh>
        {/* Warm lit coffered underside glow */}
        <mesh position={[0, 3.29, 0.6]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[7.2, 4.6]} />
          <meshStandardMaterial
            color="#ffe1ae"
            emissive={PALETTE.amberGlow}
            emissiveIntensity={0.85}
            roughness={0.4}
          />
        </mesh>
        {/* Champagne trim edge */}
        <mesh position={[0, 3.55, 3.52]}>
          <boxGeometry args={[8.46, 0.08, 0.08]} />
          <meshStandardMaterial
            color={PALETTE.champagne}
            emissive={PALETTE.champagne}
            emissiveIntensity={0.5}
            roughness={0.28}
            metalness={0.85}
          />
        </mesh>
        {/* Four travertine stone columns */}
        {[
          [-3.2, 1.75, 2.5],
          [3.2, 1.75, 2.5],
          [-3.2, 1.75, -1.2],
          [3.2, 1.75, -1.2],
        ].map((pos, idx) => (
          <group key={idx} position={pos as [number, number, number]}>
            <mesh castShadow>
              <boxGeometry args={[0.72, 3.4, 0.72]} />
              <meshStandardMaterial color={PALETTE.travertineWarm} roughness={0.75} />
            </mesh>
            {/* Golden architectural uplight collar at base */}
            <mesh position={[0, -1.58, 0]}>
              <boxGeometry args={[0.84, 0.08, 0.84]} />
              <meshStandardMaterial
                color={PALETTE.champagne}
                emissive={PALETTE.amberGlow}
                emissiveIntensity={1.1}
              />
            </mesh>
          </group>
        ))}

        {/* Entrance steps */}
        <mesh position={[0, 0.2, -1.8]}>
          <boxGeometry args={[5.4, 0.2, 1.8]} />
          <meshStandardMaterial color={PALETTE.charcoalStone} roughness={0.72} />
        </mesh>
      </group>

      {/* Flanking low stone planter walls */}
      {[-11.8, 11.8].map((x, idx) => (
        <mesh key={idx} position={[x, 0.58, 4.4]} castShadow receiveShadow>
          <boxGeometry args={[5.6, 0.78, 2.2]} />
          <meshStandardMaterial color={PALETTE.travertine} roughness={0.8} />
        </mesh>
      ))}

      {/* Sculpted palm silhouettes framing both sides */}
      <StylizedPalm position={[-12.2, 0.85, 4.4]} height={6.2} seed={0.4} />
      <StylizedPalm position={[-9.8, 0.2, 6.2]} height={4.6} seed={1.6} />
      <StylizedPalm position={[11.6, 0.85, 4.4]} height={5.8} seed={2.8} />
      <StylizedPalm position={[13.6, 0.85, 3.8]} height={4.9} seed={4.1} />

      {/* Warm courtyard point lights casting rich ambient bounce */}
      <pointLight position={[0, 2.8, 5.2]} color="#f5cb82" intensity={18} distance={16} decay={2} />
      <pointLight position={[-6.8, 4.2, 3.5]} color="#e8b86b" intensity={8} distance={12} decay={2} />
      <pointLight position={[6.8, 4.2, 3.5]} color="#e8b86b" intensity={8} distance={12} decay={2} />
    </group>
  );
}

// Smooth cinematic camera rig: intro sweep + gentle orbit + pointer parallax + ScrollTrigger elevation
function CinematicCameraRig({
  scrollProgressRef,
}: {
  scrollProgressRef: React.MutableRefObject<number>;
}) {
  const { camera, pointer, size } = useThree();
  const elapsedRef = useRef(0);
  const currentPos = useRef(new THREE.Vector3(14, 5.8, 24));
  const currentTarget = useRef(new THREE.Vector3(0, 4.4, -1.5));

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    elapsedRef.current += dt;
    const t = elapsedRef.current;

    const isMobile = size.width < 768;
    const scroll = Math.max(0, Math.min(1, scrollProgressRef.current));

    // Gentle intro settle over the first 2.6 seconds
    const intro = Math.min(1, t / 2.6);
    const easedIntro = 1 - Math.pow(1 - intro, 3);

    // Base cinematic framing (slightly further back on mobile portrait screens)
    const baseDist = isMobile ? 25.5 : 20.5;
    const driftX = Math.sin(t * 0.14) * (isMobile ? 1.8 : 2.8);
    const driftY = Math.sin(t * 0.18) * 0.32;

    const parallaxX = isMobile ? 0 : pointer.x * 1.45;
    const parallaxY = isMobile ? 0 : pointer.y * 0.65;

    // Scroll gracefully pulls camera closer toward the glowing porte-cochère while lifting slightly
    const targetX = (1 - easedIntro) * 8.5 + driftX + parallaxX - scroll * 2.4;
    const targetY = 3.2 + (1 - easedIntro) * 2.1 + driftY + parallaxY + scroll * 3.1;
    const targetZ = baseDist + (1 - easedIntro) * 5.2 - scroll * 6.8;

    const lookX = 0 + parallaxX * 0.25;
    const lookY = 4.6 + scroll * 1.2;
    const lookZ = -1.6;

    const lerpFactor = 1 - Math.exp(-dt * 2.8);
    currentPos.current.lerp(new THREE.Vector3(targetX, targetY, targetZ), lerpFactor);
    currentTarget.current.lerp(new THREE.Vector3(lookX, lookY, lookZ), lerpFactor);

    camera.position.copy(currentPos.current);
    camera.lookAt(currentTarget.current);
  });

  return null;
}

// Static luxury fallback shown if WebGL is unavailable or context is lost
function HeroStaticFallback() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#121110]">
      <img
        src="/images/hero-twilight.jpg"
        alt="Siree Grand Hotel twilight architectural concept exterior"
        className="h-full w-full object-cover animate-ken-burns opacity-90"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#121110] via-[#121110]/35 to-[#121110]/55" />
    </div>
  );
}

export function HotelExteriorScene({ scrollProgressRef }: HotelExteriorSceneProps) {
  const [contextLost, setContextLost] = useState(false);

  if (contextLost) {
    return <HeroStaticFallback />;
  }

  return (
    <WebGLGuard fallback={<HeroStaticFallback />} allowReducedMotionFallback>
      <div className="absolute inset-0">
        <Canvas
          shadows="percentage"
          dpr={[1, typeof window !== 'undefined' && window.innerWidth < 768 ? 1.4 : 2]}
          camera={{ position: [14, 5.8, 24], fov: 39, near: 0.5, far: 140 }}
          gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08 }}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            const handleLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            canvas.addEventListener('webglcontextlost', handleLost, false);
          }}
        >
          <color attach="background" args={['#11131a']} />
          <fog attach="fog" args={['#1a1b22', 26, 72]} />

          <TwilightSkyDome />

          {/* Calm twilight ambient + cool dusk hemisphere + champagne directional rim */}
          <ambientLight intensity={0.34} color="#c9d3e6" />
          <hemisphereLight args={['#3b4764', '#2c2119', 0.58]} />
          <directionalLight
            position={[14, 18, 12]}
            intensity={0.95}
            color="#f5e3c6"
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          <directionalLight position={[-16, 8, -10]} intensity={0.4} color="#7c93ba" />

          {/* Ground courtyard plane */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 4]} receiveShadow>
            <planeGeometry args={[120, 120]} />
            <meshStandardMaterial color="#141312" roughness={0.94} />
          </mesh>

          <DistantHills />
          <HotelArchitecture />
          <ReflectingPool />

          {/* Floating warm ambient dust motes */}
          <Sparkles
            count={46}
            scale={[24, 10, 18]}
            position={[0, 5.5, 4]}
            size={1.8}
            speed={0.22}
            opacity={0.42}
            color="#e8c888"
          />

          <CinematicCameraRig scrollProgressRef={scrollProgressRef} />
        </Canvas>
        {/* Soft vignette overlays ensure effortless readability for hero typography */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#121110] via-[#121110]/20 to-[#121110]/55" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#121110]/65 via-transparent to-transparent" />
      </div>
    </WebGLGuard>
  );
}
