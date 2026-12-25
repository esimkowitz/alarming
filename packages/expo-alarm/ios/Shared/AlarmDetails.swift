import AlarmKit

/// Saved by AlarmKit with each alarm, and read by the Live Activity. This file is also compiled into
/// the widget extension, through a link in targets/widgets.
struct AlarmDetails: AlarmMetadata {
    var alarmId: String
    /// A `Ring`
    var ring: String
}
