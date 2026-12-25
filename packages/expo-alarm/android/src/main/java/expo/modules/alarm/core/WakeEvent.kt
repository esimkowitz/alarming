package expo.modules.alarm.core

/** One thing that happened to an alarm. The same as `WakeEvent.swift`, which explains the kinds. */
data class WakeEvent(
    val id: String,
    val morning: String,
    val alarmId: String,
    val label: String,
    val kind: Kind,
    val at: Long,
    val utcOffsetMinutes: Int,
    val number: Int?,
    val details: String?
) {
    @Suppress("EnumEntryName") // The names are saved, and JavaScript reads them
    enum class Kind {
        rang,
        snoozed,
        stopped,
        solved,
        up,
        awake,
        missed,
        switchedOff
    }

    fun toMap(): Map<String, Any?> = mapOf(
        "id" to id,
        "morning" to morning,
        "alarmId" to alarmId,
        "label" to label,
        "kind" to kind.name,
        "at" to at.toDouble(),
        "utcOffsetMinutes" to utcOffsetMinutes,
        "number" to number,
        "details" to details
    )
}
