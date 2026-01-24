package expo.modules.alarm

import android.content.Context
import android.content.SharedPreferences
import android.util.Log
import com.google.gson.Gson
import com.google.gson.reflect.TypeToken

/**
 * Persists alarm data to SharedPreferences for retrieval after app restart or device reboot.
 *
 * Uses per-alarm keys for O(1) read/write operations instead of serializing all alarms as a single
 * JSON blob. An index set tracks which alarm IDs are stored.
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
        // Legacy key for migration
        private const val KEY_ALARMS_LEGACY = "scheduled_alarms"
        // Challenge state keys
        private const val KEY_PENDING_CHALLENGE_ALARM_ID = "pending_challenge_alarm_id"
        private const val KEY_CHALLENGE_START_TIME = "challenge_start_time"
        private const val KEY_CHALLENGE_SNOOZE_SOUND_ID = "challenge_snooze_sound_id"
    }

    init {
        // Migrate from legacy single-blob format if needed
        migrateFromLegacyFormat()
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
     * Save an alarm to storage - O(1) operation
     */
    fun saveAlarm(config: AlarmConfigRecord, nextFireTime: Long) {
        val alarm = StoredAlarm(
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

        prefs.edit()
            .putString(alarmKey(config.id), gson.toJson(alarm))
            .apply()

        updateIndex(config.id, add = true)
    }

    /**
     * Remove an alarm from storage - O(1) operation
     */
    fun removeAlarm(id: String) {
        prefs.edit()
            .remove(alarmKey(id))
            .apply()

        updateIndex(id, add = false)
    }

    /**
     * Get a specific alarm - O(1) operation
     */
    fun getAlarm(id: String): StoredAlarm? {
        val json = prefs.getString(alarmKey(id), null) ?: return null
        return try {
            gson.fromJson(json, StoredAlarm::class.java)
        } catch (e: Exception) {
            Log.e(TAG, "Failed to parse alarm $id", e)
            null
        }
    }

    /**
     * Get all stored alarms - O(n) but only deserializes each alarm once
     */
    fun getAllAlarms(): List<StoredAlarm> {
        return getAlarmIds().mapNotNull { id -> getAlarm(id) }
    }

    /**
     * Clear all alarms
     */
    fun clearAll() {
        val editor = prefs.edit()

        // Remove all individual alarm keys
        getAlarmIds().forEach { id ->
            editor.remove(alarmKey(id))
        }

        // Clear the index
        editor.remove(KEY_ALARM_INDEX)
        editor.apply()
    }

    /**
     * Update the next fire time for an alarm - O(1) operation
     */
    fun updateNextFireTime(id: String, nextFireTime: Long) {
        getAlarm(id)?.let { alarm ->
            val updated = alarm.copy(nextFireTime = nextFireTime)
            prefs.edit()
                .putString(alarmKey(id), gson.toJson(updated))
                .apply()
        }
    }

    /**
     * Get the key for storing an individual alarm
     */
    private fun alarmKey(id: String): String = "$KEY_ALARM_PREFIX$id"

    /**
     * Get the set of all stored alarm IDs
     */
    private fun getAlarmIds(): Set<String> {
        return prefs.getStringSet(KEY_ALARM_INDEX, emptySet()) ?: emptySet()
    }

    /**
     * Update the alarm index (add or remove an ID)
     */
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

    // ============================================================================
    // Challenge State Management
    // ============================================================================

    /**
     * Store pending challenge state when user taps Stop on an alarm with a challenge.
     * This allows the app to retrieve which alarm is waiting for challenge completion.
     */
    fun setPendingChallenge(alarmId: String, soundId: String?) {
        prefs.edit()
            .putString(KEY_PENDING_CHALLENGE_ALARM_ID, alarmId)
            .putLong(KEY_CHALLENGE_START_TIME, System.currentTimeMillis())
            .putString(KEY_CHALLENGE_SNOOZE_SOUND_ID, soundId)
            .apply()
        Log.d(TAG, "Set pending challenge for alarm: $alarmId")
    }

    /**
     * Get the ID of the alarm waiting for challenge completion, or null if none.
     */
    fun getPendingChallengeAlarmId(): String? {
        return prefs.getString(KEY_PENDING_CHALLENGE_ALARM_ID, null)
    }

    /**
     * Get the timestamp when the challenge started (milliseconds since epoch), or null if none.
     */
    fun getChallengeStartTime(): Long? {
        val time = prefs.getLong(KEY_CHALLENGE_START_TIME, -1L)
        return if (time == -1L) null else time
    }

    /**
     * Get the sound ID to use when re-ringing for challenge timeout.
     */
    fun getChallengeSnoozeSoundId(): String? {
        return prefs.getString(KEY_CHALLENGE_SNOOZE_SOUND_ID, null)
    }

    /**
     * Clear all pending challenge state (called after challenge is completed or dismissed).
     */
    fun clearChallengeState() {
        prefs.edit()
            .remove(KEY_PENDING_CHALLENGE_ALARM_ID)
            .remove(KEY_CHALLENGE_START_TIME)
            .remove(KEY_CHALLENGE_SNOOZE_SOUND_ID)
            .apply()
        Log.d(TAG, "Cleared challenge state")
    }

    // ============================================================================
    // Legacy Migration
    // ============================================================================

    /**
     * Migrate from the legacy single-JSON-blob format to per-alarm keys.
     * This runs once on first access after the upgrade.
     */
    private fun migrateFromLegacyFormat() {
        val legacyJson = prefs.getString(KEY_ALARMS_LEGACY, null) ?: return

        Log.i(TAG, "Migrating from legacy alarm storage format...")

        try {
            val type = object : TypeToken<Map<String, StoredAlarm>>() {}.type
            val legacyAlarms: Map<String, StoredAlarm> = gson.fromJson(legacyJson, type)

            val editor = prefs.edit()
            val newIndex = mutableSetOf<String>()

            // Write each alarm to its own key
            legacyAlarms.forEach { (id, alarm) ->
                editor.putString(alarmKey(id), gson.toJson(alarm))
                newIndex.add(id)
            }

            // Write the new index
            editor.putStringSet(KEY_ALARM_INDEX, newIndex)

            // Remove the legacy key
            editor.remove(KEY_ALARMS_LEGACY)

            editor.apply()

            Log.i(TAG, "Successfully migrated ${legacyAlarms.size} alarms to per-key storage")
        } catch (e: Exception) {
            Log.e(TAG, "Failed to migrate legacy alarm format", e)
            // Don't remove the legacy key if migration failed - better to have duplicates than lose data
        }
    }
}
