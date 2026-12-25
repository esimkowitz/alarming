package expo.modules.alarm

import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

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
    var label: String? = null

    @Field
    var soundId: String? = null

    @Field
    var snoozeDurationMinutes: Int? = null

    @Field
    var challengeCount: Int = 0
}
