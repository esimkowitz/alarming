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

    private val wakeLog: WakeLog by lazy {
        WakeLog(context)
    }

    override fun definition() = ModuleDefinition {
        Name("ExpoAlarm")

        Events("onAlarmFired", "onChallengeStarted", "onWakeLogChange")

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

        AsyncFunction("syncAlarms") { configs: List<AlarmConfigRecord> ->
            scheduler.syncAlarms(configs)
        }

        // MARK: - While an alarm rings

        AsyncFunction("snoozeAlarm") { id: String, durationMinutes: Int ->
            scheduler.snoozeAlarm(id, durationMinutes)
        }

        AsyncFunction("stopAlarm") { id: String, hasChallenge: Boolean ->
            scheduler.stopAlarm(id, hasChallenge)
            if (hasChallenge) sendEvent("onChallengeStarted", mapOf("alarmId" to id))
        }

        AsyncFunction("extendChallengeDeadline") { id: String ->
            scheduler.extendChallengeDeadline(id)
        }

        AsyncFunction("finishChallenge") { id: String, number: Int, details: String? ->
            scheduler.finishChallenge(id, number, details)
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

        // MARK: - Wake log

        AsyncFunction("getWakeLog") {
            wakeLog.events.map { it.toMap() }
        }

        AsyncFunction("removeFromWakeLog") { ids: List<String> ->
            wakeLog.remove(ids)
        }
    }

    fun emitWakeLogChange() {
        sendEvent("onWakeLogChange")
    }

    fun emitAlarmFired(alarmId: String) {
        sendEvent("onAlarmFired", mapOf("id" to alarmId))
    }
}

/** Lets the other classes tell JavaScript about an alarm, if the app is running. */
object AlarmEventEmitter {
    private var module: ExpoAlarmModule? = null

    fun initialize(module: ExpoAlarmModule) {
        this.module = module
    }

    fun emitAlarmFired(alarmId: String) {
        module?.emitAlarmFired(alarmId)
    }

    fun emitWakeLogChange() {
        module?.emitWakeLogChange()
    }
}
