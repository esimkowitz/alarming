package expo.modules.alarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.util.Log

/**
 * BroadcastReceiver that handles alarm triggers and device boot.
 */
class AlarmReceiver : BroadcastReceiver() {
    companion object {
        private const val TAG = "AlarmReceiver"
        const val ACTION_ALARM_FIRED = "expo.modules.alarm.ALARM_FIRED"
        const val ACTION_CHALLENGE_SNOOZE_FIRED = "expo.modules.alarm.CHALLENGE_SNOOZE_FIRED"

        const val EXTRA_ALARM_ID = "alarm_id"
        const val EXTRA_ALARM_LABEL = "alarm_label"
        const val EXTRA_SOUND_ID = "sound_id"
        const val EXTRA_SNOOZE_ENABLED = "snooze_enabled"
        const val EXTRA_SNOOZE_DURATION = "snooze_duration"
        const val EXTRA_IS_SNOOZE = "is_snooze"
        const val EXTRA_IS_CHALLENGE_RERING = "is_challenge_rering"
    }

    override fun onReceive(context: Context, intent: Intent) {
        Log.d(TAG, "onReceive: action=${intent.action}")
        when (intent.action) {
            ACTION_ALARM_FIRED -> handleAlarmFired(context, intent)
            ACTION_CHALLENGE_SNOOZE_FIRED -> handleChallengeSnoozeTimeout(context, intent)
            Intent.ACTION_BOOT_COMPLETED -> handleBootCompleted(context)
            "android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED" -> {
                // Permission state changed - reschedule alarms if now authorized
                handlePermissionChanged(context)
            }
        }
    }

    private fun handleAlarmFired(context: Context, intent: Intent) {
        val alarmId = intent.getStringExtra(EXTRA_ALARM_ID) ?: run {
            Log.e(TAG, "handleAlarmFired: No alarm ID in intent!")
            return
        }
        val label = intent.getStringExtra(EXTRA_ALARM_LABEL) ?: "Alarm"
        val soundId = intent.getStringExtra(EXTRA_SOUND_ID)
        val isSnooze = intent.getBooleanExtra(EXTRA_IS_SNOOZE, false)

        Log.d(TAG, "handleAlarmFired: id=$alarmId, label=$label, soundId=$soundId, isSnooze=$isSnooze")

        // Start foreground service for audio playback and notification
        val serviceIntent = Intent(context, AlarmService::class.java).apply {
            action = AlarmService.ACTION_START
            putExtra(EXTRA_ALARM_ID, alarmId)
            putExtra(EXTRA_ALARM_LABEL, label)
            putExtra(EXTRA_SOUND_ID, soundId)
            putExtra(EXTRA_IS_SNOOZE, isSnooze)
        }

        Log.d(TAG, "Starting AlarmService with action=${AlarmService.ACTION_START}")
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(serviceIntent)
            } else {
                context.startService(serviceIntent)
            }
            Log.d(TAG, "AlarmService started successfully")
        } catch (e: Exception) {
            Log.e(TAG, "Failed to start AlarmService", e)
        }

        // Emit event to JavaScript (if app is running)
        Log.d(TAG, "Emitting alarm event to JavaScript")
        AlarmEventEmitter.emit(
            mapOf(
                "id" to alarmId,
                "firedAt" to System.currentTimeMillis(),
                "isSnooze" to isSnooze,
                "data" to null
            )
        )

        // Launch the app
        Log.d(TAG, "Launching app for alarm")
        launchApp(context, alarmId)
    }

    private fun launchApp(context: Context, alarmId: String, isChallengeRering: Boolean = false) {
        // Launch AlarmActivity which has lock screen flags and will forward to main app
        val launchIntent = Intent(context, AlarmActivity::class.java).apply {
            addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                Intent.FLAG_ACTIVITY_CLEAR_TOP or
                Intent.FLAG_ACTIVITY_SINGLE_TOP
            )
            putExtra(EXTRA_ALARM_ID, alarmId)
            putExtra("alarmRinging", true)
            putExtra(EXTRA_IS_CHALLENGE_RERING, isChallengeRering)
        }

        Log.d(TAG, "launchApp: Starting AlarmActivity for alarm $alarmId, isChallengeRering=$isChallengeRering")
        try {
            context.startActivity(launchIntent)
            Log.d(TAG, "launchApp: AlarmActivity started successfully")
        } catch (e: Exception) {
            Log.e(TAG, "launchApp: Failed to start AlarmActivity", e)
        }
    }

    /**
     * Handle challenge snooze timeout - the user didn't complete the challenge in time.
     * Re-rings the alarm to wake them up again.
     */
    private fun handleChallengeSnoozeTimeout(context: Context, intent: Intent) {
        val alarmId = intent.getStringExtra(EXTRA_ALARM_ID) ?: run {
            Log.e(TAG, "handleChallengeSnoozeTimeout: No alarm ID in intent!")
            return
        }
        val soundId = intent.getStringExtra(EXTRA_SOUND_ID)

        Log.d(TAG, "handleChallengeSnoozeTimeout: Challenge timeout for alarm $alarmId, re-ringing with sound $soundId")

        // Start foreground service for audio playback and notification
        val serviceIntent = Intent(context, AlarmService::class.java).apply {
            action = AlarmService.ACTION_START
            putExtra(EXTRA_ALARM_ID, alarmId)
            putExtra(EXTRA_ALARM_LABEL, "Complete Challenge")
            putExtra(EXTRA_SOUND_ID, soundId)
            putExtra(EXTRA_IS_SNOOZE, false)
            putExtra(EXTRA_IS_CHALLENGE_RERING, true)
        }

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(serviceIntent)
            } else {
                context.startService(serviceIntent)
            }
            Log.d(TAG, "AlarmService started for challenge re-ring")
        } catch (e: Exception) {
            Log.e(TAG, "Failed to start AlarmService for challenge re-ring", e)
        }

        // Emit event to JavaScript indicating challenge timeout (app needs to handle this)
        AlarmEventEmitter.emit(
            mapOf(
                "id" to alarmId,
                "firedAt" to System.currentTimeMillis(),
                "isSnooze" to false,
                "isChallengeRering" to true,
                "data" to null
            )
        )

        // Launch the app
        launchApp(context, alarmId, isChallengeRering = true)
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
