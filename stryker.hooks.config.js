const fullConfig = require("./stryker.config");

module.exports = {
  ...fullConfig,
  mutate: ["src/hooks/useHome.ts", "src/hooks/useTrips.ts", "src/hooks/useUser.ts"],
};
