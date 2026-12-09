/**
 * Configuração central de ambiente.
 */
export const config = {
  apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL,
  osrmBaseUrl: process.env.EXPO_PUBLIC_OSRM_BASE_URL ?? "https://router.project-osrm.org",
  stadiaMapsStyleUrl: buildStadiaMapsStyleUrl(),
} as const;

function buildStadiaMapsStyleUrl(): string {
  const apiKey = process.env.EXPO_PUBLIC_STADIA_MAPS_API_KEY;

  return apiKey
    ? `https://tiles.stadiamaps.com/styles/alidade_smooth.json?api_key=${encodeURIComponent(apiKey)}`
    : "";
}
