package expo.modules.alarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import android.provider.Settings
import android.util.Log
import expo.modules.alarm.core.WakeEvent
import expo.modules.kotlin.Promise
import java.util.Calendar

class AlarmScheduler(private val context: Context) {
    private val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    private val storage = AlarmStorage(context)
    private val wakeLog = WakeLog(context)

    companion object {
        private const val TAG = "AlarmScheduler"

        // The same as AlarmRules.challengeTime on iOS
        private const val CHALLENGE_SNOOZE_DURATION_MS = 60_000L
        private const val EXTENSION_DEBOUNCE_MS = 2_000L

        // The same as AlarmRules.unansweredAfter on iOS
        private const val UNANSWERED_AFTER_MS = 20 * 60_000L
    }

    private val challengeExtensionTimestamps = mutableMapOf<String, Long>()

    // MARK: - Authorization

    fun getAuthorizationStatus(): String = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        if (alarmManager.canScheduleExactAlarms()) "authorized" else "denied"
    } else {
        "authorized"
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

    /** Sets an alarm that is new or was changed. Starts it fresh. */
    fun scheduleAlarm(config: AlarmConfigRecord) {
        val alarm = AlarmStorage.StoredAlarm(config)
        setNextRing(alarm)
        storage.saveAlarm(alarm)

        clearSnooze(alarm.id)
        wakeLog.end(alarm.id, WakeEvent.Kind.switchedOff)
    }

    /**
     * Brings the system in line with the alarms that are switched on. The app does this at each start,
     * so it must not touch an alarm that is ringing, snoozed or in its challenge.
     */
    fun syncAlarms(configs: List<AlarmConfigRecord>) {
        val known = storage.getAllAlarms().associateBy { it.id }
        (known.keys - configs.map { it.id }.toSet()).forEach(::cancelAlarm)

        configs.forEach { config ->
            val alarm = known[config.id]
            if (alarm == AlarmStorage.StoredAlarm(config)) restore(alarm) else scheduleAlarm(config)
        }
    }

    /** After a restart, and when permission is given back: Android has dropped every alarm. */
    fun rescheduleAllAlarms() {
        storage.getAllAlarms().forEach(::restore)

        // The challenge itself goes on when the app is opened
        storage.getPendingChallengeAlarmId()?.takeIf(wakeLog::isOpen)?.let { id ->
            scheduleChallengeSnooze(id, storage.getChallengeSnoozeSoundId() ?: return@let)
        }
    }

    /** Sets again what is still to come of an alarm. */
    private fun restore(alarm: AlarmStorage.StoredAlarm) {
        val id = alarm.id
        val snoozedUntil = storage.getSnoozedUntil(id)
        val now = System.currentTimeMillis()

        val isWaiting = snoozedUntil != null && now < snoozedUntil + UNANSWERED_AFTER_MS
        val isBusy = isWaiting || AlarmService.ringingAlarmId == id ||
            storage.getPendingChallengeAlarmId() == id

        if (isWaiting) {
            setExact(ringIntent(alarm, AlarmReceiver.ACTION_SNOOZE_FIRED), maxOf(snoozedUntil!!, now))
        }
        // A one-time alarm that has rung has no next time until it is over
        if (alarm.repeatDays.isNotEmpty() || !wakeLog.isOpen(id) || !isBusy) setNextRing(alarm)
        if (!isBusy) {
            clearSnooze(id)
            // The app or the phone was closed while it rang
            wakeLog.end(id, WakeEvent.Kind.missed)
        }
    }

    private fun setNextRing(alarm: AlarmStorage.StoredAlarm) {
        setExact(
            ringIntent(alarm, AlarmReceiver.ACTION_ALARM_FIRED),
            calculateTriggerTime(alarm)
        )
    }

    /** Android wakes the phone for an alarm clock, even from Doze. */
    private fun setExact(ring: PendingIntent, at: Long) {
        // Opened by tapping the next alarm in the system's clock
        val show = context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
            it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
            PendingIntent.getActivity(
                context,
                0,
                it,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
        }
        alarmManager.setAlarmClock(AlarmManager.AlarmClockInfo(at, show), ring)
    }

    /** Android tells these apart by ID and action, so an alarm's time and its snooze are separate. */
    private fun ringIntent(alarm: AlarmStorage.StoredAlarm, action: String): PendingIntent {
        val intent = ringIntent(action).apply {
            putExtra(AlarmReceiver.EXTRA_ALARM_ID, alarm.id)
            putExtra(AlarmReceiver.EXTRA_ALARM_LABEL, alarm.label ?: "Alarm")
            putExtra(AlarmReceiver.EXTRA_SOUND_ID, alarm.soundId)
        }
        return PendingIntent.getBroadcast(
            context,
            alarm.id.hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }

    private fun ringIntent(action: String) = Intent(context, AlarmReceiver::class.java).setAction(action)

    private fun cancelRing(id: String, action: String) {
        PendingIntent.getBroadcast(
            context,
            id.hashCode(),
            ringIntent(action),
            PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
        )?.let {
            alarmManager.cancel(it)
            it.cancel()
        }
    }

    private fun calculateTriggerTime(alarm: AlarmStorage.StoredAlarm): Long {
        val calendar = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, alarm.hour)
            set(Calendar.MINUTE, alarm.minute)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }

        val now = System.currentTimeMillis()

        if (calendar.timeInMillis <= now) {
            calendar.add(Calendar.DAY_OF_YEAR, 1)
        }

        if (alarm.repeatDays.isNotEmpty()) {
            // Calendar counts from Sunday = 1, and we count from Sunday = 0
            val targetDays = alarm.repeatDays.map { it + 1 }.toSet()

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
        cancelRing(id, AlarmReceiver.ACTION_ALARM_FIRED)
        clearSnooze(id)
        storage.removeAlarm(id)
        wakeLog.end(id, WakeEvent.Kind.switchedOff)
    }

    private fun clearSnooze(id: String) {
        cancelRing(id, AlarmReceiver.ACTION_SNOOZE_FIRED)
        storage.setSnoozedUntil(id, null)
    }

    // MARK: - Ringing

    /** It is an alarm's time. Its next one is set at once, whatever happens to this one. */
    fun alarmFired(id: String) {
        val alarm = storage.getAlarm(id) ?: return
        if (alarm.repeatDays.isNotEmpty()) setNextRing(alarm)
        clearSnooze(id)
        wakeLog.begin(id, alarm.label ?: "Alarm")
    }

    /** It rings again, after a snooze or because its challenge took too long. */
    fun alarmFiredAgain(id: String) {
        storage.setSnoozedUntil(id, null)
        wakeLog.add(id, WakeEvent.Kind.rang)
    }

    // MARK: - Snooze / Dismiss

    /** Leaves the sound to the caller. */
    fun setSnooze(id: String, durationMinutes: Int) {
        val alarm = storage.getAlarm(id) ?: return
        val until = System.currentTimeMillis() + durationMinutes * 60_000L
        setExact(ringIntent(alarm, AlarmReceiver.ACTION_SNOOZE_FIRED), until)
        storage.setSnoozedUntil(id, until)
        wakeLog.add(id, WakeEvent.Kind.snoozed)
    }

    fun snoozeAlarm(id: String, durationMinutes: Int) {
        setSnooze(id, durationMinutes)
        stopAlarmService()
    }

    /**
     * Dismiss on the notification, which also skips the challenges of an alarm that has some. Then
     * nobody has shown that they are up.
     */
    fun dismissFromNotification(id: String) {
        val hasChallenge = (storage.getAlarm(id)?.challengeCount ?: 0) > 0
        wakeLog.end(id, if (hasChallenge) WakeEvent.Kind.switchedOff else WakeEvent.Kind.up)
        endAlarm(id)
    }

    /** The alarm is over. A repeating alarm rings again at its next time. */
    private fun endAlarm(id: String) {
        clearSnooze(id)
        val alarm = storage.getAlarm(id) ?: return
        if (alarm.repeatDays.isNotEmpty()) setNextRing(alarm) else storage.removeAlarm(id)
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

        if (hasChallenge) {
            storage.setPendingChallenge(id, storage.getAlarm(id)?.soundId)
            wakeLog.add(id, WakeEvent.Kind.stopped)
        } else {
            endAlarm(id)
            wakeLog.end(id, WakeEvent.Kind.up)
        }
        stopAlarmService()
    }

    /**
     * One challenge is finished. The last one ends the alarm.
     *
     * @param number - Which one, counting from 0
     * @param details - For the log
     */
    fun finishChallenge(id: String, number: Int, details: String?) {
        wakeLog.solve(id, number, details)
        if (number + 1 < (storage.getAlarm(id)?.challengeCount ?: 0)) {
            extendChallengeDeadline(id)
            return
        }

        cancelChallengeSnooze(id)
        storage.clearChallengeState()
        endAlarm(id)
        wakeLog.end(id, WakeEvent.Kind.up)
        stopAlarmService()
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
}
