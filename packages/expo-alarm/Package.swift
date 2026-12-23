// swift-tools-version: 6.0
// Only for testing the alarm rules without a simulator: `task test:swift`.
// The app builds these files through ios/ExpoAlarm.podspec.
import PackageDescription

let package = Package(
    name: "ExpoAlarmCore",
    platforms: [.macOS(.v14)],
    targets: [
        .target(name: "ExpoAlarmCore", path: "ios/Core"),
        .testTarget(name: "ExpoAlarmCoreTests", dependencies: ["ExpoAlarmCore"], path: "ios/CoreTests"),
    ]
)
