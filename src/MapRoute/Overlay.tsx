import { loadFont } from "@remotion/google-fonts/Inter";
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { CARD_START, makeProjector, PIN_START } from "./camera";
import { END, FORECOURT, PLAZA, riverZ, type V2 } from "./city";

const { fontFamily } = loadFont("normal", {
  weights: ["500", "600", "700", "800"],
  subsets: ["latin"],
});

type Projector = ReturnType<typeof makeProjector>;

// --- Homographie: Rechteck (w × h) auf ein beliebiges Viereck abbilden (CSS matrix3d) ---
type M3 = number[];
const adj = (m: M3): M3 => [
  m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4],
  m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5],
  m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3],
];
const mul = (a: M3, b: M3): M3 => {
  const c: M3 = [];
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      let s = 0;
      for (let k = 0; k < 3; k++) s += a[3 * i + k] * b[3 * k + j];
      c[3 * i + j] = s;
    }
  return c;
};
const mulV = (m: M3, v: number[]) => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];
const basis = (p: number[]): M3 => {
  const m = [p[0], p[2], p[4], p[1], p[3], p[5], 1, 1, 1];
  const v = mulV(adj(m), [p[6], p[7], 1]);
  return mul(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]);
};
const quadMatrix = (w: number, h: number, dst: [number, number][]) => {
  const s = basis([0, 0, w, 0, w, h, 0, h]);
  const d = basis(dst.flat());
  const t = mul(d, adj(s)).map((x, _i, arr) => x / arr[8]);
  return `matrix3d(${[t[0], t[3], 0, t[6], t[1], t[4], 0, t[7], 0, 0, 1, 0, t[2], t[5], 0, t[8]].join(",")})`;
};

// Stadtteil-Name flach auf dem Boden
const GroundLabel: React.FC<{
  text: string;
  center: V2;
  boxWidth: number; // Breite in Label-Pixeln
  proj: Projector;
  opacity: number;
}> = ({ text, center, boxWidth, proj, opacity }) => {
  const BOX_H = 150;
  const WORLD_H = 4.2;
  const worldW = (WORLD_H * boxWidth) / BOX_H;
  // Achsen am Bildschirm ausrichten (Yaw der Endeinstellung)
  const yaw = (22 * Math.PI) / 180;
  const R: V2 = [Math.cos(yaw), Math.sin(yaw)];
  const B: V2 = [-Math.sin(yaw), Math.cos(yaw)];
  const corner = (sr: number, sb: number) =>
    proj.project(
      center[0] + R[0] * sr * (worldW / 2) + B[0] * sb * (WORLD_H / 2),
      center[1] + R[1] * sr * (worldW / 2) + B[1] * sb * (WORLD_H / 2),
    );
  const quad = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: boxWidth,
        height: BOX_H,
        transformOrigin: "0 0",
        transform: quadMatrix(boxWidth, BOX_H, quad),
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily,
        fontWeight: 700,
        fontSize: 104,
        letterSpacing: "0.01em",
        color: "#8A8F98",
        whiteSpace: "nowrap",
        opacity,
      }}
    >
      {text}
    </div>
  );
};

const Pin: React.FC<{ x: number; y: number; drop: number; visible: boolean }> = ({ x, y, drop, visible }) => {
  const W = 84;
  const H = 112;
  const offset = interpolate(drop, [0, 1], [-460, 0]);
  const shadowScale = interpolate(drop, [0, 1], [0.3, 1], { extrapolateRight: "clamp" });
  if (!visible) return null;
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: x - 26,
          top: y - 9,
          width: 52,
          height: 18,
          borderRadius: "50%",
          background: "rgba(40, 50, 70, 0.22)",
          filter: "blur(4px)",
          transform: `scale(${shadowScale})`,
        }}
      />
      <svg
        width={W}
        height={H}
        viewBox="0 0 84 112"
        style={{
          position: "absolute",
          left: x - W / 2,
          top: y - H + offset,
          filter: "drop-shadow(0 6px 8px rgba(30, 40, 60, 0.25))",
        }}
      >
        <path
          d="M42 110 C42 110 6 66 6 40 A36 36 0 0 1 78 40 C78 66 42 110 42 110 Z"
          fill="#E5383B"
          stroke="#FFFFFF"
          strokeWidth="3"
        />
        <circle cx="42" cy="40" r="14" fill="#FFFFFF" />
      </svg>
    </>
  );
};

