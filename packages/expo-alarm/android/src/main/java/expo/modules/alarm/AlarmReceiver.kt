package expo.modules.alarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build

/**
 * BroadcastReceiver that handles alarm triggers and device boot.
 */
class AlarmReceiver : BroadcastReceiver() {

    companion object {
        const val ACTION_ALARM_FIRED = "expo.modules.alarm.ALARM_FIRED"

        const val EXTRA_ALARM_ID = "alarm_id"
        const val EXTRA_ALARM_LABEL = "alarm_label"
        const val EXTRA_SOUND_ID = "sound_id"
        const val EXTRA_SNOOZE_ENABLED = "snooze_enabled"
        const val EXTRA_SNOOZE_DURATION = "snooze_duration"
        const val EXTRA_IS_SNOOZE = "is_snooze"
    }

    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            ACTION_ALARM_FIRED -> handleAlarmFired(context, intent)
            Intent.ACTION_BOOT_COMPLETED -> handleBootCompleted(context)
            "android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED" -> {
                // Permission state changed - reschedule alarms if now authorized
                handlePermissionChanged(context)
            }
        }
    }

    private fun handleAlarmFired(context: Context, intent: Intent) {
        val alarmId = intent.getStringExtra(EXTRA_ALARM_ID) ?: return
        val label = intent.getStringExtra(EXTRA_ALARM_LABEL) ?: "Alarm"
        val soundId = intent.getStringExtra(EXTRA_SOUND_ID)
        val isSnooze = intent.getBooleanExtra(EXTRA_IS_SNOOZE, false)

        // Start foreground service for audio playback and notification
        val serviceIntent = Intent(context, AlarmService::class.java).apply {
            action = AlarmService.ACTION_START
            putExtra(EXTRA_ALARM_ID, alarmId)
            putExtra(EXTRA_ALARM_LABEL, label)
            putExtra(EXTRA_SOUND_ID, soundId)
            putExtra(EXTRA_IS_SNOOZE, isSnooze)
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            context.startForegroundService(serviceIntent)
        } else {
            context.startService(serviceIntent)
        }

        // Emit event to JavaScript (if app is running)
        AlarmEventEmitter.emit(
            mapOf(
                "id" to alarmId,
                "firedAt" to System.currentTimeMillis(),
                "isSnooze" to isSnooze,
                "data" to null
            )
        )

        // Launch the app
        launchApp(context, alarmId)
    }

    private fun launchApp(context: Context, alarmId: String) {
        val launchIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)?.apply {
            addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                Intent.FLAG_ACTIVITY_CLEAR_TOP or
                Intent.FLAG_ACTIVITY_SINGLE_TOP
            )
            putExtra(EXTRA_ALARM_ID, alarmId)
            putExtra("alarmRinging", true)
        }

        launchIntent?.let {
            context.startActivity(it)
        }
    }

    private fun handleBootCompleted(context: Context) {
        // Reschedule all alarms after device reboot
        val scheduler = AlarmScheduler(context)
        scheduler.rescheduleAllAlarms()
    }

    private fun handlePermissionChanged(context: Context) {
        val scheduler = AlarmScheduler(context)
        if (scheduler.getAuthorizationStatus() == "authorized") {
            // Permission was granted, reschedule any pending alarms
            scheduler.rescheduleAllAlarms()
        }
    }
}
