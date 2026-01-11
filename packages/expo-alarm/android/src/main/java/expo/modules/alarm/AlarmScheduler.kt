package expo.modules.alarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.Promise
import java.util.Calendar

/**
 * Handles scheduling alarms using Android's AlarmManager.
 */
class AlarmScheduler(private val context: Context) {
    private val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    private val storage = AlarmStorage(context)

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
