package expo.modules.alarm.core

import java.time.Instant

/** Where an alarm is in its life. The same as on iOS. */
enum class AlarmPhase {
    /** Waiting for its next time, or ringing for the first time. */
    IDLE,
    SNOOZED,

    /** Stop was pressed and the challenge is not finished. */
    CHALLENGE,

    /** Waiting to ask whether the user is still awake, or ringing to ask it. */
    CHECK,

    /** Stop was pressed on that ring and the question is not answered. */
    ASKING,

    /** A one-time alarm that is done, until the app has recorded that. */
    FINISHED
}

/** Everything there is to know about an alarm. Saved, so it survives the app being ended. */
data class AlarmRecord(
    val plan: AlarmPlan,
    /** When it rings next by its schedule. Null once a one-time alarm has rung. */
    val mainAt: Instant?,
    val phase: AlarmPhase = AlarmPhase.IDLE,
    /** Since when it has been ringing. Null while it is quiet. */
    val ringingSince: Instant? = null,
    val snoozesUsed: Int = 0,
    /** Finished since the alarm rang. They stay finished when it rings again. */
    val challengesDone: Int = 0,
    /** The challenge's sound as switched on the challenge page. Null follows the alarm. Until it rings again. */
    val soundChoice: Boolean? = null,
    /** When it rings again: after a snooze, for an unfinished challenge, or for the wake-up check. */
    val followUpAt: Instant? = null,
    /** Until when the user may be away from the challenge: see `AlarmRules.startTrip`. */
    val tripUntil: Instant? = null,
    /** Ties together what is logged from a ring until the alarm is over. Null in between. */
    val morning: String? = null
) {
    val isOneTime: Boolean get() = plan.repeatDays.isEmpty()

    val isRinging: Boolean get() = ringingSince != null

    /** Whether the alarm goes on sounding while it waits for an answer. */
    val soundsInChallenge: Boolean get() = soundChoice ?: plan.soundInChallenge

    /** Whether the app is waiting for the user to do something on screen. */
    val needsAnswer: Boolean get() = phase == AlarmPhase.CHALLENGE || phase == AlarmPhase.ASKING

    /** Whether its next ring, or the one sounding now, is the wake-up check. */
    val isChecking: Boolean get() = phase == AlarmPhase.CHECK || phase == AlarmPhase.ASKING

    /**
     * How many challenges stand between a ring and the end of the alarm. One without any asks for an
     * easy one once its snoozes are used up. An alarm with snooze off has none to use up.
     */
    val challengeCount: Int
        get() = when {
            plan.challengeCount > 0 -> plan.challengeCount
            plan.maxSnoozes in 1..snoozesUsed -> 1
            else -> 0
        }

    val snoozesLeft: Int
        get() = if (phase == AlarmPhase.IDLE || phase == AlarmPhase.SNOOZED) {
            maxOf(0, plan.maxSnoozes - snoozesUsed)
        } else {
            0
        }
}

/** Of several ringing alarms, the one that rang first. Null if none rings. */
internal fun List<AlarmRecord>.firstRinging(): AlarmRecord? = filter { it.isRinging }.minByOrNull { it.ringingSince!! }

/**
 * What an alarm can have set in Android. There is one of each per alarm, so setting it again replaces
 * the earlier one.
 */
enum class Slot {
    /** Its next time by the schedule. */
    MAIN,

    /** Brings it back: see `AlarmRecord.followUpAt`. */
    FOLLOW_UP,

    /** Looks after a ring until it is answered, in case Android ends the app in the middle of it. */
    BACKUP
}

/**
 * Something to do in Android. A new ring is always set before the current one is cancelled or silenced,
 * so there is never a moment with none.
 *
 * `AlarmEngine` only sets, cancels and logs. It works out what is heard from the records, and reads `Ring`
 * only for whether the sound fades in. `Ring` and `Silence` keep the rules like those on iOS.
 */
sealed interface AlarmEffect {
    data class Set(val slot: Slot, val at: Instant) : AlarmEffect

    data class Cancel(val slot: Slot) : AlarmEffect

    /** The alarm starts or goes on ringing. */
    data class Ring(val fadesIn: Boolean) : AlarmEffect

    /** The alarm goes quiet. */
    data object Silence : AlarmEffect

    /** Comes after an alarm's other effects, and cannot fail. */
    data class Log(val event: WakeEvent) : AlarmEffect
}
