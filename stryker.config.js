const baseConfig = {
  testRunner: "jest",
  jest: {
    configFile: "jest.config.ts",
  },
  coverageAnalysis: "perTest",
  reporters: ["clear-text", "html", "json"],
  tempDirName: ".stryker-tmp",
  cleanTempDir: true,
  ignorePatterns: ["coverage/**", "reports/**", "android/**", "ios/**", ".stryker-tmp/**"],
  disableBail: true,
  timeoutMS: 10000,
  timeoutFactor: 2,
  concurrency: 2,
  mutator: {
    excludedMutations: ["ArrayDeclaration"],
  },
  thresholds: {
    high: 0,
    low: 0,
    break: null,
  },
};

module.exports = {
  ...baseConfig,
  mutate: [
    "src/core/service/authService.ts",
    "src/core/service/documentService.ts",
    "src/core/service/notificationService.ts",
    "src/core/service/placeService.ts",
    "src/core/service/tripService.ts",
    "src/hooks/useHome.ts",
    "src/hooks/useNotifications.ts",
    "src/hooks/useTrips.ts",
    "src/hooks/useUser.ts",
  ],
};
