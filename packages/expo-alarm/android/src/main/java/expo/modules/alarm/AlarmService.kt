package expo.modules.alarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.IBinder
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat

/** Plays the sound of a ringing alarm, vibrates and shows its notification. */
class AlarmService : Service() {
    companion object {
        private const val TAG = "AlarmService"
        const val ACTION_START = "expo.modules.alarm.START"
        const val ACTION_STOP = "expo.modules.alarm.STOP"
        const val ACTION_SNOOZE = "expo.modules.alarm.SNOOZE"
        const val ACTION_DISMISS = "expo.modules.alarm.DISMISS"

        private const val CHANNEL_ID = "alarm_channel"
        private const val NOTIFICATION_ID = 1001

        // In milliseconds: the wait before it starts, then on and off
        private val VIBRATION_PATTERN = longArrayOf(0, 500, 500)

        /** The alarm that sounds now, for an app that starts in the middle of it */
        @Volatile
        var ringingAlarmId: String? = null
            private set

        /** Says at once that it rings, as the app may ask before Android has started this service. */
        fun start(context: Context, alarmId: String, intent: Intent) {
            ringingAlarmId = alarmId
            try {
                ContextCompat.startForegroundService(context, intent)
            } catch (e: Exception) {
                ringingAlarmId = null
                throw e
            }
        }
    }

    private var mediaPlayer: MediaPlayer? = null
    private var vibrator: Vibrator? = null
    private var currentAlarmId: String? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()

        vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val vibratorManager = getSystemService(VIBRATOR_MANAGER_SERVICE) as VibratorManager
            vibratorManager.defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            getSystemService(VIBRATOR_SERVICE) as Vibrator
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        Log.d(TAG, "onStartCommand: action=${intent?.action}")
        when (intent?.action) {
            ACTION_START -> startAlarm(intent)
            ACTION_STOP -> silence()
            ACTION_DISMISS -> dismissAlarm()
            ACTION_SNOOZE -> snoozeAlarm()
            else -> Log.w(TAG, "onStartCommand: Unknown action ${intent?.action}")
        }
        return START_NOT_STICKY
    }

    private fun startAlarm(intent: Intent) {
        val alarmId = intent.getStringExtra(AlarmReceiver.EXTRA_ALARM_ID) ?: run {
            Log.e(TAG, "startAlarm: No alarm ID!")
            return
        }
        val label = intent.getStringExtra(AlarmReceiver.EXTRA_ALARM_LABEL) ?: "Alarm"
        val soundId = intent.getStringExtra(AlarmReceiver.EXTRA_SOUND_ID)

        Log.d(TAG, "startAlarm: id=$alarmId, label=$label, soundId=$soundId")

        currentAlarmId = alarmId
        ringingAlarmId = alarmId

        Log.d(TAG, "Building notification...")
        val notification = buildNotification(alarmId, label)

        Log.d(TAG, "Starting foreground service...")
        startForeground(NOTIFICATION_ID, notification)
        Log.d(TAG, "Foreground service started")

        Log.d(TAG, "Starting audio playback...")
        playAlarmSound(soundId)

        Log.d(TAG, "Starting vibration...")
        startVibration()
        Log.d(TAG, "Alarm started successfully")
    }

    private fun buildNotification(alarmId: String, label: String): Notification {
        val snoozeIntent = Intent(this, AlarmService::class.java).apply {
            action = ACTION_SNOOZE
            putExtra(AlarmReceiver.EXTRA_ALARM_ID, alarmId)
        }
        val snoozePendingIntent = PendingIntent.getService(
            this,
            0,
            snoozeIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val dismissIntent = Intent(this, AlarmService::class.java).apply {
            action = ACTION_DISMISS
            putExtra(AlarmReceiver.EXTRA_ALARM_ID, alarmId)
        }
        val dismissPendingIntent = PendingIntent.getService(
            this,
            1,
            dismissIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val fullScreenIntent = Intent(this, AlarmActivity::class.java).apply {
            putExtra(AlarmReceiver.EXTRA_ALARM_ID, alarmId)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        }
        val fullScreenPendingIntent = PendingIntent.getActivity(
            this,
            2,
            fullScreenIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle(label)
            .setContentText("Alarm ringing")
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setAutoCancel(false)
            .addAction(android.R.drawable.ic_popup_sync, "Snooze", snoozePendingIntent)
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Dismiss", dismissPendingIntent)
            .setFullScreenIntent(fullScreenPendingIntent, true)
            .build()
    }

    private fun playAlarmSound(soundId: String?) {
        Log.d(TAG, "playAlarmSound: soundId=$soundId")
        try {
            mediaPlayer?.release()

            // The phone's alarm volume may be turned all the way down
            val audioManager = getSystemService(AUDIO_SERVICE) as AudioManager
            val maxVolume = audioManager.getStreamMaxVolume(AudioManager.STREAM_ALARM)
            val currentVolume = audioManager.getStreamVolume(AudioManager.STREAM_ALARM)
            Log.d(TAG, "Alarm stream volume: current=$currentVolume, max=$maxVolume")
            audioManager.setStreamVolume(AudioManager.STREAM_ALARM, maxVolume, 0)

            val audioAttributes = AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build()

            val soundUri = getSoundUri(soundId)
            Log.d(TAG, "Sound URI: $soundUri")

            mediaPlayer = MediaPlayer().apply {
                setAudioAttributes(audioAttributes)

                Log.d(TAG, "Setting data source...")
                setDataSource(this@AlarmService, soundUri)
                isLooping = true
                setVolume(1.0f, 1.0f)
                Log.d(TAG, "Preparing MediaPlayer...")
                prepare()
                Log.d(TAG, "Starting MediaPlayer...")
                start()
                Log.d(TAG, "MediaPlayer started, isPlaying=$isPlaying")
            }
        } catch (e: Exception) {
            Log.e(TAG, "Failed to play alarm sound", e)
        }
    }

    private fun getSoundUri(soundId: String?): Uri {
        // The config plugin renames the files in the same way
        val resourceName = (soundId ?: "argon")
            .lowercase()
            .replace("-", "_")

        Log.d(TAG, "getSoundUri: soundId=$soundId, resourceName=$resourceName")

        val resId = resources.getIdentifier(resourceName, "raw", packageName)
        Log.d(TAG, "Resource ID for '$resourceName': $resId")

        return if (resId != 0) {
            val uri = Uri.parse("android.resource://$packageName/$resId")
            Log.d(TAG, "Using custom sound: $uri")
            uri
        } else {
            val fallbackUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
                ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
            Log.d(TAG, "Using fallback system sound: $fallbackUri")
            fallbackUri
        }
    }

    private fun startVibration() {
        vibrator?.let { v ->
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                v.vibrate(
                    VibrationEffect.createWaveform(VIBRATION_PATTERN, 0)
                )
            } else {
                @Suppress("DEPRECATION")
                v.vibrate(VIBRATION_PATTERN, 0)
            }
        }
    }

    // From the notification. The app's own buttons go through AlarmScheduler, which then only silences
    // this: whether that was a snooze or the end is decided there.

    private fun dismissAlarm() {
        currentAlarmId?.let { AlarmScheduler(this).dismissFromNotification(it) }
        silence()
    }

    private fun snoozeAlarm() {
        currentAlarmId?.let { id ->
            val duration = AlarmStorage(this).getAlarm(id)?.snoozeDurationMinutes ?: 10
            AlarmScheduler(this).setSnooze(id, duration)
        }
        silence()
    }

    private fun silence() {
        ringingAlarmId = null
        currentAlarmId = null
        mediaPlayer?.apply {
            stop()
            release()
        }
        mediaPlayer = null

        vibrator?.cancel()

        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Alarms",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Alarm notifications"
                setBypassDnd(true)
                lockscreenVisibility = Notification.VISIBILITY_PUBLIC
                setSound(null, null) // This service plays it
                enableVibration(false) // And this too
            }

            val notificationManager = getSystemService(NotificationManager::class.java)
            notificationManager.createNotificationChannel(channel)
        }
    }

    override fun onDestroy() {
        ringingAlarmId = null
        mediaPlayer?.release()
        vibrator?.cancel()
        super.onDestroy()
    }
}
