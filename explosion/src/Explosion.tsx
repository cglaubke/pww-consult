import {loadFont as loadInter} from '@remotion/google-fonts/Inter';
import {loadFont as loadMono} from '@remotion/google-fonts/JetBrainsMono';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {useMemo} from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, Easing} from 'remotion';
import * as THREE from 'three';
import {
  anchorScreen,
  getCamera,
  HEIGHT,
  LABEL_START,
  LABEL_X,
  LABEL_Y,
  LINE_FRAMES,
  PARTS,
  partY,
  productRotation,
  TEXT_FRAMES,
  WIDTH,
} from './layout';
import {getMaterials, makeRadialTexture} from './materials';
import {PART_COMPONENTS} from './Parts';

const {fontFamily: inter} = loadInter('normal', {weights: ['400', '500', '700', '800'], subsets: ['latin']});
const {fontFamily: mono} = loadMono('normal', {weights: ['700'], subsets: ['latin']});

const CameraRig: React.FC<{frame: number}> = ({frame}) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const src = getCamera(frame);
  camera.fov = src.fov;
  camera.aspect = src.aspect;
  camera.near = src.near;
  camera.far = src.far;
  camera.position.copy(src.position);
  camera.quaternion.copy(src.quaternion);
  camera.setViewOffset(WIDTH, HEIGHT, src.view!.offsetX, src.view!.offsetY, WIDTH, HEIGHT);
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();
  return null;
};

const Product: React.FC<{frame: number; ghost: boolean}> = ({frame, ghost}) => {
  const m = getMaterials(ghost);
  return (
    <group rotation={[0, productRotation(frame), 0]}>
      {PARTS.map((p, i) => {
        const C = PART_COMPONENTS[i];
        return (
          <group key={p.id} position={[0, partY(frame, i), 0]}>
            <C m={m} />
          </group>
        );
      })}
    </group>
  );
};

const Scene: React.FC<{frame: number}> = ({frame}) => {
  const shadowTex = useMemo(() => makeRadialTexture(0.85, 0), []);
  const glowY = partY(frame, 1) + 0.36;
  return (
    <>
      <CameraRig frame={frame} />
      <ambientLight intensity={0.35} />
      <hemisphereLight args={['#d8dce6', '#1a1512', 0.35]} />
      {/* soft key light from top left */}
      <directionalLight position={[-5, 7, 4]} intensity={2.6} color="#ffffff" />
      {/* subtle front fill */}
      <directionalLight position={[4, 1.5, 6]} intensity={0.45} color="#cfd6e4" />
      {/* warm rim lights from behind */}
      <directionalLight position={[4, 0.6, -6]} intensity={4.5} color="#ffb06a" />
      <directionalLight position={[-4, 0.4, -6]} intensity={2.8} color="#ff9a55" />
      {/* the glowing capsule tints its surroundings a little */}
      <pointLight position={[0, glowY, 0]} intensity={0.5} distance={1.6} decay={2} color="#ff6b1a" />

      <Product frame={frame} ghost={false} />

      {/* contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} renderOrder={1}>
        <planeGeometry args={[2.0, 1.6]} />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} />
      </mesh>
      {/* faint reflection: mirrored product, fading below the floor */}
      <group scale={[1, -1, 1]} renderOrder={0}>
        <Product frame={frame} ghost />
      </group>
    </>
  );
};

const Label: React.FC<{frame: number; i: number}> = ({frame, i}) => {
  const start = LABEL_START(i);
  const lineP = interpolate(frame, [start, start + LINE_FRAMES], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const textP = interpolate(frame, [start + LINE_FRAMES - 1, start + LINE_FRAMES - 1 + TEXT_FRAMES], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.quad),
  });
  if (lineP <= 0) return null;
  const a = anchorScreen(frame, i);
  const y = LABEL_Y[i];
  const endX = LABEL_X - 18;
  const elbowX = endX - 46;
  const pts = [
    [a.x, a.y],
    [elbowX, y],
    [endX, y],
  ];
  const len = Math.hypot(elbowX - a.x, y - a.y) + (endX - elbowX);
  const p = PARTS[i];
  return (
    <>
      <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', inset: 0}}>
        <polyline
          points={pts.map((q) => q.join(',')).join(' ')}
          fill="none"
          stroke="rgba(255,255,255,0.72)"
          strokeWidth={2}
          strokeDasharray={len}
          strokeDashoffset={len * (1 - lineP)}
        />
        <circle cx={a.x} cy={a.y} r={5.5} fill="#FF6B1A" opacity={Math.min(1, lineP * 3)} />
        <circle cx={a.x} cy={a.y} r={10} fill="none" stroke="#FF6B1A" strokeOpacity={0.45 * lineP} strokeWidth={2} />
      </svg>
      <div
        style={{
          position: 'absolute',
          left: LABEL_X,
          top: y - 26,
          width: 1045 - LABEL_X,
          opacity: textP,
          transform: `translateX(${(1 - textP) * 14}px)`,
        }}
      >
        <div style={{display: 'flex', alignItems: 'baseline', gap: 16, height: 52}}>
          <span style={{fontFamily: mono, fontWeight: 700, fontSize: 34, color: '#FF6B1A', letterSpacing: 1}}>
            {String(i + 1).padStart(2, '0')}
          </span>
          <span style={{fontFamily: inter, fontWeight: 700, fontSize: 40, color: '#FFFFFF', letterSpacing: -0.5}}>
            {p.name}
          </span>
        </div>
        <div
          style={{
            fontFamily: inter,
            fontWeight: 400,
            fontSize: 25,
            color: '#8E8E96',
            marginLeft: 57,
            marginTop: 2,
            whiteSpace: 'nowrap',
          }}
        >
          {p.info}
        </div>
      </div>
    </>
  );
};

export const Explosion: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: 'linear-gradient(180deg, #1A1A1D 0%, #0D0D0F 100%)'}}>
      <AbsoluteFill>
        <ThreeCanvas
          width={WIDTH}
          height={HEIGHT}
          flat
          gl={{antialias: true, alpha: true, toneMapping: THREE.NoToneMapping, preserveDrawingBuffer: true}}
          dpr={1}
        >
          <Scene frame={frame} />
        </ThreeCanvas>
      </AbsoluteFill>
      <AbsoluteFill>
        {PARTS.map((p, i) => (
          <Label key={p.id} frame={frame} i={i} />
        ))}
      </AbsoluteFill>
      <div style={{position: 'absolute', left: 64, top: 300}}>
        <div style={{fontFamily: inter, fontWeight: 800, fontSize: 76, color: '#FFFFFF', letterSpacing: -2, lineHeight: 1.05}}>
          Mikrofon, zerlegt
        </div>
        <div style={{fontFamily: inter, fontWeight: 500, fontSize: 32, color: '#8E8E96', marginTop: 12}}>
          5 Teile
        </div>
      </div>
    </AbsoluteFill>
  );
};
