package expo.modules.alarm

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.util.Log
import expo.modules.alarm.core.AlarmPlan
import expo.modules.alarm.core.Volume

/**
 * Plays the sound of an alarm, at a share of the phone's alarm volume, and vibrates. Only for the main
 * thread.
 */
class AlarmPlayer(private val context: Context) {
    companion object {
        private const val TAG = "AlarmPlayer"
        private const val FADE_STEP_MS = 100L

        // In milliseconds: the wait before it starts, then on and off
        private val VIBRATION_PATTERN = longArrayOf(0, 500, 500)

        private val ATTRIBUTES = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()
    }

    private val volume = PhoneVolume(context)
    private val vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        context.getSystemService(VibratorManager::class.java).defaultVibrator
    } else {
        @Suppress("DEPRECATION")
        context.getSystemService(Vibrator::class.java)
    }

    private val handler = Handler(Looper.getMainLooper())
    private var player: MediaPlayer? = null

    fun play(plan: AlarmPlan, fadesIn: Boolean) {
        stopSound()
        volume.raiseIfVeryLow()

        val systemSound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
        // The system's alarm sound if the alarm's own does not work
        player = listOfNotNull(soundUri(plan.sound), systemSound).firstNotNullOfOrNull(::start)

        val fadeInSeconds = if (fadesIn) plan.fadeInSeconds else 0
        fade(plan.volume, fadeInSeconds, SystemClock.elapsedRealtime())
    }

    private fun start(uri: Uri): MediaPlayer? {
        val player = MediaPlayer()
        return try {
            player.setAudioAttributes(ATTRIBUTES)
            player.setWakeMode(context, PowerManager.PARTIAL_WAKE_LOCK)
            player.setDataSource(context, uri)
            player.isLooping = true
            player.setVolume(0f, 0f) // Until the first step of the fade
            player.prepare()
            player.start()
            player
        } catch (e: Exception) {
            Log.e(TAG, "Could not play $uri", e)
            player.release()
            null
        }
    }

    private fun fade(volume: Int, fadeInSeconds: Int, startedAt: Long) {
        val elapsed = SystemClock.elapsedRealtime() - startedAt
        val gain = Volume.gain(volume, fadeInSeconds, elapsed)
        player?.setVolume(gain, gain)
        if (elapsed < fadeInSeconds * 1000L) {
            handler.postDelayed({ fade(volume, fadeInSeconds, startedAt) }, FADE_STEP_MS)
        }
    }

    /** Someone who has pressed Stop is awake, and the sound only has to keep them so. */
    fun endFade(plan: AlarmPlan) {
        handler.removeCallbacksAndMessages(null)
        fade(plan.volume, 0, 0)
    }

    fun vibrate(isOn: Boolean) {
        if (isOn) {
            // Android ignores other vibrations while the app is not on screen
            @Suppress("DEPRECATION")
            vibrator.vibrate(VibrationEffect.createWaveform(VIBRATION_PATTERN, 0), ATTRIBUTES)
        } else {
            vibrator.cancel()
        }
    }

    fun stop() {
        stopSound()
        vibrate(false)
        volume.putBack()
    }

    private fun stopSound() {
        handler.removeCallbacksAndMessages(null)
        player?.release()
        player = null
    }

    private fun soundUri(soundId: String): Uri? {
        // The config plugin renames the files in the same way
        val name = soundId.lowercase().replace("-", "_")
        val resource = context.resources.getIdentifier(name, "raw", context.packageName)
        return if (resource == 0) null else Uri.parse("android.resource://${context.packageName}/$resource")
    }
}

/** The phone's own alarm volume, which every alarm follows. */
class PhoneVolume(context: Context) {
    private val audio = context.getSystemService(AudioManager::class.java)
    private val store = AlarmStore(context)

    private val max get() = audio.getStreamMaxVolume(AudioManager.STREAM_ALARM)
    private val lowestGood get() = Volume.lowestGood(max)
    private var current
        get() = audio.getStreamVolume(AudioManager.STREAM_ALARM)
        set(value) {
            try {
                audio.setStreamVolume(AudioManager.STREAM_ALARM, value, 0)
            } catch (e: SecurityException) {
                Log.w("PhoneVolume", "Could not change the alarm volume", e)
            }
        }

    val isVeryLow: Boolean get() = current < lowestGood

    /** Half, which is loud on most phones but leaves the choice to the user. */
    fun raiseToHalf() {
        current = maxOf(lowestGood, max / 2)
    }

    /** Android 17 may ignore this while the app is closed. The app warns about it beforehand. */
    fun raiseIfVeryLow() {
        if (!isVeryLow) return
        // Saved first, so that it is also put back if the app ends while the alarm rings
        store.volumeBefore = current
        current = lowestGood
    }

    /** Leaves it if the user has changed it since. */
    fun putBack() {
        val before = store.volumeBefore ?: return
        if (current == lowestGood) current = before
        store.volumeBefore = null
    }
}
