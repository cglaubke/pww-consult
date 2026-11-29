import { useThree } from "@react-three/fiber";
import { useMemo } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Object3D,
  PerspectiveCamera,
  Quaternion,
  Vector3,
} from "three";
import { applyCamera, getCamState, routeProgress } from "./camera";
import {
  BUILDINGS,
  bridgeSpan,
  CORRIDOR,
  FORECOURT,
  GRID,
  I_RANGE,
  J_RANGE,
  PLAZA,
  RIVER_HALF,
  riverZ,
  routeUpTo,
  START,
  STREET,
  TREES,
} from "./city";

export const COLORS = {
  ground: "#ECEDEF",
  street: "#F8F9FA",
  plaza: "#F4F5F7",
  river: "#BFD9EE",
  tree: "#8CC084",
  route: "#1A73E8",
  fog: "#F2F4F7",
};

const ROUTE_WIDTH = 1.8;
const ROUTE_BORDER = 0.36;

// Licht von links oben im Bild: Richtung = -rechts + vorne + oben (bei Yaw 22°)
const LIGHT_DIR = new Vector3(-0.75, 1.3, -1.3).normalize();
const LIGHT_CENTER = new Vector3(12, 0, -30);

const CameraRig: React.FC = () => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  applyCamera(camera, getCamState(frame));
  return null;
};

