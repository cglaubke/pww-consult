import {useMemo} from 'react';
import * as THREE from 'three';
import {random} from 'remotion';
import type {MatLib} from './materials';

type P = {m: MatLib};

const lathe = (pts: [number, number][], seg = 96) =>
  new THREE.LatheGeometry(
    pts.map(([x, y]) => new THREE.Vector2(x, y)),
    seg,
  );

// 01 Schutzkorb: collar, cylindrical grille, domed grille, dark inner mesh
export const Korb: React.FC<P> = ({m}) => {
  const R = 0.62;
  const yCylTop = 0.43;
  const wire = 0.0115;
  const geos = useMemo(() => {
    const collar = lathe([
      [0.575, 0],
      [0.645, 0],
      [0.655, 0.02],
      [0.655, 0.1],
      [0.645, 0.12],
      [0.575, 0.12],
      [0.575, 0],
    ]);
    const innerDome = new THREE.SphereGeometry(R - 0.035, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2);
    const innerCyl = new THREE.CylinderGeometry(R - 0.035, R - 0.035, yCylTop - 0.12, 64, 1, true);
    const meridian = new THREE.TorusGeometry(R, wire, 6, 40, Math.PI / 2);
    const vertical = new THREE.CylinderGeometry(wire, wire, yCylTop - 0.12, 6);
    return {collar, innerDome, innerCyl, meridian, vertical};
  }, []);
  const rings = useMemo(() => {
    const out: {y: number; r: number}[] = [];
    for (let k = 1; k <= 4; k++) out.push({y: 0.12 + k * ((yCylTop - 0.12) / 4), r: R});
    for (let k = 1; k <= 7; k++) {
      const th = (k / 8) * (Math.PI / 2); // from equator up to near the pole
      out.push({y: yCylTop + Math.sin(th) * R, r: Math.cos(th) * R});
    }
    return out.map((o) => ({...o, geo: new THREE.TorusGeometry(o.r, wire, 6, 96)}));
  }, []);
  const N = 20;
  return (
    <group>
      <mesh geometry={geos.collar} material={m.metal} />
      <mesh geometry={geos.innerCyl} material={m.inner} position={[0, (0.12 + yCylTop) / 2, 0]} />
      <mesh geometry={geos.innerDome} material={m.inner} position={[0, yCylTop, 0]} />
      {rings.map((r, i) => (
        <mesh key={i} geometry={r.geo} material={m.metal} position={[0, r.y, 0]} rotation={[Math.PI / 2, 0, 0]} />
      ))}
      {new Array(N).fill(0).map((_, i) => {
        const a = (i / N) * Math.PI * 2;
        return (
          <group key={i} rotation={[0, a, 0]}>
            <mesh geometry={geos.meridian} material={m.metal} position={[0, yCylTop, 0]} />
            <mesh geometry={geos.vertical} material={m.metal} position={[R, (0.12 + yCylTop) / 2, 0]} />
          </group>
        );
      })}
      <mesh material={m.metal} position={[0, yCylTop + R, 0]}>
        <sphereGeometry args={[0.035, 16, 12]} />
      </mesh>
    </group>
  );
};

// 02 Kapsel: mount, metal ring, glowing membrane, suspension bar
export const Kapsel: React.FC<P> = ({m}) => {
  const ring = useMemo(
    () =>
      lathe([
        [0.3, 0.12],
        [0.385, 0.12],
        [0.4, 0.14],
        [0.4, 0.38],
        [0.385, 0.4],
        [0.3, 0.4],
        [0.3, 0.12],
      ]),
    [],
  );
  return (
    <group>
      <mesh material={m.metal} position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.2, 0.22, 0.12, 48]} />
      </mesh>
      <mesh geometry={ring} material={m.metal} />
      <mesh material={m.glow} position={[0, 0.355, 0]}>
        <cylinderGeometry args={[0.302, 0.302, 0.03, 64]} />
      </mesh>
      <mesh material={m.inner} position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.3, 0.3, 0.2, 48]} />
      </mesh>
      <mesh material={m.glow} position={[0, 0.26, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.401, 0.012, 8, 96]} />
      </mesh>
      <mesh material={m.metalSoft} position={[0, 0.41, 0]}>
        <boxGeometry args={[0.74, 0.02, 0.05]} />
      </mesh>
      <mesh material={m.metalSoft} position={[0, 0.405, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 0.03, 24]} />
      </mesh>
    </group>
  );
};

