package expo.modules.alarm

import android.content.Context
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.Promise

class ExpoAlarmModule : Module() {
    private val context: Context
        get() = appContext.reactContext ?: throw IllegalStateException("React context not available")

    private val scheduler: AlarmScheduler by lazy {
        AlarmScheduler(context)
    }

    override fun definition() = ModuleDefinition {
        Name("ExpoAlarm")

        Events("onAlarmFired")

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
    }

    /**
     * Emit alarm fired event to JavaScript
     */
    fun emitAlarmFired(event: Map<String, Any?>) {
        sendEvent("onAlarmFired", event)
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
