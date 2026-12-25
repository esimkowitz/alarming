package expo.modules.alarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import expo.modules.alarm.core.AlarmSound

/** Lets an alarm be heard and shows its notification while the app is closed. Decides nothing. */
class AlarmService : Service() {
    companion object {
        const val CHANNEL_ID = "alarm_channel"
        private const val NOTIFICATION_ID = 1001

        private val mainThread = Handler(Looper.getMainLooper())

        // Only for the main thread
        private var running: AlarmService? = null
        private var wanted: AlarmSound? = null
        private var fadesIn = false
        private var isAppVisible = false

        /** @param sound - Null for silence. Changes nothing if this is what it does already. */
        fun show(context: Context, sound: AlarmSound?, fadesIn: Boolean) {
            if (Looper.myLooper() != mainThread.looper) {
                mainThread.post { show(context, sound, fadesIn) }
                return
            }
            wanted = sound
            this.fadesIn = fadesIn
            val service = running
            if (service != null) {
                service.update()
            } else if (sound != null) {
                try {
                    ContextCompat.startForegroundService(context, Intent(context, AlarmService::class.java))
                } catch (e: Exception) {
                    // The alarm's backup tries again
                    Log.e("AlarmService", "Could not start", e)
                }
            }
        }

        /** The app says it all itself, so there the notification only takes up room. */
        fun setAppVisible(isVisible: Boolean) {
            if (Looper.myLooper() != mainThread.looper) {
                mainThread.post { setAppVisible(isVisible) }
                return
            }
            if (isAppVisible == isVisible) return
            isAppVisible = isVisible
            running?.apply { shown?.let { startForeground(NOTIFICATION_ID, notification(it)) } }
        }
    }

    private lateinit var player: AlarmPlayer
    private var shown: AlarmSound? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        player = AlarmPlayer(this)
        createNotificationChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        // Android ends the app if this does not follow, even if the alarm was answered meanwhile
        if (shown == null) startForeground(NOTIFICATION_ID, notification(wanted))
        running = this
        update()
        return START_NOT_STICKY
    }

    private fun update() {
        val sound = wanted
        val before = shown
        if (sound == before && sound != null) return
        shown = sound

        if (sound == null) {
            running = null
            player.stop()
            stopForeground(STOP_FOREGROUND_REMOVE)
            stopSelf()
            return
        }

        startForeground(NOTIFICATION_ID, notification(sound))
        // The same alarm goes on sounding when its challenge starts, and when that takes too long
        if (sound.plan != before?.plan) player.play(sound.plan, fadesIn) else player.endFade(sound.plan)
        player.vibrate(sound.isRinging)
    }

    override fun onDestroy() {
        if (running === this) running = null
        player.stop()
        super.onDestroy()
    }

    // MARK: - Notification

    private fun notification(sound: AlarmSound?): Notification {
        val builder = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .setOngoing(true)
        if (sound == null) return builder.build()

        val id = sound.plan.id
        builder
            .setContentTitle(if (sound.isChecking) "Still up?" else sound.plan.label)
            .setContentText(
                when {
                    sound.isChecking -> "Tell the app that you’re up"
                    sound.isRinging -> "Your alarm is ringing"
                    else -> "Finish the challenge to stop it"
                }
            )
            .setContentIntent(openApp(id, AlarmActivity.Reason.OPEN))
        // It must not slide over the ringing screen or the challenge
        if (!sound.isRinging || isAppVisible) builder.setSilent(true)
        if (!sound.isRinging) return builder.build()

        if (!isAppVisible) builder.setFullScreenIntent(openApp(id, AlarmActivity.Reason.RING), true)
        if (sound.canSnooze) {
            builder.addAction(0, "Snooze", broadcast(AlarmReceiver.ACTION_SNOOZE, id))
        }
        when {
            sound.isChecking -> builder.addAction(0, "Answer", openApp(id, AlarmActivity.Reason.STOP))
            sound.needsApp -> builder.addAction(0, "Start challenge", openApp(id, AlarmActivity.Reason.STOP))
            else -> builder.addAction(0, "Stop", broadcast(AlarmReceiver.ACTION_STOP, id))
        }
        return builder.build()
    }

    private fun broadcast(action: String, id: String) = PendingIntent.getBroadcast(
        this,
        0,
        AlarmReceiver.intent(this, action, id),
        PendingIntent.FLAG_IMMUTABLE
    )

    private fun openApp(id: String, reason: AlarmActivity.Reason) = PendingIntent.getActivity(
        this,
        0,
        AlarmActivity.intent(this, id, reason),
        PendingIntent.FLAG_IMMUTABLE
    )

    private fun createNotificationChannel() {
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
        getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
    }
}
