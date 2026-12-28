package expo.modules.alarm.core

import java.time.Instant

/** What the app should be showing because of an alarm. The same as on iOS. */
data class AlarmSession(
    val alarmId: String,
    val phase: Phase,
    val snoozesLeft: Int = 0,
    /** How many of its challenges are finished. */
    val challengesDone: Int = 0,
    /** When the alarm rings again unless the user answers. */
    val deadline: Instant? = null,
    /** Whether the challenge plays a sound. */
    val soundInChallenge: Boolean = false,
    /** A challenge comes before the end of the alarm. */
    val asksForChallenge: Boolean = false
) {
    enum class Phase {
        RINGING,
        CHALLENGE,

        /** Asking whether the user is awake. */
        CHECK,

        /** Nothing to show yet: the wake-up check rings at `deadline`. */
        WAITING
    }
}

/** Of several alarms, the one that rang first comes first. The others follow once it is answered. */
fun sessionOf(records: List<AlarmRecord>): AlarmSession? {
    val record = records.filter { it.isRinging }.minByOrNull { it.ringingSince!! }
        ?: records.find { it.needsAnswer }
        ?: records.find { it.phase == AlarmPhase.CHECK }
        ?: return null
    val session = AlarmSession(
        alarmId = record.plan.id,
        phase = when {
            record.phase == AlarmPhase.ASKING -> AlarmSession.Phase.CHECK

            record.phase == AlarmPhase.CHECK ->
                if (record.isRinging) AlarmSession.Phase.CHECK else AlarmSession.Phase.WAITING

            record.isRinging -> AlarmSession.Phase.RINGING

            else -> AlarmSession.Phase.CHALLENGE
        },
        snoozesLeft = record.snoozesLeft,
        challengesDone = if (record.isChecking) 0 else record.challengesDone,
        deadline = record.followUpAt,
        asksForChallenge = !record.isChecking && record.challengeCount > 0
    )
    return session.copy(
        soundInChallenge = session.phase == AlarmSession.Phase.CHALLENGE && record.soundsInChallenge
    )
}
