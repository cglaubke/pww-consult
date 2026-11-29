import {random} from 'remotion';
import * as THREE from 'three';

export const COLORS = {
  housing: '#2E2E33',
  metal: '#9A9AA0',
  pcb: '#1F6B3A',
  gold: '#C9A23A',
  glow: '#FF6B1A',
  chip: '#17171A',
  inner: '#141416',
  insulator: '#1E1E21',
};

// Deterministic brushed-metal streak texture (streaks run along U)
const makeBrushed = () => {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#e6e6e6';
  g.fillRect(0, 0, c.width, c.height);
  for (let y = 0; y < c.height; y++) {
    const v = 200 + Math.floor(random(`brush-${y}`) * 55);
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(0, y, c.width, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

export const makeRadialTexture = (inner: number, outer: number) => {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, `rgba(0,0,0,${inner})`);
  grd.addColorStop(0.45, `rgba(0,0,0,${inner * 0.75})`);
  grd.addColorStop(1, `rgba(0,0,0,${outer})`);
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
};

// Mirror materials fade out with distance below the floor
const applyGhost = (m: THREE.MeshStandardMaterial) => {
  m.transparent = true;
  m.depthWrite = false;
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vWorldY;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvWorldY = (modelMatrix * vec4(transformed, 1.0)).y;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vWorldY;')
      .replace(
        '#include <dithering_fragment>',
        '#include <dithering_fragment>\ngl_FragColor.a *= 0.16 * smoothstep(-0.55, 0.0, vWorldY);',
      );
  };
  m.customProgramCacheKey = () => 'ghost';
};

export type MatLib = Record<
  'housing' | 'metal' | 'metalSoft' | 'pcb' | 'gold' | 'glow' | 'chip' | 'inner' | 'insulator',
  THREE.MeshStandardMaterial
>;

const build = (ghost: boolean): MatLib => {
  const brushed = makeBrushed();
  const std = (p: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial(p);
    if (ghost) applyGhost(m);
    return m;
  };
  return {
    housing: std({color: COLORS.housing, roughness: 0.82, metalness: 0.15}),
    metal: std({color: COLORS.metal, roughness: 0.5, metalness: 0.12, map: brushed}),
    metalSoft: std({color: COLORS.metal, roughness: 0.65, metalness: 0.08}),
    pcb: std({color: COLORS.pcb, roughness: 0.85, metalness: 0}),
    gold: std({color: COLORS.gold, roughness: 0.5, metalness: 0.45}),
    glow: std({color: '#000000', emissive: COLORS.glow, emissiveIntensity: 1, roughness: 1, metalness: 0}),
    chip: std({color: COLORS.chip, roughness: 0.9, metalness: 0}),
    inner: std({color: COLORS.inner, roughness: 1, metalness: 0, side: THREE.DoubleSide}),
    insulator: std({color: COLORS.insulator, roughness: 0.95, metalness: 0}),
  };
};

let libs: {normal: MatLib; ghost: MatLib} | null = null;
export const getMaterials = (ghost: boolean) => {
  if (!libs) libs = {normal: build(false), ghost: build(true)};
  return ghost ? libs.ghost : libs.normal;
};
