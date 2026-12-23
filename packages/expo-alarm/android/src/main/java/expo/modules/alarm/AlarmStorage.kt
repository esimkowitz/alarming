package expo.modules.alarm

import android.content.Context
import android.content.SharedPreferences
import android.util.Log
import com.google.gson.Gson

/**
 * Keeps the alarms that are set, because Android forgets them when the phone restarts. Each has a key
 * of its own, and an index lists their IDs.
 */
class AlarmStorage(context: Context) {
    private val prefs: SharedPreferences = context.getSharedPreferences(
        PREFS_NAME,
        Context.MODE_PRIVATE
    )
    private val gson = Gson()

    companion object {
        private const val TAG = "AlarmStorage"
        private const val PREFS_NAME = "expo_alarm_storage"
        private const val KEY_ALARM_INDEX = "alarm_index"
        private const val KEY_ALARM_PREFIX = "alarm_"
        private const val KEY_PENDING_CHALLENGE_ALARM_ID = "pending_challenge_alarm_id"
        private const val KEY_CHALLENGE_SNOOZE_SOUND_ID = "challenge_snooze_sound_id"
    }

    data class StoredAlarm(
        val id: String,
        val hour: Int,
        val minute: Int,
        val repeatDays: List<Int>,
        val label: String?,
        val soundId: String?,
        val snoozeDurationMinutes: Int
    ) {
        fun toConfig() = AlarmConfigRecord().also {
            it.id = id
            it.schedule = AlarmScheduleRecord().also { schedule ->
                schedule.hour = hour
                schedule.minute = minute
                schedule.repeatDays = repeatDays
            }
            it.label = label
            it.soundId = soundId
            it.snoozeDurationMinutes = snoozeDurationMinutes
        }
    }

    fun saveAlarm(config: AlarmConfigRecord) {
        val alarm = StoredAlarm(
            id = config.id,
            hour = config.schedule.hour,
            minute = config.schedule.minute,
            repeatDays = config.schedule.repeatDays,
            label = config.label,
            soundId = config.soundId,
            snoozeDurationMinutes = config.snoozeDurationMinutes ?: 10
        )

        prefs.edit()
            .putString(alarmKey(config.id), gson.toJson(alarm))
            .apply()

        updateIndex(config.id, add = true)
    }

    fun removeAlarm(id: String) {
        prefs.edit()
            .remove(alarmKey(id))
            .apply()

        updateIndex(id, add = false)
    }

    fun getAlarm(id: String): StoredAlarm? {
        val json = prefs.getString(alarmKey(id), null) ?: return null
        return try {
            gson.fromJson(json, StoredAlarm::class.java)
        } catch (e: Exception) {
            Log.e(TAG, "Failed to parse alarm $id", e)
            null
        }
    }

    fun getAllAlarms(): List<StoredAlarm> {
        return getAlarmIds().mapNotNull { id -> getAlarm(id) }
    }

    private fun alarmKey(id: String): String = "$KEY_ALARM_PREFIX$id"

    private fun getAlarmIds(): Set<String> {
        return prefs.getStringSet(KEY_ALARM_INDEX, emptySet()) ?: emptySet()
    }

    private fun updateIndex(id: String, add: Boolean) {
        val currentIds = getAlarmIds().toMutableSet()
        if (add) {
            currentIds.add(id)
        } else {
            currentIds.remove(id)
        }
        prefs.edit()
            .putStringSet(KEY_ALARM_INDEX, currentIds)
            .apply()
    }

    // MARK: - Challenge

    /** Stop was pressed on an alarm with a challenge, which is not finished yet. */
    fun setPendingChallenge(alarmId: String, soundId: String?) {
        prefs.edit()
            .putString(KEY_PENDING_CHALLENGE_ALARM_ID, alarmId)
            .putString(KEY_CHALLENGE_SNOOZE_SOUND_ID, soundId)
            .apply()
        Log.d(TAG, "Set pending challenge for alarm: $alarmId")
    }

    fun getPendingChallengeAlarmId(): String? {
        return prefs.getString(KEY_PENDING_CHALLENGE_ALARM_ID, null)
    }

    /** The sound to ring with again if the challenge takes too long. */
    fun getChallengeSnoozeSoundId(): String? {
        return prefs.getString(KEY_CHALLENGE_SNOOZE_SOUND_ID, null)
    }

    fun clearChallengeState() {
        prefs.edit()
            .remove(KEY_PENDING_CHALLENGE_ALARM_ID)
            .remove(KEY_CHALLENGE_SNOOZE_SOUND_ID)
            .apply()
        Log.d(TAG, "Cleared challenge state")
    }
}