const Sign: React.FC<{ x: number; y: number; text: string; appear: number }> = ({ x, y, text, appear }) => (
  <div
    style={{
      position: "absolute",
      left: x + 54,
      top: y - 104,
      transformOrigin: "0% 50%",
      transform: `scale(${interpolate(appear, [0, 1], [0.6, 1])})`,
      opacity: interpolate(appear, [0, 0.4], [0, 1], { extrapolateRight: "clamp" }),
      background: "#FFFFFF",
      borderRadius: 22,
      padding: "14px 26px",
      boxShadow: "0 10px 26px rgba(30, 40, 60, 0.16)",
      fontFamily,
      fontWeight: 700,
      fontSize: 40,
      color: "#1F2329",
      whiteSpace: "nowrap",
    }}
  >
    {text}
  </div>
);

const InfoCard: React.FC<{ time: string; detail: string; slide: number }> = ({ time, detail, slide }) => (
  <div
    style={{
      position: "absolute",
      left: 60,
      right: 60,
      top: 1190,
      height: 250,
      transform: `translateY(${interpolate(slide, [0, 1], [780, 0])}px)`,
      background: "#FFFFFF",
      borderRadius: 36,
      boxShadow: "0 24px 60px rgba(25, 35, 55, 0.16), 0 4px 12px rgba(25, 35, 55, 0.06)",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "0 48px 0 56px",
      fontFamily,
    }}
  >
    <div>
      <div style={{ fontSize: 104, fontWeight: 800, color: "#16181D", lineHeight: 1 }}>{time}</div>
      <div style={{ fontSize: 40, fontWeight: 500, color: "#8A8F98", marginTop: 18 }}>{detail}</div>
    </div>
    <div
      style={{
        width: 160,
        height: 160,
        borderRadius: "50%",
        background: "#1A73E8",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#FFFFFF",
        fontSize: 50,
        fontWeight: 700,
        boxShadow: "0 10px 24px rgba(26, 115, 232, 0.35)",
      }}
    >
      Los
    </div>
  </div>
);

export type OverlayProps = {
  destination: string;
  time: string;
  distance: string;
  routeType: string;
  districts: [string, string, string];
};

export const Overlay: React.FC<OverlayProps> = ({ destination, time, distance, routeType, districts }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const proj = makeProjector(frame);
  const [ex, ey] = proj.project(END[0], END[1]);

  const drop = spring({ frame: frame - PIN_START, fps, config: { damping: 9, stiffness: 170, mass: 0.7 } });
  const signIn = spring({ frame: frame - (PIN_START + 8), fps, config: { damping: 14, stiffness: 160 } });
  const slide = spring({ frame: frame - CARD_START, fps, config: { damping: 16, stiffness: 120 } });

  const riverX = 3;
  // Namen erst einblenden, wenn die Kamera zurückgezogen hat
  const labelOpacity = interpolate(frame, [30, 42], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <GroundLabel text={districts[0]} center={[(PLAZA.x0 + PLAZA.x1) / 2, (PLAZA.z0 + PLAZA.z1) / 2]} boxWidth={540} proj={proj} opacity={labelOpacity} />
      <GroundLabel text={districts[1]} center={[riverX, riverZ(riverX)]} boxWidth={620} proj={proj} opacity={labelOpacity} />
      <GroundLabel
        text={districts[2]}
        center={[(FORECOURT.x0 + FORECOURT.x1) / 2, (FORECOURT.z0 + FORECOURT.z1) / 2]}
        boxWidth={580}
        proj={proj}
        opacity={labelOpacity}
      />
      <Pin x={ex} y={ey} drop={drop} visible={frame >= PIN_START} />
      <Sign x={ex} y={ey} text={destination} appear={signIn} />
      <InfoCard time={time} detail={`${distance} · ${routeType}`} slide={slide} />
    </AbsoluteFill>
  );
};
