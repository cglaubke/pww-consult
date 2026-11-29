// Deterministische Stadtdaten: Straßenraster, Fluss, Häuser, Bäume, Route.
// Zufall nur über random("seed") aus remotion, damit jedes Frame gleich rendert.
import { random } from "remotion";

export type V2 = [number, number]; // [x, z] auf dem Boden

export const GRID = 10; // Abstand der Straßenmitten
export const STREET = 3; // Straßenbreite
export const I_RANGE: V2 = [-10, 12]; // Blockindizes in x
export const J_RANGE: V2 = [-15, 4]; // Blockindizes in z

// Flusskorridor zwischen den Straßen z = -30 und z = -50 (Straße z = -40 entfällt)
export const CORRIDOR: V2 = [-50 + STREET / 2, -30 - STREET / 2];
export const RIVER_HALF = 2.6;
export const riverZ = (x: number) =>
  -40 + 3.2 * Math.sin(0.075 * x + 0.6) + 0.8 * Math.sin(0.19 * x + 2);

// Route über die Straßenmitten, rechtwinklig an Kreuzungen, quert den Fluss bei x = 20
export const ROUTE: V2[] = [
  [0, 0],
  [0, -20],
  [20, -20],
  [20, -50],
  [30, -50],
  [30, -57],
];
export const START = ROUTE[0];
export const END = ROUTE[ROUTE.length - 1];

const segLen = (a: V2, b: V2) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const ROUTE_LENGTH = ROUTE.slice(1).reduce(
  (s, p, i) => s + segLen(ROUTE[i], p),
  0,
);

/** Punkt auf der Route bei Anteil t (0..1 der Länge) */
export const routePointAt = (t: number): V2 => {
  let d = Math.min(Math.max(t, 0), 1) * ROUTE_LENGTH;
  for (let i = 1; i < ROUTE.length; i++) {
    const a = ROUTE[i - 1];
    const b = ROUTE[i];
    const l = segLen(a, b);
    if (d <= l) {
      const k = d / l;
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    }
    d -= l;
  }
  return END;
};

/** Polylinie der Route bis Anteil t */
export const routeUpTo = (t: number): V2[] => {
  let d = Math.min(Math.max(t, 0), 1) * ROUTE_LENGTH;
  const pts: V2[] = [ROUTE[0]];
  for (let i = 1; i < ROUTE.length && d > 0; i++) {
    const a = ROUTE[i - 1];
    const b = ROUTE[i];
    const l = segLen(a, b);
    if (d >= l) {
      pts.push(b);
      d -= l;
    } else {
      const k = d / l;
      pts.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
      d = 0;
    }
  }
  return pts;
};

// Abstand Rechteck <-> Strecke (über Stichproben entlang der Strecke)
const rectDistToSeg = (
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  a: V2,
  b: V2,
) => {
  let best = Infinity;
  const n = Math.max(2, Math.ceil(segLen(a, b) / 0.5));
  for (let k = 0; k <= n; k++) {
    const px = a[0] + ((b[0] - a[0]) * k) / n;
    const pz = a[1] + ((b[1] - a[1]) * k) / n;
    const dx = Math.max(x0 - px, 0, px - x1);
    const dz = Math.max(z0 - pz, 0, pz - z1);
    best = Math.min(best, Math.hypot(dx, dz));
  }
  return best;
};
const rectDistToRoute = (x0: number, x1: number, z0: number, z1: number) => {
  let best = Infinity;
  for (let i = 1; i < ROUTE.length; i++) {
    best = Math.min(best, rectDistToSeg(x0, x1, z0, z1, ROUTE[i - 1], ROUTE[i]));
  }
  return best;
};

// Freie Flächen (Platz und Vorplatz) – dort stehen Namen, keine Häuser
export type Area = { x0: number; x1: number; z0: number; z1: number };
export const PLAZA: Area = { x0: -18.5, x1: -1.5, z0: -18.5, z1: -11.5 };
export const FORECOURT: Area = { x0: 1.5, x1: 18.5, z0: -58.5, z1: -51.5 };
const inArea = (a: Area, x0: number, x1: number, z0: number, z1: number) =>
  x1 > a.x0 && x0 < a.x1 && z1 > a.z0 && z0 < a.z1;

