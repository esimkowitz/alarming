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
    @Field var challengeCount: Int?
    /// 0 to 1
    @Field var volume: Double?
    @Field var fadeInSeconds: Int?
    @Field var soundInChallenge: Bool?
    @Field var wakeCheckMinutes: Int?
    @Field var enabled: Bool?
    /// What widgets call it: its name, or what stops it
    @Field var title: String?

    var plan: AlarmPlan {
        AlarmPlan(
            id: id, label: label ?? AlarmPlan.unnamed, hour: schedule.hour, minute: schedule.minute,
            repeatDays: schedule.repeatDays.sorted(), sound: soundId.map { "\($0).wav" } ?? SoundLibrary.fallback,
            snoozeMinutes: snoozeDurationMinutes ?? 10, maxSnoozes: maxSnoozes ?? AlarmPlan.usualSnoozes,
            challengeCount: challengeCount ?? 0,
            volume: Int(((volume ?? 1) * 100).rounded()), fadeInSeconds: fadeInSeconds ?? 0,
            soundInChallenge: soundInChallenge ?? false, wakeCheckMinutes: wakeCheckMinutes ?? 0)
    }

    var entry: BookEntry {
        BookEntry(plan: plan, title: title ?? plan.label, isOn: enabled ?? true)
    }
}

/// Maps to the TypeScript `StreakSnapshot`.
struct StreakRecord: Record {
    @Field var current: Int = 0
    @Field var longest: Int = 0
    @Field var day: String?
    @Field var dayUp: Bool = false

    var streak: Streak { Streak(current: current, longest: longest, day: day, dayUp: dayUp) }
}
