import { MaterialIcons } from "@expo/vector-icons";
import {
  Camera,
  type CameraRef,
  GeoJSONSource,
  Layer,
  type LngLat,
  type LngLatBounds,
  Map as MapLibreMap,
  Marker,
} from "@maplibre/maplibre-react-native";
import { useEffect, useMemo, useRef } from "react";
import { Text, View } from "react-native";
import type {
  TripMapCoordinate,
  TripMapPoint,
  TripMapPointKind,
  TripMapViewModel,
} from "@/hooks/tripMapModel";
import { config } from "@/http/httpClient/config";
import { colors } from "@/presentation/shared/styles/colors";
import { TripMapUnavailableState } from "../components/TripMapUnavailableState";
import { buildTripRouteGeoJson } from "./tripMapGeoJson";

interface TripNativeMapViewProps {
  readonly viewModel: TripMapViewModel;
}

const routeStrokeColor = "#043DBC";
const mapEdgePadding = {
  top: 180,
  right: 48,
  bottom: 260,
  left: 48,
};

const markerIcons: Record<
  TripMapPointKind,
  "directions-bus" | "school" | "trip-origin" | "location-on"
> = {
  bus: "directions-bus",
  institution: "school",
  start: "trip-origin",
  stop: "location-on",
};

const markerStyles: Record<
  TripMapPointKind,
  { readonly background: string; readonly foreground: string; readonly halo: string }
> = {
  bus: {
    background: colors.blueAccent,
    foreground: "#FFFFFF",
    halo: "rgba(4, 61, 188, 0.18)",
  },
  institution: {
    background: colors.primaryGlow,
    foreground: "#FFFFFF",
    halo: "rgba(59, 130, 246, 0.18)",
  },
  start: {
    background: colors.accent,
    foreground: "#FFFFFF",
    halo: "rgba(245, 165, 36, 0.2)",
  },
  stop: {
    background: colors.stateSuccess,
    foreground: "#FFFFFF",
    halo: "rgba(22, 163, 74, 0.16)",
  },
};

function TripNativeMapView({ viewModel }: TripNativeMapViewProps) {
  const cameraRef = useRef<CameraRef | null>(null);
  const mapCoordinates = useMemo(() => getMapCoordinates(viewModel), [viewModel]);
  const routeGeoJson = useMemo(
    () => buildTripRouteGeoJson(viewModel.routePolylineCoordinates),
    [viewModel.routePolylineCoordinates],
  );
  const initialViewState = useMemo(() => getInitialViewState(mapCoordinates), [mapCoordinates]);

  useEffect(() => {
    const bounds = getBounds(mapCoordinates);

    if (!bounds || !cameraRef.current) {
      return;
    }

    const timeoutId = setTimeout(() => {
      cameraRef.current?.fitBounds(bounds, {
        padding: mapEdgePadding,
        duration: 500,
      });
    }, 300);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [mapCoordinates]);

  if (!config.stadiaMapsStyleUrl) {
    return (
      <TripMapUnavailableState
        title="Mapa indisponível"
        description="Não foi possível carregar o estilo do mapa. Verifique a configuração do ambiente."
      />
    );
  }

  return (
    <View className="flex-1">
      <MapLibreMap mapStyle={config.stadiaMapsStyleUrl} style={{ flex: 1 }}>
        <Camera ref={cameraRef} initialViewState={initialViewState} />

        {routeGeoJson ? (
          <GeoJSONSource id="trip-route" data={routeGeoJson}>
            <Layer
              id="trip-route-line"
              type="line"
              source="trip-route"
              layout={{ "line-cap": "round", "line-join": "round" }}
              paint={{ "line-color": routeStrokeColor, "line-width": 6 }}
            />
          </GeoJSONSource>
        ) : null}

        {viewModel.points.map((point) => (
          <TripMapMarker key={point.id} point={point} />
        ))}
      </MapLibreMap>

      <View
        pointerEvents="none"
        className="absolute right-2 bottom-2 rounded bg-white/90 px-2 py-1 shadow-sm shadow-slate-500"
      >
        <Text className="text-[9px] text-[#334155]">
          © Stadia Maps © OpenMapTiles © OpenStreetMap contributors
        </Text>
      </View>
    </View>
  );
}

function TripMapMarker({ point }: { readonly point: TripMapPoint }) {
  const markerStyle = markerStyles[point.kind];
  const markerSize = point.kind === "bus" ? 42 : 34;
  const iconSize = point.kind === "bus" ? 24 : 20;
  const lngLat: LngLat = [point.coordinate.longitude, point.coordinate.latitude];

  return (
    <Marker id={point.id} lngLat={lngLat}>
      <View className="items-center">
        <View
          className="items-center justify-center rounded-full border-[3px] border-white shadow-sm shadow-slate-500"
          style={{
            backgroundColor: markerStyle.background,
            height: markerSize,
            shadowColor: markerStyle.halo,
            width: markerSize,
          }}
        >
          <MaterialIcons
            name={markerIcons[point.kind]}
            size={iconSize}
            color={markerStyle.foreground}
          />
        </View>
        {point.kind === "bus" ? (
          <View className="mt-1 rounded-full bg-white/95 px-2 py-0.5 shadow-sm shadow-blue-100">
            <Text className="font-bold text-[10px] text-[#043DBC]">Ônibus</Text>
          </View>
        ) : null}
      </View>
    </Marker>
  );
}

function getMapCoordinates(viewModel: TripMapViewModel): TripMapCoordinate[] {
  return [
    ...viewModel.routePolylineCoordinates,
    ...viewModel.points.map((point) => point.coordinate),
  ];
}

function getInitialViewState(coordinates: TripMapCoordinate[]): {
  readonly center: LngLat;
  readonly zoom: number;
} {
  const firstCoordinate = coordinates[0];

  if (!firstCoordinate) {
    return { center: [0, 0], zoom: 3 };
  }

  return {
    center: [firstCoordinate.longitude, firstCoordinate.latitude],
    zoom: 15,
  };
}

function getBounds(coordinates: TripMapCoordinate[]): LngLatBounds | null {
  if (coordinates.length < 2) {
    return null;
  }

  const longitudes = coordinates.map((coordinate) => coordinate.longitude);
  const latitudes = coordinates.map((coordinate) => coordinate.latitude);

  return [
    Math.min(...longitudes),
    Math.min(...latitudes),
    Math.max(...longitudes),
    Math.max(...latitudes),
  ];
}

export { TripNativeMapView };
