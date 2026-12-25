package expo.modules.alarm

import android.content.Context
import com.google.gson.Gson
import com.google.gson.reflect.TypeToken
import java.util.TimeZone
import java.util.UUID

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

/**
 * What happened to the alarms, until the app has copied it into its database. The app may be closed
 * when an alarm rings, and Android may end this process at any time, so all of it is saved at once.
 *
 * Knows nothing about how alarms are set, so that another engine can use it as it is.
 */
class WakeLog(context: Context) {
    private val prefs = context.getSharedPreferences("expo_alarm_wake_log", Context.MODE_PRIVATE)
    private val gson = Gson()

    companion object {
        private const val KEY_EVENTS = "events"
        private const val KEY_MORNING_PREFIX = "morning_"

        /** The receiver, the service and JavaScript all write, on different threads */
        private val lock = Any()
    }

    /** An alarm that rang and is not over yet */
    private data class Morning(val id: String, val label: String, val solved: Int)

    val events: List<WakeEvent>
        get() = synchronized(lock) {
            val json = prefs.getString(KEY_EVENTS, null) ?: return emptyList()
            gson.fromJson(json, object : TypeToken<List<WakeEvent>>() {}.type)
        }

    fun remove(ids: Collection<String>) = synchronized(lock) {
        prefs.edit().putString(KEY_EVENTS, gson.toJson(events.filter { it.id !in ids })).commit()
    }

    fun isOpen(alarmId: String): Boolean = synchronized(lock) { morning(alarmId) != null }

    /** An alarm rings at its time. If the last morning is still open, nobody ever answered it. */
    fun begin(alarmId: String, label: String) = synchronized(lock) {
        end(alarmId, WakeEvent.Kind.missed)
        val morning = Morning(UUID.randomUUID().toString(), label, solved = 0)
        save(alarmId, morning, event(alarmId, morning, WakeEvent.Kind.rang))
    }

    /** Nothing without a morning: a second press on a button that has done its work. */
    fun add(alarmId: String, kind: WakeEvent.Kind) = synchronized(lock) {
        val morning = morning(alarmId) ?: return@synchronized
        save(alarmId, morning, event(alarmId, morning, kind))
    }

    /**
     * One challenge is finished.
     *
     * @param number - Counting from 0. Each counts once, also if the app was restarted in the middle
     *   and starts again with the first.
     */
    fun solve(alarmId: String, number: Int, details: String?) = synchronized(lock) {
        val morning = morning(alarmId) ?: return@synchronized
        if (number != morning.solved) return@synchronized
        save(
            alarmId,
            morning.copy(solved = number + 1),
            event(alarmId, morning, WakeEvent.Kind.solved, number, details)
        )
    }

    fun end(alarmId: String, kind: WakeEvent.Kind) = synchronized(lock) {
        val morning = morning(alarmId) ?: return@synchronized
        save(alarmId, null, event(alarmId, morning, kind))
    }

    private fun morning(alarmId: String): Morning? = prefs.getString(KEY_MORNING_PREFIX + alarmId, null)
        ?.let { gson.fromJson(it, Morning::class.java) }

    private fun event(
        alarmId: String,
        morning: Morning,
        kind: WakeEvent.Kind,
        number: Int? = null,
        details: String? = null
    ): WakeEvent {
        val now = System.currentTimeMillis()
        return WakeEvent(
            id = UUID.randomUUID().toString(),
            morning = morning.id,
            alarmId = alarmId,
            label = morning.label,
            kind = kind,
            at = now,
            utcOffsetMinutes = TimeZone.getDefault().getOffset(now) / 60_000,
            number = number,
            details = details
        )
    }

    private fun save(alarmId: String, morning: Morning?, event: WakeEvent) {
        val key = KEY_MORNING_PREFIX + alarmId
        prefs.edit()
            .putString(KEY_EVENTS, gson.toJson(events + event))
            .apply { if (morning == null) remove(key) else putString(key, gson.toJson(morning)) }
            .commit()
        AlarmEventEmitter.emitWakeLogChange()
    }
}
