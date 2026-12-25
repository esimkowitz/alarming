package expo.modules.alarm

import android.app.Activity
import android.content.Context
import android.os.Bundle
import android.view.WindowManager
import expo.modules.core.interfaces.Package
import expo.modules.core.interfaces.ReactActivityLifecycleListener

/** Found by Expo's autolinking, by its name. */
class ExpoAlarmPackage : Package {
    override fun createReactActivityLifecycleListeners(activityContext: Context) = listOf(LockScreen())
}

/**
 * Lets the app be seen without unlocking the phone, but only while an alarm needs the user. At all
 * other times, everyone who picks up the phone could change the alarms.
 */
class LockScreen : ReactActivityLifecycleListener {
    private var follow: ((Boolean) -> Unit)? = null

    override fun onCreate(activity: Activity, savedInstanceState: Bundle?) {
        val engine = AlarmEngine.get(activity)
        follow = { needsUser -> activity.runOnUiThread { update(activity, needsUser) } }
        engine.onNeedsUserChange.set(follow)
        update(activity, engine.needsUser)
    }

    override fun onDestroy(activity: Activity) {
        AlarmEngine.get(activity).onNeedsUserChange.compareAndSet(follow, null)
    }

    private fun update(activity: Activity, needsUser: Boolean) {
        activity.setShowWhenLocked(needsUser)
        activity.setTurnScreenOn(needsUser)
        // If it went dark on the way to a code, that would count as leaving the app
        val flag = WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
        if (needsUser) activity.window.addFlags(flag) else activity.window.clearFlags(flag)
    }
}
