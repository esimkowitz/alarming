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

/**
 * Handles scheduling alarms using Android's AlarmManager.
 */
class AlarmScheduler(private val context: Context) {
    private val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    private val storage = AlarmStorage(context)

    companion object {
        private const val TAG = "AlarmScheduler"
        // Challenge snooze duration (fixed at 60 seconds, matching iOS)
        private const val CHALLENGE_SNOOZE_DURATION_MS = 60_000L
        // Debounce for challenge deadline extensions (2 seconds)
        private const val EXTENSION_DEBOUNCE_MS = 2_000L
    }

    // Track last challenge extension time per alarm (in-memory, cleared on app restart)
    private val challengeExtensionTimestamps = mutableMapOf<String, Long>()

    // MARK: - Authorization

    fun getAuthorizationStatus(): String {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            if (alarmManager.canScheduleExactAlarms()) "authorized" else "denied"
        } else {
            "authorized" // Pre-Android 12 doesn't need special permission
        }
    }

    fun requestAuthorization(promise: Promise) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            if (alarmManager.canScheduleExactAlarms()) {
                promise.resolve("authorized")
            } else {
                // Open system settings for exact alarm permission
                try {
                    val intent = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM).apply {
                        flags = Intent.FLAG_ACTIVITY_NEW_TASK
                    }
                    context.startActivity(intent)
                    // Return notDetermined since user hasn't acted yet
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

        // Create intent for alarm receiver
        val intent = Intent(context, AlarmReceiver::class.java).apply {
            action = AlarmReceiver.ACTION_ALARM_FIRED
            putExtra(AlarmReceiver.EXTRA_ALARM_ID, config.id)
            putExtra(AlarmReceiver.EXTRA_ALARM_LABEL, config.label ?: "Alarm")
            putExtra(AlarmReceiver.EXTRA_SOUND_ID, config.soundId)
            putExtra(AlarmReceiver.EXTRA_SNOOZE_ENABLED, config.snoozeEnabled ?: true)
            putExtra(AlarmReceiver.EXTRA_SNOOZE_DURATION, config.snoozeDurationMinutes ?: 10)
        }

        val pendingIntent = PendingIntent.getBroadcast(
            context,
            config.id.hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        // Create show intent for when user taps alarm in system UI
        val showIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)?.apply {
            putExtra(AlarmReceiver.EXTRA_ALARM_ID, config.id)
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

        // Use setAlarmClock for reliable alarm delivery
        val alarmClockInfo = AlarmManager.AlarmClockInfo(triggerTime, showPendingIntent)
        alarmManager.setAlarmClock(alarmClockInfo, pendingIntent)

        // Store alarm data for persistence
        storage.saveAlarm(config, triggerTime)
    }

    private fun calculateTriggerTime(schedule: AlarmScheduleRecord): Long {
        val calendar = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, schedule.hour)
            set(Calendar.MINUTE, schedule.minute)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }

        val now = System.currentTimeMillis()

        // If time already passed today, move to tomorrow
        if (calendar.timeInMillis <= now) {
            calendar.add(Calendar.DAY_OF_YEAR, 1)
        }

        // If repeat days specified, find next matching day
        if (schedule.repeatDays.isNotEmpty()) {
            // Calendar.DAY_OF_WEEK: 1 = Sunday, 7 = Saturday
            // Our format: 0 = Sunday, 6 = Saturday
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

    // MARK: - Queries

    fun getScheduledAlarms(): List<Map<String, Any?>> {
        return storage.getAllAlarms().map { alarmToMap(it) }
    }

    fun getScheduledAlarm(id: String): Map<String, Any?>? {
        return storage.getAlarm(id)?.let { alarmToMap(it) }
    }

    private fun alarmToMap(alarm: AlarmStorage.StoredAlarm): Map<String, Any?> {
        return mapOf(
            "id" to alarm.id,
            "schedule" to mapOf(
                "type" to "relative",
                "hour" to alarm.hour,
                "minute" to alarm.minute,
                "repeatDays" to alarm.repeatDays
            ),
            "label" to alarm.label,
            "soundId" to alarm.soundId,
            "nextFireDate" to alarm.nextFireTime
        )
    }

    // MARK: - Snooze / Dismiss

    fun snoozeAlarm(id: String, durationMinutes: Int) {
        val alarm = storage.getAlarm(id) ?: return
        val snoozeTime = System.currentTimeMillis() + (durationMinutes * 60 * 1000L)

        // Create a snooze alarm
        val snoozeConfig = AlarmConfigRecord().apply {
            this.id = id
            this.schedule = AlarmScheduleRecord().apply {
                this.type = "relative"
                this.hour = alarm.hour
                this.minute = alarm.minute
                this.repeatDays = emptyList() // Snooze is one-time
            }
            this.label = alarm.label
            this.soundId = alarm.soundId
            this.snoozeEnabled = alarm.snoozeEnabled
            this.snoozeDurationMinutes = alarm.snoozeDurationMinutes
            this.data = alarm.data
        }

        // Schedule directly at snooze time
        val intent = Intent(context, AlarmReceiver::class.java).apply {
            action = AlarmReceiver.ACTION_ALARM_FIRED
            putExtra(AlarmReceiver.EXTRA_ALARM_ID, id)
            putExtra(AlarmReceiver.EXTRA_ALARM_LABEL, alarm.label ?: "Alarm")
            putExtra(AlarmReceiver.EXTRA_SOUND_ID, alarm.soundId)
            putExtra(AlarmReceiver.EXTRA_IS_SNOOZE, true)
        }

        val pendingIntent = PendingIntent.getBroadcast(
            context,
            id.hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val alarmClockInfo = AlarmManager.AlarmClockInfo(snoozeTime, null)
        alarmManager.setAlarmClock(alarmClockInfo, pendingIntent)

        storage.updateNextFireTime(id, snoozeTime)

        // Stop current alarm sound
        stopAlarmService()
    }

    fun dismissAlarm(id: String) {
        // Stop alarm service
        stopAlarmService()

        val alarm = storage.getAlarm(id) ?: return

        // If repeating, schedule next occurrence
        if (alarm.repeatDays.isNotEmpty()) {
            val config = AlarmConfigRecord().apply {
                this.id = id
                this.schedule = AlarmScheduleRecord().apply {
                    this.type = "relative"
                    this.hour = alarm.hour
                    this.minute = alarm.minute
                    this.repeatDays = alarm.repeatDays
                }
                this.label = alarm.label
                this.soundId = alarm.soundId
                this.snoozeEnabled = alarm.snoozeEnabled
                this.snoozeDurationMinutes = alarm.snoozeDurationMinutes
                this.data = alarm.data
            }
            scheduleAlarm(config)
        } else {
            // One-time alarm - remove it
            storage.removeAlarm(id)
        }
    }

    private fun stopAlarmService() {
        val serviceIntent = Intent(context, AlarmService::class.java).apply {
            action = AlarmService.ACTION_STOP
        }
        context.startService(serviceIntent)
    }

    // MARK: - Challenge Support

    /**
     * Event emitter reference for sending events to JS.
     * Set by ExpoAlarmModule during initialization.
     */
    var eventEmitter: ((String, Map<String, Any?>) -> Unit)? = null

    /**
     * Stop alarm with optional challenge handoff.
     *
     * If hasChallenge is false, this is equivalent to dismissAlarm.
     * If hasChallenge is true:
     * - Stops the alarm sound
     * - Stores challenge state for JS to retrieve
     * - Emits onChallengeStarted event
     * - Does NOT dismiss/reschedule the alarm yet (JS will call scheduleChallengeSnooze)
     */
    fun stopAlarm(id: String, hasChallenge: Boolean) {
        Log.d(TAG, "stopAlarm: id=$id, hasChallenge=$hasChallenge")

        if (!hasChallenge) {
            // No challenge - just dismiss normally
            dismissAlarm(id)
            return
        }

        // Challenge flow: stop sound but keep alarm in pending state
        stopAlarmService()

        // Get sound ID from stored alarm for challenge re-ring
        val alarm = storage.getAlarm(id)
        val soundId = alarm?.soundId

        // Store challenge state
        storage.setPendingChallenge(id, soundId)

        // Calculate deadline (60s from now)
        val deadline = System.currentTimeMillis() + CHALLENGE_SNOOZE_DURATION_MS

        // Emit challenge started event to JS
        eventEmitter?.invoke("onChallengeStarted", mapOf(
            "alarmId" to id,
            "startTime" to System.currentTimeMillis(),
            "deadline" to deadline
        ))

        Log.d(TAG, "Challenge started for alarm $id, deadline in ${CHALLENGE_SNOOZE_DURATION_MS}ms")
    }

    /**
     * Schedule the challenge snooze timer.
     * This sets an alarm to re-ring after 60 seconds if the challenge isn't completed.
     */
    fun scheduleChallengeSnooze(id: String, soundId: String) {
        Log.d(TAG, "scheduleChallengeSnooze: id=$id, soundId=$soundId")

        // Cancel any existing pending alarm for this ID first
        cancelChallengeSnooze(id)

        val triggerTime = System.currentTimeMillis() + CHALLENGE_SNOOZE_DURATION_MS

        // Create intent for challenge snooze timeout
        val intent = Intent(context, AlarmReceiver::class.java).apply {
            action = AlarmReceiver.ACTION_CHALLENGE_SNOOZE_FIRED
            putExtra(AlarmReceiver.EXTRA_ALARM_ID, id)
            putExtra(AlarmReceiver.EXTRA_SOUND_ID, soundId)
        }

        val pendingIntent = PendingIntent.getBroadcast(
            context,
            "challenge_$id".hashCode(),  // Use different hash to not conflict with main alarm
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        // Schedule the alarm (using setExactAndAllowWhileIdle for reliable delivery)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            alarmManager.setExactAndAllowWhileIdle(
                AlarmManager.RTC_WAKEUP,
                triggerTime,
                pendingIntent
            )
        } else {
            alarmManager.setExact(
                AlarmManager.RTC_WAKEUP,
                triggerTime,
                pendingIntent
            )
        }

        // Track extension timestamp
        challengeExtensionTimestamps[id] = System.currentTimeMillis()

        Log.d(TAG, "Challenge snooze scheduled for alarm $id at $triggerTime")
    }

    /**
     * Extend the challenge deadline by rescheduling the snooze timer.
     * Has a 2-second debounce to prevent rapid re-scheduling.
     */
    fun extendChallengeDeadline(id: String) {
        val now = System.currentTimeMillis()
        val lastExtension = challengeExtensionTimestamps[id]

        // Debounce: ignore if last extension was less than 2 seconds ago
        if (lastExtension != null && (now - lastExtension) < EXTENSION_DEBOUNCE_MS) {
            Log.d(TAG, "extendChallengeDeadline: debounced for alarm $id")
            return
        }

        Log.d(TAG, "extendChallengeDeadline: id=$id")

        // Get the sound ID from storage
        val soundId = storage.getChallengeSnoozeSoundId() ?: run {
            Log.w(TAG, "No challenge snooze sound ID found for alarm $id")
            return
        }

        // Cancel current and reschedule
        scheduleChallengeSnooze(id, soundId)
    }

    /**
     * Cancel the challenge snooze timer (called when challenge is completed).
     */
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

        // Clear extension tracking
        challengeExtensionTimestamps.remove(id)
    }

    /**
     * Clear challenge state after successful completion.
     * Also cancels any pending challenge snooze timer and reschedules repeating alarms.
     */
    fun clearChallengeState() {
        val pendingId = storage.getPendingChallengeAlarmId()
        if (pendingId != null) {
            // Cancel the challenge snooze timer
            cancelChallengeSnooze(pendingId)

            // If repeating alarm, schedule next occurrence
            val alarm = storage.getAlarm(pendingId)
            if (alarm != null && alarm.repeatDays.isNotEmpty()) {
                val config = AlarmConfigRecord().apply {
                    this.id = pendingId
                    this.schedule = AlarmScheduleRecord().apply {
                        this.type = "relative"
                        this.hour = alarm.hour
                        this.minute = alarm.minute
                        this.repeatDays = alarm.repeatDays
                    }
                    this.label = alarm.label
                    this.soundId = alarm.soundId
                    this.snoozeEnabled = alarm.snoozeEnabled
                    this.snoozeDurationMinutes = alarm.snoozeDurationMinutes
                    this.data = alarm.data
                }
                scheduleAlarm(config)
            } else if (alarm != null) {
                // One-time alarm - remove from storage
                storage.removeAlarm(pendingId)
            }
        }

        // Clear the challenge state
        storage.clearChallengeState()
        Log.d(TAG, "Challenge state cleared")
    }

    // MARK: - Boot Rescheduling

    /**
     * Reschedule all alarms after device reboot.
     * Called from AlarmReceiver on BOOT_COMPLETED.
     */
    fun rescheduleAllAlarms() {
        storage.getAllAlarms().forEach { alarm ->
            val config = AlarmConfigRecord().apply {
                this.id = alarm.id
                this.schedule = AlarmScheduleRecord().apply {
                    this.type = "relative"
                    this.hour = alarm.hour
                    this.minute = alarm.minute
                    this.repeatDays = alarm.repeatDays
                }
                this.label = alarm.label
                this.soundId = alarm.soundId
                this.snoozeEnabled = alarm.snoozeEnabled
                this.snoozeDurationMinutes = alarm.snoozeDurationMinutes
                this.data = alarm.data
            }
            scheduleAlarm(config)
        }
    }
}
