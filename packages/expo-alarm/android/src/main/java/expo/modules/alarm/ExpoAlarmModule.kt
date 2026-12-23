package expo.modules.alarm

import android.content.Context
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.Promise

class ExpoAlarmModule : Module() {
    private val context: Context
        get() = appContext.reactContext ?: throw IllegalStateException("React context not available")

    private val scheduler: AlarmScheduler by lazy {
        AlarmScheduler(context).also { it.eventEmitter = ::emitChallengeStarted }
    }

    private val storage: AlarmStorage by lazy {
        AlarmStorage(context)
    }

    override fun definition() = ModuleDefinition {
        Name("ExpoAlarm")

        Events("onAlarmFired", "onChallengeStarted")

        // Initialize event emitter for AlarmReceiver to use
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

        AsyncFunction("getScheduledAlarms") {
            scheduler.getScheduledAlarms()
        }

        AsyncFunction("getScheduledAlarm") { id: String ->
            scheduler.getScheduledAlarm(id)
        }

        // MARK: - Snooze / Dismiss

        AsyncFunction("snoozeAlarm") { id: String, durationMinutes: Int ->
            scheduler.snoozeAlarm(id, durationMinutes)
        }

        AsyncFunction("dismissAlarm") { id: String ->
            scheduler.dismissAlarm(id)
        }

        // MARK: - Challenge Support

        AsyncFunction("stopAlarm") { id: String, hasChallenge: Boolean ->
            scheduler.stopAlarm(id, hasChallenge)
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

        Function("getChallengeStartTime") {
            storage.getChallengeStartTime()
        }

        Function("clearChallengeState") {
            scheduler.clearChallengeState()
        }
    }

    /**
     * Emit alarm fired event to JavaScript
     */
    fun emitAlarmFired(event: Map<String, Any?>) {
        sendEvent("onAlarmFired", event)
    }

    /**
     * Emit challenge started event to JavaScript
     */
    private fun emitChallengeStarted(eventName: String, event: Map<String, Any?>) {
        if (eventName == "onChallengeStarted") {
            sendEvent("onChallengeStarted", event)
        }
    }
}

/**
 * Singleton to allow AlarmReceiver to emit events to JavaScript
 */
object AlarmEventEmitter {
    private var module: ExpoAlarmModule? = null

    fun initialize(module: ExpoAlarmModule) {
        this.module = module
    }

    fun emit(event: Map<String, Any?>) {
        module?.emitAlarmFired(event)
    }
}