export type Building = { x: number; z: number; w: number; d: number; h: number; shade: number };
export type Tree = { x: number; z: number; r: number };

const makeBuildings = (): Building[] => {
  const out: Building[] = [];
  const half = STREET / 2;
  for (let i = I_RANGE[0]; i < I_RANGE[1]; i++) {
    for (let j = J_RANGE[0]; j < J_RANGE[1]; j++) {
      const bx0 = i * GRID + half;
      const bx1 = (i + 1) * GRID - half;
      const bz0 = j * GRID + half;
      const bz1 = (j + 1) * GRID - half;
      if (bz1 > CORRIDOR[0] - 0.1 && bz0 < CORRIDOR[1] + 0.1) continue; // Flusskorridor
      if (inArea(PLAZA, bx0, bx1, bz0, bz1) || inArea(FORECOURT, bx0, bx1, bz0, bz1)) continue;

      const layout = Math.floor(random(`layout-${i}-${j}`) * 4);
      const nx = layout === 1 || layout === 3 ? 2 : 1;
      const nz = layout === 2 || layout === 3 ? 2 : 1;
      const gap = 0.6;
      const cw = (bx1 - bx0 - gap * (nx - 1)) / nx;
      const cd = (bz1 - bz0 - gap * (nz - 1)) / nz;
      for (let a = 0; a < nx; a++) {
        for (let b = 0; b < nz; b++) {
          const seed = `${i}-${j}-${a}-${b}`;
          const inset = 0.25 + random(`inset-${seed}`) * 0.35;
          const x0 = bx0 + a * (cw + gap) + inset;
          const x1 = x0 + cw - 2 * inset;
          const z0 = bz0 + b * (cd + gap) + inset;
          const z1 = z0 + cd - 2 * inset;
          const r = random(`h-${seed}`);
          let h = 1.4 + 7.5 * r * r;
          // Häuser an der Route niedrig halten, damit nichts die Linie verdeckt
          const dist = rectDistToRoute(x0, x1, z0, z1);
          if (dist < 12) h = Math.min(h, Math.max(1.0, 0.65 * dist));
          out.push({
            x: (x0 + x1) / 2,
            z: (z0 + z1) / 2,
            w: x1 - x0,
            d: z1 - z0,
            h,
            shade: random(`shade-${seed}`),
          });
        }
      }
    }
  }
  return out;
};

const makeTrees = (): Tree[] => {
  const out: Tree[] = [];
  const half = STREET / 2;
  // Gruppen an den Flussufern
  for (let g = 0; g < 110; g++) {
    const gx = -95 + g * 2.1 + random(`tg-x-${g}`) * 1.5;
    if (random(`tg-skip-${g}`) < 0.3) continue;
    const side = random(`tg-side-${g}`) < 0.5 ? -1 : 1;
    const n = 2 + Math.floor(random(`tg-n-${g}`) * 3);
    for (let k = 0; k < n; k++) {
      const x = gx + (random(`t-x-${g}-${k}`) - 0.5) * 3;
      const off = RIVER_HALF + 1.5 + random(`t-o-${g}-${k}`) * 4;
      const z = riverZ(x) + side * off;
      const nearStreet = Math.abs(x - Math.round(x / GRID) * GRID) < half + 1.2;
      const inCorridor = z > CORRIDOR[0] + 1 && z < CORRIDOR[1] - 1;
      if (nearStreet || !inCorridor) continue;
      out.push({ x, z, r: 0.8 + random(`t-r-${g}-${k}`) * 0.5 });
    }
  }
  return out;
};

export const BUILDINGS = makeBuildings();
export const TREES = makeTrees();

/** Wasserbereich, den eine Nord-Süd-Straße bei x = c quert (für Brückengeländer) */
export const bridgeSpan = (c: number): V2 => {
  let zMin = Infinity;
  let zMax = -Infinity;
  for (let x = c - STREET / 2; x <= c + STREET / 2; x += 0.25) {
    zMin = Math.min(zMin, riverZ(x) - RIVER_HALF);
    zMax = Math.max(zMax, riverZ(x) + RIVER_HALF);
  }
  return [zMin - 0.8, zMax + 0.8];
};
