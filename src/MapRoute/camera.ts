// Kamera als reine Funktion des Frames. 3D-Szene und HTML-Overlay nutzen dieselbe Rechnung.
import { Easing, interpolate } from "remotion";
import { PerspectiveCamera, Vector3 } from "three";
import { routePointAt, type V2 } from "./city";

export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FOV = 40;
export const PITCH = 55; // Neigung nach unten in Grad

// Zeitplan in Frames (30 fps)
export const ROUTE_START = 6; // 0,2 s
export const ROUTE_END = 48; // 1,6 s
export const PIN_START = 42; // 1,4 s
export const CARD_START = 48; // 1,6 s

const FINAL_TARGET: V2 = [6.5, -11.5];
const FINAL_DISTANCE = 175;
const FINAL_YAW = 22;

export const routeProgress = (frame: number) =>
  interpolate(frame, [ROUTE_START, ROUTE_END], [0, 1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

// Geglätteter Routenkopf, damit die Kamera an Knicken nicht ruckt
const smoothHead = (p: number): V2 => {
  let x = 0;
  let z = 0;
  const n = 12;
  for (let k = 0; k < n; k++) {
    const q = routePointAt(p - k * 0.025);
    x += q[0];
    z += q[1];
  }
  return [x / n, z / n];
};

export type CamState = { target: V2; distance: number; yaw: number };

export const getCamState = (frame: number): CamState => {
  const e = interpolate(frame, [3, 54], [0, 1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const head = smoothHead(routeProgress(frame));
  // Anfangs blickt die Kamera knapp vor den Startpunkt, dann folgt sie dem Kopf
  const follow: V2 = [head[0], head[1] - 3 * (1 - e)];
  const w = Math.pow(e, 1.6);
  const target: V2 = [
    follow[0] + (FINAL_TARGET[0] - follow[0]) * w,
    follow[1] + (FINAL_TARGET[1] - follow[1]) * w,
  ];
  // Halten: ganz langsame Drift
  const drift = interpolate(frame, [54, 150], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const distance = interpolate(e, [0, 1], [46, FINAL_DISTANCE]) - drift * 5;
  const yaw = interpolate(e, [0, 1], [12, FINAL_YAW]) + drift * 1.8;
  return { target, distance, yaw };
};


export const cameraPose = (s: CamState) => {
  const p = (PITCH * Math.PI) / 180;
  const y = (s.yaw * Math.PI) / 180;
  const position = new Vector3(
    s.target[0] - Math.sin(y) * Math.cos(p) * s.distance,
    Math.sin(p) * s.distance,
    s.target[1] + Math.cos(y) * Math.cos(p) * s.distance,
  );
  const lookAt = new Vector3(s.target[0], 0, s.target[1]);
  return { position, lookAt };
};

export const applyCamera = (cam: PerspectiveCamera, s: CamState) => {
  const { position, lookAt } = cameraPose(s);
  cam.fov = FOV;
  cam.near = 1;
  cam.far = 1200;
  cam.position.copy(position);
  cam.up.set(0, 1, 0);
  cam.lookAt(lookAt);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
};

/** Kamera für die Projektion im HTML-Overlay */
export const makeProjector = (frame: number) => {
  const cam = new PerspectiveCamera(FOV, WIDTH / HEIGHT, 1, 1200);
  const state = getCamState(frame);
  applyCamera(cam, state);
  return {
    state,
    project: (x: number, z: number, y = 0): [number, number] => {
      const v = new Vector3(x, y, z).project(cam);
      return [((v.x + 1) / 2) * WIDTH, ((1 - v.y) / 2) * HEIGHT];
    },
  };
};
