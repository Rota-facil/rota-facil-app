const fullConfig = require("./stryker.config");

module.exports = {
  ...fullConfig,
  mutate: [
    "src/core/service/authService.ts",
    "src/core/service/notificationService.ts",
    "src/hooks/useNotifications.ts",
  ],
};
