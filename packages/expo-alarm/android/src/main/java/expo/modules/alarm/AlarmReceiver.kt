package expo.modules.alarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log

/** Called by Android when an alarm is due, the phone has restarted or permission has changed. */
class AlarmReceiver : BroadcastReceiver() {
    companion object {
        private const val TAG = "AlarmReceiver"
        const val ACTION_ALARM_FIRED = "expo.modules.alarm.ALARM_FIRED"
        const val ACTION_SNOOZE_FIRED = "expo.modules.alarm.SNOOZE_FIRED"
        const val ACTION_CHALLENGE_SNOOZE_FIRED = "expo.modules.alarm.CHALLENGE_SNOOZE_FIRED"

        const val EXTRA_ALARM_ID = "alarm_id"
        const val EXTRA_ALARM_LABEL = "alarm_label"
        const val EXTRA_SOUND_ID = "sound_id"
    }

    override fun onReceive(context: Context, intent: Intent) {
        Log.d(TAG, "onReceive: action=${intent.action}")
        when (intent.action) {
            ACTION_ALARM_FIRED, ACTION_SNOOZE_FIRED ->
                ring(context, intent, intent.getStringExtra(EXTRA_ALARM_LABEL) ?: "Alarm")

            ACTION_CHALLENGE_SNOOZE_FIRED -> ring(context, intent, "Complete Challenge")

            Intent.ACTION_BOOT_COMPLETED -> AlarmScheduler(context).rescheduleAllAlarms()

            "android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED" ->
                handlePermissionChanged(context)
        }
    }

    private fun ring(context: Context, intent: Intent, label: String) {
        val alarmId = intent.getStringExtra(EXTRA_ALARM_ID) ?: run {
            Log.e(TAG, "ring: No alarm ID in intent!")
            return
        }
        val soundId = intent.getStringExtra(EXTRA_SOUND_ID)

        Log.d(TAG, "ring: id=$alarmId, label=$label, soundId=$soundId")

        val serviceIntent = Intent(context, AlarmService::class.java).apply {
            action = AlarmService.ACTION_START
            putExtra(EXTRA_ALARM_ID, alarmId)
            putExtra(EXTRA_ALARM_LABEL, label)
            putExtra(EXTRA_SOUND_ID, soundId)
        }
        try {
            AlarmService.start(context, alarmId, serviceIntent)
        } catch (e: Exception) {
            Log.e(TAG, "Failed to start AlarmService", e)
        }

        val scheduler = AlarmScheduler(context)
        if (intent.action == ACTION_ALARM_FIRED) {
            scheduler.alarmFired(alarmId)
        } else {
            scheduler.alarmFiredAgain(alarmId)
        }

        AlarmEventEmitter.emitAlarmFired(alarmId)
        launchApp(context, alarmId)
    }

    private fun launchApp(context: Context, alarmId: String) {
        val launchIntent = Intent(context, AlarmActivity::class.java).apply {
            addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                    Intent.FLAG_ACTIVITY_CLEAR_TOP or
                    Intent.FLAG_ACTIVITY_SINGLE_TOP
            )
            putExtra(EXTRA_ALARM_ID, alarmId)
        }
        try {
            context.startActivity(launchIntent)
        } catch (e: Exception) {
            Log.e(TAG, "launchApp: Failed to start AlarmActivity", e)
        }
    }

    private fun handlePermissionChanged(context: Context) {
        val scheduler = AlarmScheduler(context)
        if (scheduler.getAuthorizationStatus() == "authorized") {
            scheduler.rescheduleAllAlarms()
        }
    }
}
