import ExpoModulesCore

/// Maps to the TypeScript `AlarmSchedule`.
struct AlarmScheduleRecord: Record {
    @Field var hour: Int = 0
    @Field var minute: Int = 0
    @Field var repeatDays: [Int] = []
}

/// Maps to the TypeScript `AlarmConfig`.
struct AlarmConfigRecord: Record {
    @Field var id: String = ""
    @Field var schedule: AlarmScheduleRecord = AlarmScheduleRecord()
    @Field var label: String?
    @Field var soundId: String?
    @Field var snoozeDurationMinutes: Int?
    @Field var maxSnoozes: Int?
    @Field var challengeType: String?
    /// 0 to 1
    @Field var volume: Double?
    @Field var fadeInSeconds: Int?
    @Field var soundInChallenge: Bool?
    @Field var wakeCheckMinutes: Int?

    var plan: AlarmPlan {
        AlarmPlan(
            id: id, label: label ?? "Alarm", hour: schedule.hour, minute: schedule.minute,
            repeatDays: schedule.repeatDays.sorted(), sound: "\(soundId ?? "bell").wav",
            snoozeMinutes: snoozeDurationMinutes ?? 10, maxSnoozes: maxSnoozes ?? 3,
            hasChallenge: challengeType.map { $0 != "none" } ?? false,
            volume: Int(((volume ?? 1) * 100).rounded()), fadeInSeconds: fadeInSeconds ?? 0,
            soundInChallenge: soundInChallenge ?? false, wakeCheckMinutes: wakeCheckMinutes ?? 0)
    }
}