// 03 Platine: green board with gold pads, chips, capacitors
export const Platine: React.FC<P> = ({m}) => {
  const pads = useMemo(() => {
    const out: [number, number][] = [];
    const step = 0.075;
    for (let x = -0.45; x <= 0.45; x += step) {
      for (let z = -0.45; z <= 0.45; z += step) {
        const rr = Math.hypot(x, z);
        if (rr > 0.46 || rr < 0.08) continue;
        if (random(`pad-${x.toFixed(3)}-${z.toFixed(3)}`) < 0.42) continue;
        // keep pads off the chip footprints
        if (Math.abs(x + 0.12) < 0.14 && Math.abs(z - 0.08) < 0.12) continue;
        if (Math.abs(x - 0.2) < 0.1 && Math.abs(z + 0.18) < 0.08) continue;
        out.push([x, z]);
      }
    }
    return out;
  }, []);
  return (
    <group>
      <mesh material={m.pcb} position={[0, 0.025, 0]}>
        <cylinderGeometry args={[0.52, 0.52, 0.05, 72]} />
      </mesh>
      <mesh material={m.gold} position={[0, 0.051, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.49, 0.51, 72]} />
      </mesh>
      {pads.map(([x, z], i) => (
        <mesh key={i} material={m.gold} position={[x, 0.056, z]}>
          <cylinderGeometry args={[0.017, 0.017, 0.012, 12]} />
        </mesh>
      ))}
      <mesh material={m.chip} position={[-0.12, 0.075, 0.08]}>
        <boxGeometry args={[0.24, 0.05, 0.18]} />
      </mesh>
      <mesh material={m.chip} position={[0.2, 0.07, -0.18]}>
        <boxGeometry args={[0.14, 0.04, 0.1]} />
      </mesh>
      {[
        [0.22, 0.18],
        [0.32, 0.02],
        [-0.3, -0.2],
      ].map(([x, z], i) => (
        <mesh key={i} material={m.metalSoft} position={[x, 0.095, z]}>
          <cylinderGeometry args={[0.045, 0.045, 0.09, 24]} />
        </mesh>
      ))}
    </group>
  );
};

const housingR = (y: number) => 0.54 + ((0.6 - 0.54) * (y - 0.03)) / 1.87;

// 04 Gehäuse: tapered body, open top, front button + blank logo plate
export const Gehaeuse: React.FC<P> = ({m}) => {
  const body = useMemo(
    () =>
      lathe([
        [0, 0],
        [0.51, 0],
        [0.54, 0.03],
        [0.6, 1.9],
        [0.62, 1.95],
        [0.62, 2.0],
        [0.575, 2.0],
        [0.575, 1.78],
        [0, 1.78],
      ]),
    [],
  );
  const plate = useMemo(() => {
    const s = new THREE.Shape();
    const w = 0.15;
    const h = 0.06;
    const r = 0.03;
    s.moveTo(-w + r, -h);
    s.lineTo(w - r, -h);
    s.quadraticCurveTo(w, -h, w, -h + r);
    s.lineTo(w, h - r);
    s.quadraticCurveTo(w, h, w - r, h);
    s.lineTo(-w + r, h);
    s.quadraticCurveTo(-w, h, -w, h - r);
    s.lineTo(-w, -h + r);
    s.quadraticCurveTo(-w, -h, -w + r, -h);
    return new THREE.ExtrudeGeometry(s, {depth: 0.02, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2});
  }, []);
  const tilt = Math.atan2(0.06, 1.87);
  return (
    <group>
      <mesh geometry={body} material={m.housing} />
      <mesh material={m.inner} position={[0, 1.781, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.574, 64]} />
      </mesh>
      {[0.14, 1.86].map((y) => (
        <mesh key={y} material={m.metal} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[housingR(y) + 0.002, 0.009, 8, 128]} />
        </mesh>
      ))}
      {/* blank logo plate (no lettering) */}
      <mesh geometry={plate} material={m.metal} position={[0, 1.42, housingR(1.42) - 0.012]} rotation={[-tilt, 0, 0]} />
      {/* front button */}
      <mesh material={m.inner} position={[0, 1.0, housingR(1.0) - 0.004]} rotation={[Math.PI / 2 - tilt, 0, 0]}>
        <cylinderGeometry args={[0.095, 0.095, 0.02, 40]} />
      </mesh>
      <mesh material={m.metal} position={[0, 1.0, housingR(1.0) + 0.012]} rotation={[Math.PI / 2 - tilt, 0, 0]}>
        <cylinderGeometry args={[0.072, 0.075, 0.045, 40]} />
      </mesh>
    </group>
  );
};

// 05 Anschluss: XLR end piece with insulator and three gold pins
export const Anschluss: React.FC<P> = ({m}) => {
  const body = useMemo(
    () =>
      lathe([
        [0, 0],
        [0.43, 0],
        [0.455, 0.025],
        [0.475, 0.3],
        [0.49, 0.33],
        [0.49, 0.36],
        [0, 0.36],
      ]),
    [],
  );
  return (
    <group>
      <mesh geometry={body} material={m.metal} />
      <mesh material={m.inner} position={[0, 0.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.464, 0.01, 8, 128]} />
      </mesh>
      <mesh material={m.insulator} position={[0, 0.366, 0]}>
        <cylinderGeometry args={[0.41, 0.41, 0.012, 64]} />
      </mesh>
      {[0, 1, 2].map((k) => {
        const a = Math.PI / 2 + (k * Math.PI * 2) / 3;
        return (
          <mesh key={k} material={m.gold} position={[Math.cos(a) * 0.17, 0.39, Math.sin(a) * 0.17]}>
            <cylinderGeometry args={[0.032, 0.032, 0.06, 20]} />
          </mesh>
        );
      })}
    </group>
  );
};

export const PART_COMPONENTS = [Korb, Kapsel, Platine, Gehaeuse, Anschluss];
