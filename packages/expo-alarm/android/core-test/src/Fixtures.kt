package expo.modules.alarm.core

import java.time.Instant
import java.time.ZoneId
import java.time.ZoneOffset

val utc: ZoneId = ZoneOffset.UTC

/** A Thursday */
val sevenAM: Instant = Instant.parse("2026-12-24T07:00:00Z")
const val DAY = 86_400L
val everyDay = (0..6).toSet()

fun plan(
    repeats: Set<Int> = emptySet(),
    snoozes: Int = 3,
    challenges: Int = 0,
    check: Int = 0,
    fadeIn: Int = 0,
    hour: Int = 7,
    minute: Int = 0,
    soundInChallenge: Boolean = false,
    id: String = "a"
) = AlarmPlan(
    id = id, label = "Work", hour = hour, minute = minute, repeatDays = repeats, sound = "bell",
    snoozeMinutes = 5, maxSnoozes = snoozes, challengeCount = challenges, volume = 60,
    fadeInSeconds = fadeIn, wakeCheckMinutes = check, soundInChallenge = soundInChallenge
)

/**
 * An alarm that things happen to, one after the other. Every step takes a time in seconds after seven
 * and remembers what had to be done.
 */
class Alarm(plan: AlarmPlan, setAt: Long = -3600) {
    var record: AlarmRecord
    var effects: List<AlarmEffect>

    init {
        val outcome = rules(setAt).set(plan)
        record = outcome.record
        effects = outcome.effects
    }

    fun rules(at: Long, zone: ZoneId = utc) = AlarmRules(sevenAM.plusSeconds(at), zone)

    fun at(seconds: Long, zone: ZoneId = utc, rule: AlarmRules.(AlarmRecord) -> Outcome): Alarm {
        val outcome = rules(seconds, zone).rule(record)
        record = outcome.record
        effects = outcome.effects
        return this
    }

    fun rings(at: Long = 0) = at(at) { due(it, Slot.MAIN) }

    fun ringsAgain(at: Long) = at(at) { due(it, Slot.FOLLOW_UP) }

    fun backup(at: Long) = at(at) { due(it, Slot.BACKUP) }

    fun stop(at: Long) = at(at) { stop(it) }

    fun snooze(at: Long) = at(at) { snooze(it) }

    fun solve(at: Long, number: Int = 0, details: String? = null) = at(at) { finishChallenge(it, number, details) }

    fun leave(at: Long) = at(at) { leaveApp(it) }

    fun trip(at: Long) = at(at) { startTrip(it) }

    fun confirm(at: Long) = at(at) { confirmAwake(it) }

    fun restore(at: Long, zone: ZoneId = utc) = at(at, zone) { restore(it) }

    val phase get() = record.phase
    val log get() = effects.log
    val kinds get() = effects.log.map { it.kind }

    /** In seconds after seven */
    val followUp get() = record.followUpAt?.let { it.epochSecond - sevenAM.epochSecond }
    val main get() = record.mainAt?.let { it.epochSecond - sevenAM.epochSecond }

    fun sets(slot: Slot) = effects.filterIsInstance<AlarmEffect.Set>().find { it.slot == slot }
        ?.let { it.at.epochSecond - sevenAM.epochSecond }

    fun cancels(slot: Slot) = AlarmEffect.Cancel(slot) in effects

    val silences get() = AlarmEffect.Silence in effects
    val ring get() = effects.filterIsInstance<AlarmEffect.Ring>().singleOrNull()
}

val List<AlarmEffect>.log get() = filterIsInstance<AlarmEffect.Log>().map { it.event }
