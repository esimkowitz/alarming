package expo.modules.alarm

import android.app.Activity
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.util.Log
import android.view.WindowManager

/** Turns on the display and opens the app over the lock screen. Never seen itself. */
class AlarmActivity : Activity() {
    companion object {
        private const val TAG = "AlarmActivity"
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        Log.d(TAG, "onCreate: Setting up lock screen flags")

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
        }

        // For Android 8.0 and older, and in case the calls above are not enough
        @Suppress("DEPRECATION")
        window.addFlags(
            WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON or
                WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or
                WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
        )

        val alarmId = intent.getStringExtra(AlarmReceiver.EXTRA_ALARM_ID)
        Log.d(TAG, "onCreate: alarmId=$alarmId")

        val launchIntent = packageManager.getLaunchIntentForPackage(packageName)
        if (launchIntent != null) {
            launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
            Log.d(TAG, "onCreate: Launching main app")
            startActivity(launchIntent)
        } else {
            Log.e(TAG, "onCreate: Could not get launch intent for $packageName")
        }

        finish()
    }
}
