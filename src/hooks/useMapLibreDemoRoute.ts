import { useEffect, useState } from "react";
import type { RouteCoordinateEntity } from "@/core/entity/routeGeometryEntity";
import { RoutingService } from "@/core/service/routingService";

type MapLibreDemoRouteStatus = "loading" | "osrm" | "fallback";

interface MapLibreDemoRouteState {
  readonly coordinates: RouteCoordinateEntity[];
  readonly status: MapLibreDemoRouteStatus;
}

function useMapLibreDemoRoute(points: RouteCoordinateEntity[]): MapLibreDemoRouteState {
  const [state, setState] = useState<MapLibreDemoRouteState>({
    coordinates: points,
    status: "loading",
  });

  useEffect(() => {
    let isMounted = true;

    setState({ coordinates: points, status: "loading" });

    void RoutingService.calculateRoute(points)
      .then((routeGeometry) => {
        if (!isMounted) {
          return;
        }

        setState({
          coordinates: routeGeometry?.coordinates ?? points,
          status: routeGeometry ? "osrm" : "fallback",
        });
      })
      .catch(() => {
        if (isMounted) {
          setState({ coordinates: points, status: "fallback" });
        }
      });

    return () => {
      isMounted = false;
    };
  }, [points]);

  return state;
}

export type { MapLibreDemoRouteStatus };
export { useMapLibreDemoRoute };
