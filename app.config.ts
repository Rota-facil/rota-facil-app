import type { ConfigContext, ExpoConfig } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => {
  return {
    ...config,
    name: config.name ?? "rota-facil",
    slug: config.slug ?? "rota-facil",
    scheme: "rotafacil",
  };
};
