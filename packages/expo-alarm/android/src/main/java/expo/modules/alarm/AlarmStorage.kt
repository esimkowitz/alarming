package expo.modules.alarm

import android.content.Context
import android.content.SharedPreferences
import com.google.gson.Gson
import com.google.gson.reflect.TypeToken

/**
 * Persists alarm data to SharedPreferences for retrieval after app restart or device reboot.
 */
class AlarmStorage(context: Context) {
    private val prefs: SharedPreferences = context.getSharedPreferences(
        PREFS_NAME,
        Context.MODE_PRIVATE
    )
    private val gson = Gson()

    companion object {
        private const val PREFS_NAME = "expo_alarm_storage"
        private const val KEY_ALARMS = "scheduled_alarms"
    }

    /**
     * Stored alarm data
     */
    data class StoredAlarm(
        val id: String,
        val hour: Int,
        val minute: Int,
        val repeatDays: List<Int>,
        val label: String?,
        val soundId: String?,
        val snoozeEnabled: Boolean,
        val snoozeDurationMinutes: Int,
        val data: Map<String, Any>?,
        val nextFireTime: Long
    )

    /**
     * Save an alarm to storage
     */
    fun saveAlarm(config: AlarmConfigRecord, nextFireTime: Long) {
        val alarms = getAllAlarmsInternal().toMutableMap()

        alarms[config.id] = StoredAlarm(
            id = config.id,
            hour = config.schedule.hour,
            minute = config.schedule.minute,
            repeatDays = config.schedule.repeatDays,
            label = config.label,
            soundId = config.soundId,
            snoozeEnabled = config.snoozeEnabled ?: true,
            snoozeDurationMinutes = config.snoozeDurationMinutes ?: 10,
            data = config.data,
            nextFireTime = nextFireTime
        )

        saveAlarms(alarms)
    }

    /**
     * Remove an alarm from storage
     */
    fun removeAlarm(id: String) {
        val alarms = getAllAlarmsInternal().toMutableMap()
        alarms.remove(id)
        saveAlarms(alarms)
    }

    /**
     * Get a specific alarm
     */
    fun getAlarm(id: String): StoredAlarm? {
        return getAllAlarmsInternal()[id]
    }

    /**
     * Get all stored alarms
     */
    fun getAllAlarms(): List<StoredAlarm> {
        return getAllAlarmsInternal().values.toList()
    }

    /**
     * Clear all alarms
     */
    fun clearAll() {
        prefs.edit().remove(KEY_ALARMS).apply()
    }

    /**
     * Update the next fire time for an alarm
     */
    fun updateNextFireTime(id: String, nextFireTime: Long) {
        val alarms = getAllAlarmsInternal().toMutableMap()
        alarms[id]?.let { alarm ->
            alarms[id] = alarm.copy(nextFireTime = nextFireTime)
            saveAlarms(alarms)
        }
    }

    private fun getAllAlarmsInternal(): Map<String, StoredAlarm> {
        val json = prefs.getString(KEY_ALARMS, null) ?: return emptyMap()
        return try {
            val type = object : TypeToken<Map<String, StoredAlarm>>() {}.type
            gson.fromJson(json, type)
        } catch (e: Exception) {
            emptyMap()
        }
    }

    private fun saveAlarms(alarms: Map<String, StoredAlarm>) {
        val json = gson.toJson(alarms)
        prefs.edit().putString(KEY_ALARMS, json).apply()
    }
}
