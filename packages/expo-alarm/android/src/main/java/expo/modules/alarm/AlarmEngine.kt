package expo.modules.alarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import expo.modules.alarm.core.AlarmEffect
import expo.modules.alarm.core.AlarmPlan
import expo.modules.alarm.core.AlarmRecord
import expo.modules.alarm.core.AlarmRules
import expo.modules.alarm.core.AlarmSession
import expo.modules.alarm.core.Outcome
import expo.modules.alarm.core.Slot
import expo.modules.alarm.core.WakeEvent
import expo.modules.alarm.core.sessionOf
import expo.modules.alarm.core.soundOf
import java.time.Instant
import java.time.ZoneId
import java.util.concurrent.atomic.AtomicReference

/**
 * Carries out in Android what `AlarmRules` decides, and remembers where each alarm is. The only thing
 * that changes an alarm.
 *
 * Everything here must work without JavaScript, as the app is usually closed when an alarm rings. The
 * receiver, the notification and the app all call it on different threads, so it does one thing at a
 * time.
 */
class AlarmEngine private constructor(private val context: Context) {
    companion object {
        private const val WAKE_LOCK_MS = 10_000L

        private var instance: AlarmEngine? = null

        fun get(context: Context): AlarmEngine = synchronized(this) {
            instance ?: AlarmEngine(context.applicationContext).also { instance = it }
        }
    }

    // An old screen may be destroyed after the next one was created. So whoever stops following uses
    // `compareAndSet`, which leaves the next one's callback alone.

    val onSessionChange = AtomicReference<((AlarmSession?) -> Unit)?>()

    /** Follows `needsUser`, for the app's window. */
    val onNeedsUserChange = AtomicReference<((Boolean) -> Unit)?>()

    private val alarmManager = context.getSystemService(AlarmManager::class.java)
    private val store = AlarmStore(context)
    private var records = store.loadAlarms()
    private var lastSession = sessionOf(records)

    val isAllowed: Boolean
        get() = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarmManager.canScheduleExactAlarms()

    val session: AlarmSession?
        @Synchronized get() = sessionOf(records)

    /** Whether there is something to answer or solve now. */
    val needsUser: Boolean
        get() = session.needsUser

    // MARK: - Alarms

    @Synchronized
    fun set(plan: AlarmPlan) {
        val outcome = rules().set(plan, replacing = records.find { it.plan.id == plan.id })
        apply(records.filter { it.plan.id != plan.id } + outcome.record, mapOf(plan.id to outcome.effects))
    }

    @Synchronized
    fun remove(id: String) {
        val record = records.find { it.plan.id == id } ?: return
        apply(records - record, mapOf(id to rules().remove(record)))
    }

    /** Returns the one-time alarms that are done and should be switched off. */
    @Synchronized
    fun sync(plans: List<AlarmPlan>): List<String> {
        val result = rules().sync(plans, records)
        apply(result.records, result.effects)
        return result.finished
    }

    /** Sets everything again, after Android has dropped it. */
    @Synchronized
    fun restore() = updateAll { restore(it) }

    // MARK: - What happens to them

    @Synchronized
    fun due(id: String, slot: Slot) = update(id) { due(it, slot) }

    @Synchronized
    fun stop(id: String) = update(id) { stop(it) }

    @Synchronized
    fun snooze(id: String) = update(id) { snooze(it) }

    @Synchronized
    fun extendChallenge(id: String) = update(id) { extendChallenge(it) }

    @Synchronized
    fun setChallengeSound(id: String, isOn: Boolean) = update(id) { setChallengeSound(it, isOn) }

    @Synchronized
    fun finishChallenge(id: String, number: Int, details: String?) = update(id) { finishChallenge(it, number, details) }

    @Synchronized
    fun confirmAwake(id: String) = update(id) { confirmAwake(it) }

    @Synchronized
    fun leaveApp() = updateAll { leaveApp(it) }

    @Synchronized
    fun startTrip() = updateAll { startTrip(it) }