const Buildings: React.FC = () => {
  const mesh = useMemo(() => {
    const geo = new BoxGeometry(1, 1, 1);
    const mat = new MeshLambertMaterial({ color: "#ffffff" });
    const m = new InstancedMesh(geo, mat, BUILDINGS.length);
    const light = new Color("#FFFFFF");
    const dark = new Color("#D9DBE0");
    const mtx = new Matrix4();
    const q = new Quaternion();
    BUILDINGS.forEach((b, i) => {
      mtx.compose(new Vector3(b.x, b.h / 2, b.z), q, new Vector3(b.w, b.h, b.d));
      m.setMatrixAt(i, mtx);
      m.setColorAt(i, light.clone().lerp(dark, b.shade));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.castShadow = true;
    m.receiveShadow = true;
    m.frustumCulled = false;
    return m;
  }, []);
  return <primitive object={mesh} />;
};

const Trees: React.FC = () => {
  const mesh = useMemo(() => {
    const geo = new IcosahedronGeometry(1, 2);
    const mat = new MeshLambertMaterial({ color: COLORS.tree });
    const m = new InstancedMesh(geo, mat, TREES.length);
    const mtx = new Matrix4();
    const q = new Quaternion();
    TREES.forEach((t, i) => {
      mtx.compose(new Vector3(t.x, t.r * 0.95 + 0.2, t.z), q, new Vector3(t.r, t.r, t.r));
      m.setMatrixAt(i, mtx);
    });
    m.instanceMatrix.needsUpdate = true;
    m.castShadow = true;
    m.frustumCulled = false;
    return m;
  }, []);
  return <primitive object={mesh} />;
};

const River: React.FC = () => {
  const geo = useMemo(() => {
    const pos: number[] = [];
    const idx: number[] = [];
    const step = 0.5;
    let n = 0;
    for (let x = -130; x <= 150; x += step) {
      const z = riverZ(x);
      const dz = (riverZ(x + 0.01) - riverZ(x - 0.01)) / 0.02;
      const len = Math.hypot(1, dz);
      const nx = -dz / len;
      const nz = 1 / len;
      pos.push(x + nx * RIVER_HALF, 0, z + nz * RIVER_HALF);
      pos.push(x - nx * RIVER_HALF, 0, z - nz * RIVER_HALF);
      if (n > 0) {
        const a = (n - 1) * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
      n++;
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} position={[0, 0.012, 0]} receiveShadow>
      <meshLambertMaterial color={COLORS.river} side={DoubleSide} />
    </mesh>
  );
};

const Streets: React.FC = () => {
  const zMin = J_RANGE[0] * GRID;
  const zMax = J_RANGE[1] * GRID;
  const xMin = I_RANGE[0] * GRID;
  const xMax = I_RANGE[1] * GRID;
  const vertical = [];
  for (let i = I_RANGE[0]; i <= I_RANGE[1]; i++) vertical.push(i * GRID);
  const horizontal = [];
  for (let j = J_RANGE[0]; j <= J_RANGE[1]; j++) {
    const z = j * GRID;
    if (z > CORRIDOR[0] && z < CORRIDOR[1]) continue; // keine Straße im Flusskorridor
    horizontal.push(z);
  }
  return (
    <group>
      {vertical.map((x) => (
        <mesh key={`v${x}`} position={[x, 0.02, (zMin + zMax) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[STREET, zMax - zMin]} />
          <meshLambertMaterial color={COLORS.street} />
        </mesh>
      ))}
      {horizontal.map((z) => (
        <mesh key={`h${z}`} position={[(xMin + xMax) / 2, 0.021, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[xMax - xMin, STREET]} />
          <meshLambertMaterial color={COLORS.street} />
        </mesh>
      ))}
      {[PLAZA, FORECOURT].map((a, k) => (
        <mesh
          key={`a${k}`}
          position={[(a.x0 + a.x1) / 2, 0.026, (a.z0 + a.z1) / 2]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <planeGeometry args={[a.x1 - a.x0, a.z1 - a.z0]} />
          <meshLambertMaterial color={COLORS.plaza} />
        </mesh>
      ))}
      {/* Brückengeländer, wo Straßen den Fluss queren */}
      {vertical.map((x) => {
        const [z0, z1] = bridgeSpan(x);
        return [-1, 1].map((side) => (
          <mesh
            key={`b${x}${side}`}
            position={[x + side * (STREET / 2 - 0.08), 0.17, (z0 + z1) / 2]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.16, 0.34, z1 - z0]} />
            <meshLambertMaterial color="#FFFFFF" />
          </mesh>
        ));
      })}
    </group>
  );
};

// Route als flaches Band über die Straßenmitten, gezeichnet bis Anteil progress
const RouteLine: React.FC<{ progress: number }> = ({ progress }) => {
  const pts = routeUpTo(progress);
  if (progress <= 0.0001) return null;
  const layers = [
    { width: ROUTE_WIDTH + 2 * ROUTE_BORDER, y: 0.05, color: "#FFFFFF", order: 1 },
    { width: ROUTE_WIDTH, y: 0.07, color: COLORS.route, order: 2 },
  ];
  return (
    <group>
      {layers.map((l) => (
        <group key={l.color}>
          {pts.slice(1).map((b, i) => {
            const a = pts[i];
            const dx = b[0] - a[0];
            const dz = b[1] - a[1];
            const len = Math.hypot(dx, dz);
            if (len < 1e-4) return null;
            return (
              <mesh
                key={`s${i}`}
                position={[(a[0] + b[0]) / 2, l.y, (a[1] + b[1]) / 2]}
                rotation={[-Math.PI / 2, 0, Math.atan2(-dz, dx)]}
                renderOrder={l.order}
              >
                <planeGeometry args={[len, l.width]} />
                <meshBasicMaterial color={l.color} fog={false} />
              </mesh>
            );
          })}
          {pts.map((p, i) => (
            <mesh key={`c${i}`} position={[p[0], l.y, p[1]]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={l.order}>
              <circleGeometry args={[l.width / 2, 32]} />
              <meshBasicMaterial color={l.color} fog={false} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};

const StartMarker: React.FC = () => {
  const frame = useCurrentFrame();
  const phase = (frame % 36) / 36;
  const pulseR = interpolate(phase, [0, 1], [1.5, 3.8]);
  const pulseO = interpolate(phase, [0, 1], [0.42, 0]);
  return (
    <group position={[START[0], 0, START[1]]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh position={[0, 0, 0.09]} renderOrder={3}>
        <circleGeometry args={[2.3, 48]} />
        <meshBasicMaterial color={COLORS.route} transparent opacity={0.16} depthWrite={false} fog={false} />
      </mesh>
      <mesh position={[0, 0, 0.095]} scale={pulseR} renderOrder={4}>
        <circleGeometry args={[1, 48]} />
        <meshBasicMaterial color="#6FA8F5" transparent opacity={pulseO} depthWrite={false} fog={false} />
      </mesh>
      <mesh position={[0, 0, 0.11]} renderOrder={5}>
        <circleGeometry args={[1.4, 48]} />
        <meshBasicMaterial color="#FFFFFF" fog={false} />
      </mesh>
      <mesh position={[0, 0, 0.12]} renderOrder={6}>
        <circleGeometry args={[1.0, 48]} />
        <meshBasicMaterial color={COLORS.route} fog={false} />
      </mesh>
    </group>
  );
};

export const Scene3D: React.FC = () => {
  const frame = useCurrentFrame();
  const lightTarget = useMemo(() => {
    const o = new Object3D();
    o.position.copy(LIGHT_CENTER);
    return o;
  }, []);
  const lightPos = LIGHT_CENTER.clone().add(LIGHT_DIR.clone().multiplyScalar(160));
  return (
    <>
      <CameraRig />
      <color attach="background" args={[COLORS.fog]} />
      <fog attach="fog" args={[COLORS.fog, 150, 340]} />
      <hemisphereLight args={["#FFFFFF", "#C3C8D1", 2.0]} />
      <primitive object={lightTarget} />
      <directionalLight
        position={lightPos}
        target={lightTarget}
        intensity={1.6}
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-camera-left={-120}
        shadow-camera-right={120}
        shadow-camera-top={120}
        shadow-camera-bottom={-120}
        shadow-camera-near={1}
        shadow-camera-far={400}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={6}
        shadow-blurSamples={16}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -40]} receiveShadow>
        <planeGeometry args={[1400, 1400]} />
        <meshLambertMaterial color={COLORS.ground} />
      </mesh>
      <Streets />
      <River />
      <Buildings />
      <Trees />
      <RouteLine progress={routeProgress(frame)} />
      <StartMarker />
    </>
  );
};
