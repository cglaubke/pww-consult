// Shared, pure frame-based math: part stack, explosion, float, camera, projection.
// Used both by the 3D scene and by the HTML overlay so lines hit the parts exactly.
import {Easing, interpolate, random, spring} from 'remotion';
import * as THREE from 'three';

export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;
export const TOTAL_FRAMES = 150;

// Instagram-safe area
export const SAFE = {x0: 35, x1: 1045, y0: 288, y1: 1470};

export type PartId = 'korb' | 'kapsel' | 'platine' | 'gehaeuse' | 'anschluss';

export type PartDef = {
  id: PartId;
  name: string;
  info: string;
  height: number; // local geometry spans y = 0 .. height
  radius: number; // radius where the label line ends
  anchorY: number; // local y where the label line ends
  assembledY: number; // bottom of part when assembled
};

// Ordered top -> bottom (label numbers 01..05)
export const PARTS: PartDef[] = [
  {id: 'korb', name: 'Schutzkorb', info: 'Edelstahlgitter, Ø 52 mm', height: 1.05, radius: 0.62, anchorY: 0.4, assembledY: 2.42},
  {id: 'kapsel', name: 'Kapsel', info: 'Großmembran, 1 Zoll', height: 0.42, radius: 0.4, anchorY: 0.2, assembledY: 2.67},
  {id: 'platine', name: 'Platine', info: 'FR4, 1,6 mm, vergoldet', height: 0.14, radius: 0.52, anchorY: 0.03, assembledY: 2.24},
  {id: 'gehaeuse', name: 'Gehäuse', info: 'Aluminium, eloxiert, 148 mm', height: 2.0, radius: 0.578, anchorY: 1.15, assembledY: 0.42},
  {id: 'anschluss', name: 'Anschluss', info: 'XLR, 3-polig, Messing', height: 0.42, radius: 0.48, anchorY: 0.2, assembledY: 0},
];

// Gap between exploded parts: 0.27 x mean part height (≤ 0.3 part heights)
const MEAN_H = PARTS.reduce((s, p) => s + p.height, 0) / PARTS.length;
export const GAP = 0.27 * MEAN_H;

// Exploded bottoms, stacked from the bottom part upward
export const EXPLODED_Y: number[] = (() => {
  const out = new Array(PARTS.length).fill(0);
  let y = 0;
  for (let i = PARTS.length - 1; i >= 0; i--) {
    out[i] = y;
    y += PARTS[i].height + GAP;
  }
  return out;
})();

const EXPLODE_START = 12; // 0.4 s
const STAGGER = 3; // 0.1 s
const FLIGHT = 24; // so the last moving part lands at 1.6 s

export const explodeProgress = (frame: number, i: number) =>
  spring({
    frame: frame - EXPLODE_START - i * STAGGER,
    fps: FPS,
    config: {damping: 200},
    durationInFrames: FLIGHT,
  });

export const floatOffset = (frame: number, i: number) => {
  if (i === PARTS.length - 1) return 0; // the bottom part rests on the floor
  const ramp = interpolate(frame, [50, 72], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.sin),
  });
  const phase = random(`float-${i}`) * Math.PI * 2;
  const speed = 0.06 + random(`speed-${i}`) * 0.025;
  return Math.sin(frame * speed + phase) * 0.022 * ramp;
};

export const partBaseY = (frame: number, i: number) => {
  const p = PARTS[i];
  return interpolate(explodeProgress(frame, i), [0, 1], [p.assembledY, EXPLODED_Y[i]]);
};

export const partY = (frame: number, i: number) => partBaseY(frame, i) + floatOffset(frame, i);