    @Synchronized
    fun returnToApp() = updateAll { returnToApp(it) }

    // MARK: - Log

    val log: List<WakeEvent>
        @Synchronized get() = store.log

    @Synchronized
    fun removeFromLog(ids: Set<String>) = store.removeFromLog(ids)

    // MARK: - Doing the work

    private fun rules() = AlarmRules(Instant.now(), ZoneId.systemDefault())

    private fun update(id: String, rule: AlarmRules.(AlarmRecord) -> Outcome) {
        val record = records.find { it.plan.id == id } ?: return
        val outcome = rules().rule(record)
        apply(records.map { if (it === record) outcome.record else it }, mapOf(id to outcome.effects))
    }

    private fun updateAll(rule: AlarmRules.(AlarmRecord) -> Outcome) {
        val rules = rules()
        val outcomes = records.map { rules.rule(it) }
        apply(outcomes.map { it.record }, outcomes.associate { it.record.plan.id to it.effects })
    }

    /**
     * Sets every new ring first. If Android refuses one, this throws before anything else has changed,
     * so an alarm that rings goes on. Also saves only after that: if the app ends in between, the
     * alarm still counts as ringing and its backup brings it back.
     */
    private fun apply(changed: List<AlarmRecord>, effects: Map<String, List<AlarmEffect>>) {
        val all = effects.flatMap { (id, list) -> list.map { id to it } }
        for ((id, effect) in all) {
            if (effect is AlarmEffect.Set) set(id, effect.slot, effect.at)
        }

        records = changed
        store.save(changed, all.mapNotNull { (_, effect) -> (effect as? AlarmEffect.Log)?.event })

        for ((id, effect) in all) {
            if (effect is AlarmEffect.Cancel) cancel(id, effect.slot)
        }

        // The service works out from this what to start or silence
        val sound = soundOf(changed)
        val fadesIn = sound != null && AlarmEffect.Ring(fadesIn = true) in effects[sound.plan.id].orEmpty()
        if (sound?.isRinging == true) stayAwake()
        AlarmService.show(context, sound, fadesIn)

        val session = sessionOf(changed)
        if (session != lastSession) {
            val neededUser = lastSession.needsUser
            lastSession = session
            onSessionChange.get()?.invoke(session)
            if (session.needsUser != neededUser) onNeedsUserChange.get()?.invoke(session.needsUser)
        }
    }

    /** Android may let the phone sleep again before the service has started. */
    private fun stayAwake() {
        context.getSystemService(PowerManager::class.java)
            .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "alarming:ring")
            .acquire(WAKE_LOCK_MS)
    }

    // MARK: - Android's alarms

    /** Only an alarm clock always rings on time. Android limits how often others wake a sleeping phone. */
    private fun set(id: String, slot: Slot, at: Instant) {
        // Opened by tapping the next alarm in the system's clock
        val show = context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
            PendingIntent.getActivity(context, 0, it, PendingIntent.FLAG_IMMUTABLE)
        }
        alarmManager.setAlarmClock(
            AlarmManager.AlarmClockInfo(at.toEpochMilli(), show),
            PendingIntent.getBroadcast(context, 0, intent(id, slot), PendingIntent.FLAG_IMMUTABLE)
        )
    }

    private fun cancel(id: String, slot: Slot) {
        val flags = PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
        PendingIntent.getBroadcast(context, 0, intent(id, slot), flags)?.let {
            alarmManager.cancel(it)
            it.cancel()
        }
    }

    private fun intent(id: String, slot: Slot) = AlarmReceiver.intent(context, slot.name, id)
}

private val AlarmSession?.needsUser get() = this != null && phase != AlarmSession.Phase.WAITING

/** For an alarm in an intent. Android tells pending intents apart by this and the action, not by extras. */
internal fun alarmUri(id: String): Uri = Uri.fromParts("alarm", id, null)

internal val Intent.alarmId: String? get() = data?.schemeSpecificPart
