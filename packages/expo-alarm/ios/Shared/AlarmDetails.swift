import AlarmKit

/// Saved by AlarmKit with each alarm, and read by the Live Activity. This file is also compiled into
/// the widget extension, through a link in targets/widgets.
struct AlarmDetails: AlarmMetadata {
    var alarmId: String
    /// A `Ring`
    var ring: String
    /// Whether its countdown offers to dismiss it early. Nil for alarms set by an older version.
    var canDismiss: Bool?
}
