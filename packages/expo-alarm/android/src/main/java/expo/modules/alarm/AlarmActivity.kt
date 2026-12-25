package expo.modules.alarm

import android.app.Activity
import android.app.KeyguardManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Bundle
import android.os.UserManager
import android.util.Log

/**
 * Turns on the display and opens the app over the lock screen. Never seen itself.
 *
 * Also behind the button that starts a challenge, as only an activity may open the app from there.
 *
 * After a restart, Android keeps the app closed until the phone is unlocked for the first time. Until
 * then the alarm has only its notification, and what needs the app asks to unlock the phone.
 */
class AlarmActivity : Activity() {
    enum class Reason {
        /** The alarm rings, and nobody has touched the phone yet. */
        RING,

        /** The notification was tapped. */
        OPEN,

        /** Stop the alarm first, which starts its challenge. */
        STOP
    }

    companion object {
        fun intent(context: Context, alarmId: String, reason: Reason): Intent =
            Intent(context, AlarmActivity::class.java)
                .setAction(reason.name)
                .setData(alarmUri(alarmId))
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    }

    private var unlocked: BroadcastReceiver? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setShowWhenLocked(true)
        setTurnScreenOn(true)

        if (intent.action == Reason.STOP.name) {
            try {
                intent.data?.schemeSpecificPart?.let(AlarmEngine.get(this)::stop)
            } catch (e: Exception) {
                // It goes on ringing, and the app shows that
                Log.e("AlarmActivity", "Could not stop the alarm", e)
            }
        }

        when {
            getSystemService(UserManager::class.java).isUserUnlocked -> openApp()

            // The lock screen shows the notification, with its buttons
            intent.action == Reason.RING.name -> finish()

            else -> openAppOnceUnlocked()
        }
    }

    override fun onDestroy() {
        unlocked?.let(::unregisterReceiver)
        super.onDestroy()
    }

    private fun openApp() {
        packageManager.getLaunchIntentForPackage(packageName)?.let {
            startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP))
        }
        finish()
    }

    private fun openAppOnceUnlocked() {
        val receiver = object : BroadcastReceiver() {
            override fun onReceive(context: Context, intent: Intent) = openApp()
        }
        // Only the system can send this
        registerReceiver(receiver, IntentFilter(Intent.ACTION_USER_UNLOCKED))
        unlocked = receiver

        getSystemService(KeyguardManager::class.java).requestDismissKeyguard(
            this,
            object : KeyguardManager.KeyguardDismissCallback() {
                override fun onDismissCancelled() = finish()

                override fun onDismissError() = finish()
            }
        )
    }
}
