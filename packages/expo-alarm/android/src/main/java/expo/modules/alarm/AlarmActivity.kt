package expo.modules.alarm

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.util.Log
import android.view.WindowManager

/**
 * Turns on the display and opens the app over the lock screen. Never seen itself.
 *
 * Also behind the button that starts a challenge, as only an activity may open the app from there.
 */
class AlarmActivity : Activity() {
    companion object {
        private const val ACTION_STOP = "STOP"

        /** @param stops - Whether to stop the alarm first, which starts its challenge */
        fun intent(context: Context, alarmId: String, stops: Boolean): Intent =
            Intent(context, AlarmActivity::class.java)
                .setAction(if (stops) ACTION_STOP else null)
                .setData(alarmUri(alarmId))
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        setShowWhenLocked(true)
        setTurnScreenOn(true)

        @Suppress("DEPRECATION")
        window.addFlags(
            WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or
                WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
        )

        if (intent.action == ACTION_STOP) {
            try {
                intent.data?.schemeSpecificPart?.let(AlarmEngine.get(this)::stop)
            } catch (e: Exception) {
                // It goes on ringing, and the app shows that
                Log.e("AlarmActivity", "Could not stop the alarm", e)
            }
        }

        packageManager.getLaunchIntentForPackage(packageName)?.let {
            startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP))
        }
        finish()
    }
}
