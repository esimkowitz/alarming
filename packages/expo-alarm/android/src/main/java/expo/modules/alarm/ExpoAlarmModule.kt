package expo.modules.alarm

import android.content.Context
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ExpoAlarmModule : Module() {
    private val context: Context
        get() = appContext.reactContext ?: throw IllegalStateException("React context not available")

    private val scheduler: AlarmScheduler by lazy {
        AlarmScheduler(context)
    }

    private val storage: AlarmStorage by lazy {
        AlarmStorage(context)
    }

    override fun definition() = ModuleDefinition {
        Name("ExpoAlarm")

        Events("onAlarmFired", "onChallengeStarted")

        OnCreate {
            AlarmEventEmitter.initialize(this@ExpoAlarmModule)
        }

        // MARK: - Authorization

        AsyncFunction("getAuthorizationStatus") {
            scheduler.getAuthorizationStatus()
        }

        AsyncFunction("requestAuthorization") { promise: Promise ->
            scheduler.requestAuthorization(promise)
        }

        // MARK: - Alarm Management

        AsyncFunction("scheduleAlarm") { config: AlarmConfigRecord ->
            scheduler.scheduleAlarm(config)
        }

        AsyncFunction("cancelAlarm") { id: String ->
            scheduler.cancelAlarm(id)
        }

        AsyncFunction("cancelAllAlarms") {
            scheduler.cancelAllAlarms()
        }

        // MARK: - Snooze / Dismiss

        AsyncFunction("snoozeAlarm") { id: String, durationMinutes: Int ->
            scheduler.snoozeAlarm(id, durationMinutes)
        }

        AsyncFunction("dismissAlarm") { id: String ->
            scheduler.dismissAlarm(id)
        }

        // MARK: - Challenge

        AsyncFunction("stopAlarm") { id: String, hasChallenge: Boolean ->
            scheduler.stopAlarm(id, hasChallenge)
            if (hasChallenge) sendEvent("onChallengeStarted", mapOf("alarmId" to id))
        }

        AsyncFunction("extendChallengeDeadline") { id: String ->
            scheduler.extendChallengeDeadline(id)
        }

        AsyncFunction("scheduleChallengeSnooze") { id: String, soundId: String ->
            scheduler.scheduleChallengeSnooze(id, soundId)
        }

        Function("getRingingAlarmId") {
            AlarmService.ringingAlarmId
        }

        Function("getPendingChallengeAlarmId") {
            storage.getPendingChallengeAlarmId()
        }

        Function("clearChallengeState") {
            scheduler.clearChallengeState()
        }
    }

    fun emitAlarmFired(alarmId: String) {
        sendEvent("onAlarmFired", mapOf("id" to alarmId))
    }
}

/** Lets AlarmReceiver tell JavaScript about an alarm, if the app is running. */
object AlarmEventEmitter {
    private var module: ExpoAlarmModule? = null

    fun initialize(module: ExpoAlarmModule) {
        this.module = module
    }

    fun emitAlarmFired(alarmId: String) {
        module?.emitAlarmFired(alarmId)
    }
}
