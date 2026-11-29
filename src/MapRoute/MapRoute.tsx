import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill } from "remotion";
import { PCFShadowMap } from "three";
import { HEIGHT, WIDTH } from "./camera";
import { Overlay, type OverlayProps } from "./Overlay";
import { COLORS, Scene3D } from "./Scene3D";

export type MapRouteProps = OverlayProps;

export const MapRoute: React.FC<MapRouteProps> = (props) => {
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.fog }}>
      <ThreeCanvas
        width={WIDTH}
        height={HEIGHT}
        flat
        shadows={{ enabled: true, type: PCFShadowMap }}
        gl={{ antialias: true }}
        camera={{ fov: 40, near: 1, far: 1200, position: [0, 50, 40] }}
      >
        <Scene3D />
      </ThreeCanvas>
      <Overlay {...props} />
    </AbsoluteFill>
  );
};
