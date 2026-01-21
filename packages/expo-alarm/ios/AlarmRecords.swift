import ExpoModulesCore

/**
 * Record for alarm schedule configuration from JavaScript.
 * Maps to TypeScript AlarmSchedule interface.
 */
struct AlarmScheduleRecord: Record {
    @Field
    var type: String = "relative"

    @Field
    var hour: Int = 0

    @Field
    var minute: Int = 0

    @Field
    var repeatDays: [Int] = []
}

/**
 * Record for alarm configuration from JavaScript.
 * Maps to TypeScript AlarmConfig interface.
 */
struct AlarmConfigRecord: Record {
    @Field
    var id: String = ""

    @Field
    var schedule: AlarmScheduleRecord = AlarmScheduleRecord()

    @Field
    var label: String?

    @Field
    var soundId: String?

    @Field
    var snoozeEnabled: Bool?

    @Field
    var snoozeDurationMinutes: Int?

    @Field
    var maxSnoozes: Int?

    @Field
    var challengeType: String?

    @Field
    var data: [String: Any]?
}
