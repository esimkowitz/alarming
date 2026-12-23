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
        private const val KEY_SNOOZE_PREFIX = "snoozed_until_"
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
        val snoozeDurationMinutes: Int,
        val challengeCount: Int
    ) {
        constructor(config: AlarmConfigRecord) : this(
            id = config.id,
            hour = config.schedule.hour,
            minute = config.schedule.minute,
            repeatDays = config.schedule.repeatDays,
            label = config.label,
            soundId = config.soundId,
            snoozeDurationMinutes = config.snoozeDurationMinutes ?: 10,
            challengeCount = config.challengeCount
        )
    }

    fun saveAlarm(alarm: StoredAlarm) {
        prefs.edit()
            .putString(alarmKey(alarm.id), gson.toJson(alarm))
            .apply()

        updateIndex(alarm.id, add = true)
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

    fun getAllAlarms(): List<StoredAlarm> = getAlarmIds().mapNotNull { id -> getAlarm(id) }

    private fun alarmKey(id: String): String = "$KEY_ALARM_PREFIX$id"

    private fun getAlarmIds(): Set<String> = prefs.getStringSet(KEY_ALARM_INDEX, emptySet()) ?: emptySet()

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

    // MARK: - Snooze

    /** When a snoozed alarm rings again, in milliseconds since 1970. */
    fun getSnoozedUntil(id: String): Long? =
        prefs.getLong("$KEY_SNOOZE_PREFIX$id", 0).takeIf { it > 0 }

    /** Saved at once: without it, a snooze is lost if Android ends the app now. */
    fun setSnoozedUntil(id: String, at: Long?) {
        val key = "$KEY_SNOOZE_PREFIX$id"
        prefs.edit().apply { if (at == null) remove(key) else putLong(key, at) }.commit()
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

    fun getPendingChallengeAlarmId(): String? = prefs.getString(KEY_PENDING_CHALLENGE_ALARM_ID, null)

    /** The sound to ring with again if the challenge takes too long. */
    fun getChallengeSnoozeSoundId(): String? = prefs.getString(KEY_CHALLENGE_SNOOZE_SOUND_ID, null)

    fun clearChallengeState() {
        prefs.edit()
            .remove(KEY_PENDING_CHALLENGE_ALARM_ID)
            .remove(KEY_CHALLENGE_SNOOZE_SOUND_ID)
            .apply()
        Log.d(TAG, "Cleared challenge state")
    }
}
