package expo.modules.alarm

import android.app.Activity
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.util.Log
import android.view.WindowManager

/**
 * Transparent activity that shows over the lock screen and turns on the display.
 * This activity immediately forwards to the main app with alarm intent extras.
 */
class AlarmActivity : Activity() {
    companion object {
        private const val TAG = "AlarmActivity"
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        Log.d(TAG, "onCreate: Setting up lock screen flags")

        // Show over lock screen and turn on display
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
        }

        // Also set window flags for older APIs and as backup
        @Suppress("DEPRECATION")
        window.addFlags(
            WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
            WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON or
            WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or
            WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
        )

        // Get alarm ID from intent
        val alarmId = intent.getStringExtra(AlarmReceiver.EXTRA_ALARM_ID)
        Log.d(TAG, "onCreate: alarmId=$alarmId")

        // Launch main app with alarm intent
        val launchIntent = packageManager.getLaunchIntentForPackage(packageName)
        if (launchIntent != null) {
            launchIntent.putExtra(AlarmReceiver.EXTRA_ALARM_ID, alarmId)
            launchIntent.putExtra("alarmRinging", true)
            launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
            Log.d(TAG, "onCreate: Launching main app")
            startActivity(launchIntent)
        } else {
            Log.e(TAG, "onCreate: Could not get launch intent for $packageName")
        }

        // Finish this transparent activity
        finish()
    }
}
