package expo.modules.alarm

import android.app.AlarmManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import expo.modules.alarm.core.Slot

/** Passes on to `AlarmEngine` what Android and the notification say. */
class AlarmReceiver : BroadcastReceiver() {
    companion object {
        const val ACTION_STOP = "STOP"
        const val ACTION_SNOOZE = "SNOOZE"

        /** @param action - One of the above, or the name of the slot that is due */
        fun intent(context: Context, action: String, alarmId: String): Intent =
            Intent(context, AlarmReceiver::class.java).setAction(action).setData(alarmUri(alarmId))
    }

    override fun onReceive(context: Context, intent: Intent) {
        val engine = AlarmEngine.get(context)
        val action = intent.action
        val id = intent.data?.schemeSpecificPart
        try {
            when (action) {
                // After a restart, both before and after the phone is unlocked for the first time
                Intent.ACTION_LOCKED_BOOT_COMPLETED,
                Intent.ACTION_BOOT_COMPLETED,
                Intent.ACTION_MY_PACKAGE_REPLACED,
                Intent.ACTION_TIME_CHANGED,
                Intent.ACTION_TIMEZONE_CHANGED,
                AlarmManager.ACTION_SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED ->
                    if (engine.isAllowed) engine.restore()

                ACTION_STOP -> id?.let(engine::stop)

                ACTION_SNOOZE -> id?.let(engine::snooze)

                else -> {
                    val slot = Slot.entries.find { it.name == action }
                    if (slot != null && id != null) engine.due(id, slot)
                }
            }
        } catch (e: Exception) {
            Log.e("AlarmReceiver", "Could not handle $action", e)
        }
    }
}
