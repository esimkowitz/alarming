package expo.modules.alarm

import android.app.Activity
import android.app.Application
import android.app.KeyguardManager
import android.content.Context
import android.content.pm.PackageManager
import android.os.Bundle
import android.util.Log
import expo.modules.alarm.core.AlarmSession
import expo.modules.kotlin.Promise
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Connects JavaScript to `AlarmEngine`, which does all the work. */
class ExpoAlarmModule : Module() {
    private val context: Context
        get() = appContext.reactContext ?: throw IllegalStateException("React context not available")

    private val engine by lazy { AlarmEngine.get(context) }
    private val volume by lazy { PhoneVolume(context) }

    private val keyguard get() = context.getSystemService(KeyguardManager::class.java)
    private val screenAccess by lazy { ScreenAccess(context, appContext.permissions) }

    private val application get() = context.applicationContext as Application
    private val visibility by lazy { Visibility(engine) }
    private val sendSession = { session: AlarmSession? ->
        sendEvent("onSessionChange", mapOf("session" to session?.toMap()))
    }

    override fun definition() = ModuleDefinition {
        Name("ExpoAlarm")

        Events("onSessionChange")

        OnCreate {
            engine.onSessionChange.set(sendSession)
            application.registerActivityLifecycleCallbacks(visibility)
            // The app was just opened
            visibility.change(isVisible = true)
        }

        OnDestroy {
            engine.onSessionChange.compareAndSet(sendSession, null)
            application.unregisterActivityLifecycleCallbacks(visibility)
            AlarmService.setAppVisible(false)
        }

        // Android gives this permission itself, or takes it back in Settings. There is nothing to ask.
        AsyncFunction("getAuthorizationStatus") { authorization }
        AsyncFunction("requestAuthorization") { authorization }

        AsyncFunction("scheduleAlarm") { config: AlarmConfigRecord -> engine.set(config.plan) }

        AsyncFunction("cancelAlarm") { id: String -> engine.remove(id) }

        AsyncFunction("syncAlarms") { configs: List<AlarmConfigRecord> ->
            engine.sync(configs.map { it.plan })
        }

        AsyncFunction("getSession") { engine.session?.toMap() }

        AsyncFunction("snoozeAlarm") { id: String -> engine.snooze(id) }

        AsyncFunction("stopAlarm") { id: String -> engine.stop(id) }

        AsyncFunction("finishChallenge") { id: String, number: Int, details: String? ->
            engine.finishChallenge(id, number, details)
        }

        AsyncFunction("confirmAwake") { id: String -> engine.confirmAwake(id) }

        AsyncFunction("setChallengeSound") { id: String, isOn: Boolean -> engine.setChallengeSound(id, isOn) }

        AsyncFunction("extendChallengeDeadline") { id: String -> engine.extendChallenge(id) }

        AsyncFunction("getWakeLog") { engine.log.map { it.toMap() } }

        AsyncFunction("removeFromWakeLog") { ids: List<String> -> engine.removeFromLog(ids.toSet()) }

        AsyncFunction("isAlarmVolumeVeryLow") { volume.isVeryLow }

        AsyncFunction("raiseAlarmVolume") { volume.raiseToHalf() }

        AsyncFunction("getScreenAccess") { promise: Promise -> screenAccess.get(promise::resolve) }

        AsyncFunction("requestScreenAccess") { promise: Promise -> screenAccess.request(promise::resolve) }

        AsyncFunction("openScreenSettings") { screenAccess.openSettings() }

        // At once, so that a list never changes after it is shown
        Function("hasNfc") { context.packageManager.hasSystemFeature(PackageManager.FEATURE_NFC) }

        AsyncFunction("startTrip") { engine.startTrip() }

        AsyncFunction("isPhoneLocked") { keyguard.isKeyguardLocked }

        AsyncFunction("unlockPhone") { promise: Promise ->
            keyguard.requestDismissKeyguard(
                appContext.throwingActivity,
                object : KeyguardManager.KeyguardDismissCallback() {
                    override fun onDismissSucceeded() = promise.resolve(true)

                    override fun onDismissCancelled() = promise.resolve(false)

                    override fun onDismissError() = promise.resolve(false)
                }
            )
        }.runOnQueue(Queues.MAIN)
    }

    private val authorization get() = if (engine.isAllowed) "authorized" else "denied"
}

private fun AlarmSession.toMap() = mapOf(
    "alarmId" to alarmId,
    "phase" to phase.name.lowercase(),
    "snoozesLeft" to snoozesLeft,
    "challengesDone" to challengesDone,
    "deadline" to deadline?.toEpochMilli()?.toDouble(),
    // The sound of a challenge plays at the alarm volume, which was raised when it rang
    "soundIsQuiet" to false,
    "soundInChallenge" to soundInChallenge,
    "asksForChallenge" to asksForChallenge
)

/**
 * Tells the engine when the app is left. Stopped, not only paused, so that a question about a
 * permission in the middle of a challenge does not count.
 */
private class Visibility(private val engine: AlarmEngine) : Application.ActivityLifecycleCallbacks {
    fun change(isVisible: Boolean) {
        AlarmService.setAppVisible(isVisible)
        try {
            if (isVisible) engine.returnToApp() else engine.leaveApp()
        } catch (e: Exception) {
            Log.e("ExpoAlarm", "Could not follow the app", e)
        }
    }

    override fun onActivityStarted(activity: Activity) {
        if (activity !is AlarmActivity) change(isVisible = true)
    }

    override fun onActivityStopped(activity: Activity) {
        if (activity !is AlarmActivity && !activity.isChangingConfigurations) change(isVisible = false)
    }

    override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) = Unit

    override fun onActivityResumed(activity: Activity) = Unit

    override fun onActivityPaused(activity: Activity) = Unit

    override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) = Unit

    override fun onActivityDestroyed(activity: Activity) = Unit
}
