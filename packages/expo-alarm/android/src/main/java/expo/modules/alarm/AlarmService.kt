package expo.modules.alarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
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

/**
 * Foreground service that plays alarm sound and shows notification.
 */
class AlarmService : Service() {
    companion object {
        private const val TAG = "AlarmService"
        const val ACTION_START = "expo.modules.alarm.START"
        const val ACTION_STOP = "expo.modules.alarm.STOP"
        const val ACTION_SNOOZE = "expo.modules.alarm.SNOOZE"
        const val ACTION_DISMISS = "expo.modules.alarm.DISMISS"

        private const val CHANNEL_ID = "alarm_channel"
        private const val NOTIFICATION_ID = 1001

        // Vibration pattern: wait 0ms, vibrate 500ms, wait 500ms, repeat
        private val VIBRATION_PATTERN = longArrayOf(0, 500, 500)

        /** The alarm that sounds now, for an app that starts in the middle of it */
        @Volatile
        var ringingAlarmId: String? = null
            private set
    }

    private var mediaPlayer: MediaPlayer? = null
    private var vibrator: Vibrator? = null
    private var currentAlarmId: String? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()

        // Get vibrator service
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
            ACTION_STOP, ACTION_DISMISS -> stopAlarm()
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

        // Build notification with snooze/dismiss actions
        Log.d(TAG, "Building notification...")
        val notification = buildNotification(alarmId, label)

        // Start as foreground service
        Log.d(TAG, "Starting foreground service...")
        startForeground(NOTIFICATION_ID, notification)
        Log.d(TAG, "Foreground service started")

        // Start audio playback
        Log.d(TAG, "Starting audio playback...")
        playAlarmSound(soundId)

        // Start vibration
        Log.d(TAG, "Starting vibration...")
        startVibration()
        Log.d(TAG, "Alarm started successfully")
    }

    private fun buildNotification(alarmId: String, label: String): Notification {
        // Snooze action
        val snoozeIntent = Intent(this, AlarmService::class.java).apply {
            action = ACTION_SNOOZE
            putExtra(AlarmReceiver.EXTRA_ALARM_ID, alarmId)
        }
        val snoozePendingIntent = PendingIntent.getService(
            this, 0, snoozeIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        // Dismiss action
        val dismissIntent = Intent(this, AlarmService::class.java).apply {
            action = ACTION_DISMISS
            putExtra(AlarmReceiver.EXTRA_ALARM_ID, alarmId)
        }
        val dismissPendingIntent = PendingIntent.getService(
            this, 1, dismissIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        // Full screen intent to launch AlarmActivity (shows over lock screen)
        val fullScreenIntent = Intent(this, AlarmActivity::class.java).apply {
            putExtra(AlarmReceiver.EXTRA_ALARM_ID, alarmId)
            putExtra("alarmRinging", true)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        }
        Log.d(TAG, "buildNotification: fullScreenIntent targeting AlarmActivity")

        val fullScreenPendingIntent = fullScreenIntent?.let {
            PendingIntent.getActivity(
                this, 2, it,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
        }
        Log.d(TAG, "buildNotification: fullScreenPendingIntent=${fullScreenPendingIntent != null}")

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
            .apply {
                fullScreenPendingIntent?.let {
                    setFullScreenIntent(it, true)
                }
            }
            .build()
    }

    private fun playAlarmSound(soundId: String?) {
        Log.d(TAG, "playAlarmSound: soundId=$soundId")
        try {
            mediaPlayer?.release()

            // Maximize alarm stream volume to ensure alarm is audible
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

                // Load custom sound from resources
                Log.d(TAG, "Setting data source...")
                setDataSource(this@AlarmService, soundUri)
                isLooping = true
                setVolume(1.0f, 1.0f)
                Log.d(TAG, "Preparing MediaPlayer...")
                prepare()
                Log.d(TAG, "Starting MediaPlayer...")
                start()
                Log.d(TAG, "MediaPlayer started, isPlaying=${isPlaying}")
            }
        } catch (e: Exception) {
            Log.e(TAG, "Failed to play alarm sound", e)
        }
    }

    private fun getSoundUri(soundId: String?): Uri {
        // Convert soundId to Android resource name (lowercase, underscores)
        val resourceName = (soundId ?: "bell")
            .lowercase()
            .replace("-", "_")

        Log.d(TAG, "getSoundUri: soundId=$soundId, resourceName=$resourceName")

        // Try to find in res/raw
        val resId = resources.getIdentifier(resourceName, "raw", packageName)
        Log.d(TAG, "Resource ID for '$resourceName': $resId")

        return if (resId != 0) {
            val uri = Uri.parse("android.resource://$packageName/$resId")
            Log.d(TAG, "Using custom sound: $uri")
            uri
        } else {
            // Fallback to system alarm sound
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

    private fun stopAlarm() {
        ringingAlarmId = null
        mediaPlayer?.apply {
            stop()
            release()
        }
        mediaPlayer = null

        vibrator?.cancel()

        currentAlarmId?.let { id ->
            val scheduler = AlarmScheduler(this)
            scheduler.dismissAlarm(id)
        }

        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    private fun snoozeAlarm() {
        ringingAlarmId = null
        mediaPlayer?.apply {
            stop()
            release()
        }
        mediaPlayer = null

        vibrator?.cancel()

        currentAlarmId?.let { id ->
            val scheduler = AlarmScheduler(this)
            val storage = AlarmStorage(this)
            val alarm = storage.getAlarm(id)
            val snoozeDuration = alarm?.snoozeDurationMinutes ?: 10
            scheduler.snoozeAlarm(id, snoozeDuration)
        }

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
                setSound(null, null) // We handle sound ourselves
                enableVibration(false) // We handle vibration ourselves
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