// Product spin around its vertical axis (equivalent to the camera orbiting)
export const productRotation = (frame: number) => {
  const orbit = interpolate(frame, [12, 48], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  return -0.5 + frame * 0.0035 + THREE.MathUtils.degToRad(20) * orbit;
};

// ---- Camera ----------------------------------------------------------------
const FOV = 28;
const ELEVATION = THREE.MathUtils.degToRad(17);
const TOP_PX = 478; // top of product, below the title
const PRODUCT_PX = 950; // product + contact shadow height on screen
const CENTER_X = 330; // horizontal screen position of the product axis

const buildCam = (dist: number, targetY: number, ox: number, oy: number) => {
  const cam = new THREE.PerspectiveCamera(FOV, WIDTH / HEIGHT, 0.1, 100);
  cam.position.set(0, targetY + Math.sin(ELEVATION) * dist, Math.cos(ELEVATION) * dist);
  cam.lookAt(0, targetY, 0);
  cam.setViewOffset(WIDTH, HEIGHT, ox, oy, WIDTH, HEIGHT);
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
  return cam;
};

export const project = (cam: THREE.Camera, p: THREE.Vector3) => {
  const v = p.clone().project(cam);
  return {x: ((v.x + 1) / 2) * WIDTH, y: ((1 - v.y) / 2) * HEIGHT};
};

const stackTop = (frame: number) => partBaseY(frame, 0) + PARTS[0].height;

const camCache = new Map<number, THREE.PerspectiveCamera>();

// Camera pulls back so the whole stack always fits between title and caption zone.
export const getCamera = (frame: number) => {
  const cached = camCache.get(frame);
  if (cached) return cached;
  const top = stackTop(frame);
  const targetY = top / 2;
  const topPt = new THREE.Vector3(0, top, -0.2);
  const botPt = new THREE.Vector3(0, -0.02, 0.6);
  const extent = (d: number) => {
    const c = buildCam(d, targetY, 0, 0);
    return project(c, botPt).y - project(c, topPt).y;
  };
  let lo = 1;
  let hi = 60;
  for (let k = 0; k < 40; k++) {
    const mid = (lo + hi) / 2;
    if (extent(mid) > PRODUCT_PX) lo = mid;
    else hi = mid;
  }
  const d = (lo + hi) / 2;
  const c0 = buildCam(d, targetY, 0, 0);
  const oy = project(c0, topPt).y - TOP_PX;
  const ox = WIDTH / 2 - CENTER_X;
  const cam = buildCam(d, targetY, ox, oy);
  camCache.set(frame, cam);
  return cam;
};

// Point on the part's surface (front-right) where its label line ends
const ANCHOR_ANGLE = THREE.MathUtils.degToRad(28);
export const anchorWorld = (frame: number, i: number) => {
  const p = PARTS[i];
  return new THREE.Vector3(
    Math.cos(ANCHOR_ANGLE) * p.radius,
    partY(frame, i) + p.anchorY,
    Math.sin(ANCHOR_ANGLE) * p.radius,
  );
};

export const anchorScreen = (frame: number, i: number) =>
  project(getCamera(frame), anchorWorld(frame, i));

// ---- Labels: fixed end positions -------------------------------------------
export const LABEL_X = 640;
export const LABEL_MIN_SPACING = 132;
export const LABEL_BLOCK_TOP = 30; // block extends this far above its line y
export const LABEL_BLOCK_BOTTOM = 62; // and this far below

export const LABEL_Y: number[] = (() => {
  const ys = PARTS.map((_, i) => anchorScreen(60, i).y);
  // enforce spacing top -> bottom, then pull back up if we ran past the safe area
  for (let i = 1; i < ys.length; i++) ys[i] = Math.max(ys[i], ys[i - 1] + LABEL_MIN_SPACING);
  const maxY = SAFE.y1 - LABEL_BLOCK_BOTTOM - 10;
  if (ys[ys.length - 1] > maxY) {
    ys[ys.length - 1] = maxY;
    for (let i = ys.length - 2; i >= 0; i--) ys[i] = Math.min(ys[i], ys[i + 1] - LABEL_MIN_SPACING);
  }
  const minY = SAFE.y0 + 200 + LABEL_BLOCK_TOP; // stay below the title block
  if (ys[0] < minY) {
    ys[0] = minY;
    for (let i = 1; i < ys.length; i++) ys[i] = Math.max(ys[i], ys[i - 1] + LABEL_MIN_SPACING);
  }
  return ys;
})();

export const LABEL_START = (i: number) => 27 + i * 5.5; // 0.9 s .. ~1.6 s
export const LINE_FRAMES = 5;
export const TEXT_FRAMES = 6;
