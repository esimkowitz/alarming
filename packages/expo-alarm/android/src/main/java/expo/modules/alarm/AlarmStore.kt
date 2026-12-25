package expo.modules.alarm

import android.content.Context
import android.util.Log
import com.google.gson.Gson
import com.google.gson.JsonParser
import com.google.gson.reflect.TypeToken
import expo.modules.alarm.core.AlarmRecord
import expo.modules.alarm.core.WakeEvent
import expo.modules.alarm.core.alarmRecordFrom
import expo.modules.alarm.core.toJson

/**
 * Keeps the alarms, and what happened to them until the app has copied it into its database. Android
 * may end the app at any time, so everything is written at once.
 *
 * In storage that can be read before the phone is unlocked for the first time after a restart.
 */
class AlarmStore(context: Context) {
    private val prefs = context.createDeviceProtectedStorageContext()
        .getSharedPreferences("expo_alarm", Context.MODE_PRIVATE)
    private val gson = Gson()

    companion object {
        private const val KEY_ALARMS = "alarms"
        private const val KEY_LOG = "log"
        private const val KEY_VOLUME = "volume_before"
    }

    fun loadAlarms(): List<AlarmRecord> = prefs.getStringSet(KEY_ALARMS, emptySet())!!.mapNotNull {
        try {
            alarmRecordFrom(JsonParser.parseString(it).asJsonObject)
        } catch (e: Exception) {
            // The app sets it again when it is opened
            Log.e("AlarmStore", "Could not read an alarm", e)
            null
        }
    }

    /** Oldest first */
    val log: List<WakeEvent>
        get() = prefs.getString(KEY_LOG, null)
            ?.let { gson.fromJson(it, object : TypeToken<List<WakeEvent>>() {}.type) }
            ?: emptyList()

    fun save(alarms: List<AlarmRecord>, newEvents: List<WakeEvent>) {
        prefs.edit()
            .putStringSet(KEY_ALARMS, alarms.map { it.toJson().toString() }.toSet())
            .apply { if (newEvents.isNotEmpty()) putString(KEY_LOG, gson.toJson(log + newEvents)) }
            .commit()
    }

    fun removeFromLog(ids: Set<String>) {
        prefs.edit().putString(KEY_LOG, gson.toJson(log.filter { it.id !in ids })).commit()
    }

    /** The phone's alarm volume before an alarm raised it, until it is put back. */
    var volumeBefore: Int?
        get() = prefs.getInt(KEY_VOLUME, -1).takeIf { it >= 0 }
        set(value) {
            prefs.edit().putInt(KEY_VOLUME, value ?: -1).commit()
        }
}
