import { MaterialIcons } from "@expo/vector-icons";
import {
  Camera,
  type CameraRef,
  GeoJSONSource,
  Layer,
  type LngLat,
  Map as MapLibreMap,
  Marker,
} from "@maplibre/maplibre-react-native";
import { useEffect, useMemo, useRef } from "react";
import { Text, View } from "react-native";
import type { TripMapCoordinate } from "@/hooks/tripMapModel";
import { useMapLibreDemoRoute } from "@/hooks/useMapLibreDemoRoute";
import { config } from "@/http/httpClient/config";
import { buildTripRouteGeoJson } from "@/presentation/shared/components/templates/tripMapTemplate/nativeMap/tripMapGeoJson";

const demoCoordinates: TripMapCoordinate[] = [
  { latitude: -3.7319, longitude: -38.5267 },
  { latitude: -3.7325, longitude: -38.5274 },
  { latitude: -3.7342, longitude: -38.5291 },
  { latitude: -3.7354, longitude: -38.5312 },
];

function MapLibreDemoMap() {
  const cameraRef = useRef<CameraRef | null>(null);
  const demoRoute = useMapLibreDemoRoute(demoCoordinates);
  const routeGeoJson = useMemo(
    () => buildTripRouteGeoJson(demoRoute.coordinates),
    [demoRoute.coordinates],
  );

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      cameraRef.current?.fitBounds([-38.5312, -3.7354, -38.5267, -3.7319], {
        padding: { top: 120, right: 48, bottom: 160, left: 48 },
        duration: 500,
      });
    }, 300);

    return () => clearTimeout(timeoutId);
  }, []);

  return (
    <View className="flex-1">
      <MapLibreMap mapStyle={config.stadiaMapsStyleUrl} style={{ flex: 1 }}>
        <Camera
          ref={cameraRef}
          initialViewState={{
            center: [demoCoordinates[0].longitude, demoCoordinates[0].latitude],
            zoom: 15,
          }}
        />

        {routeGeoJson ? (
          <GeoJSONSource id="maplibre-demo-route" data={routeGeoJson}>
            <Layer
              id="maplibre-demo-route-line"
              type="line"
              source="maplibre-demo-route"
              layout={{ "line-cap": "round", "line-join": "round" }}
              paint={{ "line-color": "#043DBC", "line-width": 6 }}
            />
          </GeoJSONSource>
        ) : null}

        {demoCoordinates.map((coordinate, index) => (
          <Marker
            key={`${coordinate.latitude}-${coordinate.longitude}`}
            id={`maplibre-demo-marker-${index}`}
            lngLat={[coordinate.longitude, coordinate.latitude] as LngLat}
          >
            <View className="h-9 w-9 items-center justify-center rounded-full border-[3px] border-white bg-[#0D6BEE] shadow-sm shadow-slate-500">
              <MaterialIcons
                name={index === 0 ? "trip-origin" : "location-on"}
                size={20}
                color="#FFFFFF"
              />
            </View>
          </Marker>
        ))}

        <Marker id="maplibre-demo-bus" lngLat={[-38.5288, -3.7335]}>
          <View className="items-center">
            <View className="h-[42px] w-[42px] items-center justify-center rounded-full border-[3px] border-white bg-[#043DBC] shadow-sm shadow-slate-500">
              <MaterialIcons name="directions-bus" size={24} color="#FFFFFF" />
            </View>
            <View className="mt-1 rounded-full bg-white/95 px-2 py-0.5 shadow-sm shadow-blue-100">
              <Text className="font-bold text-[10px] text-[#043DBC]">Ônibus demo</Text>
            </View>
          </View>
        </Marker>
      </MapLibreMap>

      <View
        pointerEvents="none"
        className="absolute right-2 bottom-2 rounded bg-white/90 px-2 py-1 shadow-sm shadow-slate-500"
      >
        <Text className="text-[9px] text-[#334155]">
          {demoRoute.status === "loading"
            ? "Calculando rota com OSRM..."
            : demoRoute.status === "osrm"
              ? "Rota calculada pelo OSRM"
              : "OSRM indisponível · linha dos pontos"}
        </Text>
        <Text className="text-[9px] text-[#334155]">
          © Stadia Maps © OpenMapTiles © OpenStreetMap contributors
        </Text>
      </View>
    </View>
  );
}

export { MapLibreDemoMap };
