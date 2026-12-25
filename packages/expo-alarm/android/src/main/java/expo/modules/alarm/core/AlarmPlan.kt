package expo.modules.alarm.core

import java.time.Instant
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId

/** Everything the user chose for an alarm, as far as ringing it is concerned. The same as on iOS. */
data class AlarmPlan(
    val id: String,
    val label: String,
    val hour: Int,
    val minute: Int,
    /** 0 = Sunday to 6 = Saturday. Empty for a one-time alarm. */
    val repeatDays: Set<Int> = emptySet(),
    /** Name of a bundled sound. */
    val sound: String,
    val snoozeMinutes: Int = 10,
    val maxSnoozes: Int = 0,
    /** How many challenges have to be finished, one after the other. 0 for none. */
    val challengeCount: Int = 0,
    /** Percent of the phone's alarm volume. */
    val volume: Int = 100,
    /** 0 rings at `volume` straight away. */
    val fadeInSeconds: Int = 0,
    /** Whether the sound goes on while the challenge is open. */
    val soundInChallenge: Boolean = false,
    /** How long after the alarm is over to ask whether the user is still awake. 0 does not ask. */
    val wakeCheckMinutes: Int = 0
)

/**
 * When the alarm rings next, always after `after`.
 *
 * When the clocks change, a time that is skipped rings right after the change, and one that comes twice
 * rings the first time. The same as on iOS.
 */
fun AlarmPlan.nextDue(after: Instant, zone: ZoneId): Instant {
    val time = LocalTime.of(hour, minute)
    // Today again next week is the furthest it can be
    return generateSequence(after.atZone(zone).toLocalDate()) { it.plusDays(1) }
        .filter { repeatDays.isEmpty() || it.dayOfWeek.value % 7 in repeatDays }
        .map { instantOf(it.atTime(time), zone) }
        .first { it > after }
}

private fun instantOf(time: LocalDateTime, zone: ZoneId): Instant {
    val change = zone.rules.getTransition(time)
    // Without this, 2:30 would become 3:30
    return if (change?.isGap == true) change.instant else time.atZone(zone).toInstant()
}
