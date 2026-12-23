package expo.modules.alarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import android.provider.Settings
import android.util.Log
import expo.modules.kotlin.Promise
import java.util.Calendar

class AlarmScheduler(private val context: Context) {
    private val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    private val storage = AlarmStorage(context)

    companion object {
        private const val TAG = "AlarmScheduler"
        // The same as AlarmRules.challengeTime on iOS
        private const val CHALLENGE_SNOOZE_DURATION_MS = 60_000L
        private const val EXTENSION_DEBOUNCE_MS = 2_000L
    }

    private val challengeExtensionTimestamps = mutableMapOf<String, Long>()

    // MARK: - Authorization

    fun getAuthorizationStatus(): String {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            if (alarmManager.canScheduleExactAlarms()) "authorized" else "denied"
        } else {
            "authorized"
        }
    }

    fun requestAuthorization(promise: Promise) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            if (alarmManager.canScheduleExactAlarms()) {
                promise.resolve("authorized")
            } else {
                try {
                    val intent = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM).apply {
                        flags = Intent.FLAG_ACTIVITY_NEW_TASK
                    }
                    context.startActivity(intent)
                    // The user has not answered yet
                    promise.resolve("notDetermined")
                } catch (e: Exception) {
                    promise.resolve("denied")
                }
            }
        } else {
            promise.resolve("authorized")
        }
    }

    // MARK: - Scheduling

    fun scheduleAlarm(config: AlarmConfigRecord) {
        val triggerTime = calculateTriggerTime(config.schedule)

        val intent = Intent(context, AlarmReceiver::class.java).apply {
            action = AlarmReceiver.ACTION_ALARM_FIRED
            putExtra(AlarmReceiver.EXTRA_ALARM_ID, config.id)
            putExtra(AlarmReceiver.EXTRA_ALARM_LABEL, config.label ?: "Alarm")
            putExtra(AlarmReceiver.EXTRA_SOUND_ID, config.soundId)
        }

        val pendingIntent = PendingIntent.getBroadcast(
            context,
            config.id.hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        // Opened by tapping the next alarm in the system's clock
        val showIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)?.apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        }

        val showPendingIntent = showIntent?.let {
            PendingIntent.getActivity(
                context,
                config.id.hashCode(),
                it,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
        }

        // Android wakes the phone for an alarm clock, even from Doze
        val alarmClockInfo = AlarmManager.AlarmClockInfo(triggerTime, showPendingIntent)
        alarmManager.setAlarmClock(alarmClockInfo, pendingIntent)

        storage.saveAlarm(config)
    }

    private fun calculateTriggerTime(schedule: AlarmScheduleRecord): Long {
        val calendar = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, schedule.hour)
            set(Calendar.MINUTE, schedule.minute)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }

        val now = System.currentTimeMillis()

        if (calendar.timeInMillis <= now) {
            calendar.add(Calendar.DAY_OF_YEAR, 1)
        }

        if (schedule.repeatDays.isNotEmpty()) {
            // Calendar counts from Sunday = 1, and we count from Sunday = 0
            val targetDays = schedule.repeatDays.map { it + 1 }.toSet()

            var attempts = 0
            while (calendar.get(Calendar.DAY_OF_WEEK) !in targetDays && attempts < 7) {
                calendar.add(Calendar.DAY_OF_YEAR, 1)
                attempts++
            }
        }

        return calendar.timeInMillis
    }

    // MARK: - Cancellation

    fun cancelAlarm(id: String) {
        val intent = Intent(context, AlarmReceiver::class.java)
        val pendingIntent = PendingIntent.getBroadcast(
            context,
            id.hashCode(),
            intent,
            PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
        )

        pendingIntent?.let {
            alarmManager.cancel(it)
            it.cancel()
        }

        storage.removeAlarm(id)
    }

    fun cancelAllAlarms() {
        storage.getAllAlarms().forEach { alarm ->
            cancelAlarm(alarm.id)
        }
    }

    // MARK: - Snooze / Dismiss

    fun snoozeAlarm(id: String, durationMinutes: Int) {
        val alarm = storage.getAlarm(id) ?: return
        val snoozeTime = System.currentTimeMillis() + (durationMinutes * 60 * 1000L)

        val intent = Intent(context, AlarmReceiver::class.java).apply {
            action = AlarmReceiver.ACTION_ALARM_FIRED
            putExtra(AlarmReceiver.EXTRA_ALARM_ID, id)
            putExtra(AlarmReceiver.EXTRA_ALARM_LABEL, alarm.label ?: "Alarm")
            putExtra(AlarmReceiver.EXTRA_SOUND_ID, alarm.soundId)
        }

        val pendingIntent = PendingIntent.getBroadcast(
            context,
            id.hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val alarmClockInfo = AlarmManager.AlarmClockInfo(snoozeTime, null)
        alarmManager.setAlarmClock(alarmClockInfo, pendingIntent)

        stopAlarmService()
    }

    fun dismissAlarm(id: String) {
        stopAlarmService()

        storage.getAlarm(id)?.let { scheduleNextOrRemove(it) }
    }

    private fun scheduleNextOrRemove(alarm: AlarmStorage.StoredAlarm) {
        if (alarm.repeatDays.isNotEmpty()) {
            scheduleAlarm(alarm.toConfig())
        } else {
            storage.removeAlarm(alarm.id)
        }
    }

    private fun stopAlarmService() {
        val serviceIntent = Intent(context, AlarmService::class.java).apply {
            action = AlarmService.ACTION_STOP
        }
        context.startService(serviceIntent)
    }

    // MARK: - Challenge

    /**
     * With a challenge, the alarm only goes quiet: JavaScript then calls scheduleChallengeSnooze, so
     * that it rings again unless the challenge is finished.
     */
    fun stopAlarm(id: String, hasChallenge: Boolean) {
        Log.d(TAG, "stopAlarm: id=$id, hasChallenge=$hasChallenge")

        if (!hasChallenge) {
            dismissAlarm(id)
            return
        }

        stopAlarmService()
        storage.setPendingChallenge(id, storage.getAlarm(id)?.soundId)
    }

    /** Rings again soon, unless the challenge is finished or makes progress. */
    fun scheduleChallengeSnooze(id: String, soundId: String) {
        Log.d(TAG, "scheduleChallengeSnooze: id=$id, soundId=$soundId")

        cancelChallengeSnooze(id)

        val triggerTime = System.currentTimeMillis() + CHALLENGE_SNOOZE_DURATION_MS

        val intent = Intent(context, AlarmReceiver::class.java).apply {
            action = AlarmReceiver.ACTION_CHALLENGE_SNOOZE_FIRED
            putExtra(AlarmReceiver.EXTRA_ALARM_ID, id)
            putExtra(AlarmReceiver.EXTRA_SOUND_ID, soundId)
        }

        val pendingIntent = PendingIntent.getBroadcast(
            context,
            "challenge_$id".hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        alarmManager.setExactAndAllowWhileIdle(
            AlarmManager.RTC_WAKEUP,
            triggerTime,
            pendingIntent
        )

        challengeExtensionTimestamps[id] = System.currentTimeMillis()

        Log.d(TAG, "Challenge snooze scheduled for alarm $id at $triggerTime")
    }

    /** There was progress in the challenge, so it gets the full time again. */
    fun extendChallengeDeadline(id: String) {
        val now = System.currentTimeMillis()
        val lastExtension = challengeExtensionTimestamps[id]

        if (lastExtension != null && (now - lastExtension) < EXTENSION_DEBOUNCE_MS) {
            Log.d(TAG, "extendChallengeDeadline: debounced for alarm $id")
            return
        }

        Log.d(TAG, "extendChallengeDeadline: id=$id")

        val soundId = storage.getChallengeSnoozeSoundId() ?: run {
            Log.w(TAG, "No challenge snooze sound ID found for alarm $id")
            return
        }

        scheduleChallengeSnooze(id, soundId)
    }

    private fun cancelChallengeSnooze(id: String) {
        val intent = Intent(context, AlarmReceiver::class.java).apply {
            action = AlarmReceiver.ACTION_CHALLENGE_SNOOZE_FIRED
        }

        val pendingIntent = PendingIntent.getBroadcast(
            context,
            "challenge_$id".hashCode(),
            intent,
            PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
        )

        pendingIntent?.let {
            alarmManager.cancel(it)
            it.cancel()
            Log.d(TAG, "Cancelled challenge snooze for alarm $id")
        }

        challengeExtensionTimestamps.remove(id)
    }

    /** The challenge is finished, so the alarm does not ring again for it. */
    fun clearChallengeState() {
        val pendingId = storage.getPendingChallengeAlarmId()
        if (pendingId != null) {
            cancelChallengeSnooze(pendingId)
            storage.getAlarm(pendingId)?.let { scheduleNextOrRemove(it) }
        }

        storage.clearChallengeState()
    }

    // MARK: - Setting everything again

    /** After a restart, and when permission is given back: Android has dropped every alarm. */
    fun rescheduleAllAlarms() {
        storage.getAllAlarms().forEach { scheduleAlarm(it.toConfig()) }
    }
}
