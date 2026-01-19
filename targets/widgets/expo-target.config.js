/** @type {import('@bacons/apple-targets/app.plugin').Config} */
module.exports = {
  type: "widget",
  name: "AlarmingWidgets",
  displayName: "Alarming Widgets",
  deploymentTarget: "26.0",
  frameworks: ["SwiftUI", "WidgetKit", "AlarmKit"],
  entitlements: {
    "com.apple.security.application-groups": ["group.app.alarming"],
  },
};
