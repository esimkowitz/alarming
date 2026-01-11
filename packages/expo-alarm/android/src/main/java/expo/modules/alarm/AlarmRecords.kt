package expo.modules.alarm

import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

/**
 * Record for alarm schedule configuration from JavaScript
 */
class AlarmScheduleRecord : Record {
    @Field
    var type: String = "relative"

    @Field
    var hour: Int = 0

    @Field
    var minute: Int = 0

    @Field
    var repeatDays: List<Int> = emptyList()
}

/**
 * Record for alarm configuration from JavaScript
 */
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
    var snoozeEnabled: Boolean? = null

    @Field
    var snoozeDurationMinutes: Int? = null

    @Field
    var data: Map<String, Any>? = null
}
