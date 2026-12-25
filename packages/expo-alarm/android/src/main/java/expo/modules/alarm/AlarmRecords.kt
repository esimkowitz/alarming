package expo.modules.alarm

import expo.modules.alarm.core.AlarmPlan
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import kotlin.math.roundToInt

/** Maps to the TypeScript `AlarmSchedule`. */
class AlarmScheduleRecord : Record {
    @Field
    var hour: Int = 0

    @Field
    var minute: Int = 0

    @Field
    var repeatDays: List<Int> = emptyList()
}

/** Maps to the TypeScript `AlarmConfig`. */
class AlarmConfigRecord : Record {
    @Field
    var id: String = ""

    @Field
    var schedule: AlarmScheduleRecord = AlarmScheduleRecord()

    @Field
    var label: String = "Alarm"

    @Field
    var soundId: String = "argon"

    @Field
    var snoozeDurationMinutes: Int = 10

    @Field
    var maxSnoozes: Int = 0

    @Field
    var challengeCount: Int = 0

    @Field
    var volume: Double = 1.0

    @Field
    var fadeInSeconds: Int = 0

    @Field
    var soundInChallenge: Boolean = false

    @Field
    var wakeCheckMinutes: Int = 0

    val plan
        get() = AlarmPlan(
            id = id,
            label = label,
            hour = schedule.hour,
            minute = schedule.minute,
            repeatDays = schedule.repeatDays.toSet(),
            sound = soundId,
            snoozeMinutes = snoozeDurationMinutes,
            maxSnoozes = maxSnoozes,
            challengeCount = challengeCount,
            volume = (volume * 100).roundToInt(),
            fadeInSeconds = fadeInSeconds,
            soundInChallenge = soundInChallenge,
            wakeCheckMinutes = wakeCheckMinutes
        )
}
