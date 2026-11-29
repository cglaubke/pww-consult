import "./index.css";
import { Composition } from "remotion";
import { MapRoute, type MapRouteProps } from "./MapRoute/MapRoute";

const defaultProps: MapRouteProps = {
  destination: "Studio",
  time: "12 Min",
  distance: "4,2 km",
  routeType: "Schnellste Route",
  districts: ["Altstadt", "Uferviertel", "Nordstadt"],
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="KartenRoute"
      component={MapRoute}
      durationInFrames={150}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={defaultProps}
    />
  );
};
