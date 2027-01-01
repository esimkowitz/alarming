package expo.modules.alarm.core

import expo.modules.alarm.core.AlarmEffect.Cancel
import expo.modules.alarm.core.AlarmEffect.Log
import expo.modules.alarm.core.AlarmEffect.Ring
import expo.modules.alarm.core.AlarmEffect.Silence
import java.time.Duration
import java.time.Instant
import java.time.ZoneId
import java.util.UUID

/** An alarm after something happened to it, and what has to be done in Android because of that. */
data class Outcome(val record: AlarmRecord, val effects: List<AlarmEffect> = emptyList())

/**
 * Decides what happens to an alarm. Contains no Android calls, so every rule can be tested: see
 * core-test. `AlarmRules.swift` decides the same on iOS, so change both.
 *
 * They differ where the systems do. Android says when an alarm rings, and iOS does not. Android can end
 * the app while an alarm rings, and iOS cuts the sound when the phone is locked.
 */
class AlarmRules(private val now: Instant, private val zone: ZoneId) {
    companion object {
        /** How long someone has to finish the challenge, or to make progress in it. */
        val CHALLENGE_TIME: Duration = Duration.ofSeconds(60)

        /** How soon the alarm returns after leaving the app while it still needs an answer. */
        val RETURN_TIME: Duration = Duration.ofSeconds(10)

        /** How long a trip to the system's settings may take. */
        val TRIP_TIME: Duration = Duration.ofSeconds(30)

        /** How often to make sure that a ringing alarm still sounds. */
        val BACKUP_DELAY: Duration = Duration.ofSeconds(60)

        /** An alarm that nobody answers goes quiet after this, as iOS does it. */
        val UNANSWERED_AFTER: Duration = Duration.ofMinutes(15)

        /**
         * An unfinished challenge is dropped after this, so that switching the phone on in the afternoon
         * does not bring back the morning's alarm.
         */
        val CHALLENGE_EXPIRES: Duration = Duration.ofHours(2)
    }

    // MARK: - Ringing

    /** Android says that it is time. Does nothing if that is no longer so. */
    fun due(record: AlarmRecord, slot: Slot): Outcome = when (slot) {
        Slot.MAIN -> record.mainAt.ifDue()?.let { ringMain(record, it) } ?: Outcome(record)
        Slot.FOLLOW_UP -> record.followUpAt.ifDue()?.let { ringAgain(record, it) } ?: Outcome(record)
        Slot.BACKUP -> if (record.isRinging) lookAfterRing(record) else Outcome(record)
    }

    /** Begins a new morning: yesterday's snoozes and any leftover follow-up no longer count. */
    private fun ringMain(record: AlarmRecord, at: Instant): Outcome {
        val next = if (record.isOneTime) null else record.plan.nextDue(now, zone)
        val ringing = AlarmRecord(
            plan = record.plan,
            mainAt = next,
            ringingSince = now,
            morning = UUID.randomUUID().toString()
        )
        return Outcome(
            ringing,
            startRing(fadesIn = true) + listOfNotNull(next?.let { AlarmEffect.Set(Slot.MAIN, it) }) +
                cancelFollowUp(record) + log(record, WakeEvent.Kind.missed) +
                log(ringing, WakeEvent.Kind.rang, at = at)
        )
    }

    private fun ringAgain(record: AlarmRecord, at: Instant): Outcome {
        val ringing = record.copy(ringingSince = now, followUpAt = null, soundChoice = null)
        // Someone who ignored the challenge needs waking, not another gentle start
        return Outcome(ringing, startRing(fadesIn = !record.needsAnswer) + log(ringing, WakeEvent.Kind.rang, at = at))
    }

    /** The backup is set first, in case Android ends the app before the sound starts. */
    private fun startRing(fadesIn: Boolean) = listOf(AlarmEffect.Set(Slot.BACKUP, now + BACKUP_DELAY), Ring(fadesIn))

    /** Keeps a ring going until it is answered, or has gone on for too long. */
    private fun lookAfterRing(record: AlarmRecord): Outcome = if (now < record.ringingSince!! + UNANSWERED_AFTER) {
        Outcome(record, startRing(fadesIn = false))
    } else {
        end(record, log(record, WakeEvent.Kind.missed))
    }

    // MARK: - Buttons

    fun stop(record: AlarmRecord): Outcome {
        if (!record.isRinging) return Outcome(record)
        val phase = when {
            record.isChecking -> AlarmPhase.ASKING
            record.challengeCount > 0 -> AlarmPhase.CHALLENGE
            else -> return endOrCheck(record)
        }
        return comeBack(record.copy(phase = phase), CHALLENGE_TIME, log(record, WakeEvent.Kind.stopped))
    }

    fun snooze(record: AlarmRecord): Outcome {
        if (!record.isRinging || record.snoozesLeft == 0) return Outcome(record)
        return comeBack(
            record.copy(phase = AlarmPhase.SNOOZED, snoozesUsed = record.snoozesUsed + 1),
            Duration.ofMinutes(record.plan.snoozeMinutes.toLong()),
            log(record, WakeEvent.Kind.snoozed)
        )
    }

    // MARK: - Challenge

    /** The user made progress, so give them the full time again. */
    fun extendChallenge(record: AlarmRecord): Outcome =
        if (record.needsAnswer) comeBack(record, CHALLENGE_TIME) else Outcome(record)

    /** The user switched the challenge's sound. That is not progress, or it would hold the alarm off. */
    fun setChallengeSound(record: AlarmRecord, isOn: Boolean): Outcome = Outcome(
        if (record.phase == AlarmPhase.CHALLENGE && !record.isRinging) record.copy(soundChoice = isOn) else record
    )

    /** The sound of a ringing alarm goes on without the app, so only a challenge needs something. */
    fun leaveApp(record: AlarmRecord): Outcome {
        val pending = record.followUpAt
        val back = maxOf(now + RETURN_TIME, record.tripUntil ?: now)
        if (!record.needsAnswer || pending == null || pending <= back) return Outcome(record)
        return comeBack(record, Duration.between(now, back))
    }

    /**
     * The challenge needs something from outside the app, such as NFC switched on. The next time the app
     * is left soon, there is more time to come back. Once in a morning, or it would be a way to sleep on.
     */
    fun startTrip(record: AlarmRecord): Outcome =
        if (record.phase != AlarmPhase.CHALLENGE || record.isRinging || record.tripUntil != null) {
            Outcome(record)
        } else {
            extendChallenge(record.copy(tripUntil = now + TRIP_TIME))
        }

    /** An alarm that rings has to be answered with Stop. */
    fun returnToApp(record: AlarmRecord): Outcome = if (record.isRinging) Outcome(record) else extendChallenge(record)

    /**
     * @param number - Which challenge, counting from 0. A second tap on the last answer must not finish the
     *   next one as well.
     * @param details - For the log
     */
    fun finishChallenge(record: AlarmRecord, number: Int, details: String? = null): Outcome {
        if (record.phase != AlarmPhase.CHALLENGE || number != record.challengesDone) return Outcome(record)
        val solved = log(record, WakeEvent.Kind.solved, number = number, details = details)
        val next = record.copy(challengesDone = number + 1)
        return if (next.challengesDone < record.challengeCount) {
            comeBack(next, CHALLENGE_TIME, solved)
        } else {
            endOrCheck(next, solved)
        }
    }

    /** The user answered the wake-up check. Only counts once it has rung. */
    fun confirmAwake(record: AlarmRecord): Outcome {
        val hasRung = record.phase == AlarmPhase.ASKING || (record.phase == AlarmPhase.CHECK && record.isRinging)
        return if (hasRung) end(record, log(record, WakeEvent.Kind.awake)) else Outcome(record)
    }

    private fun endOrCheck(record: AlarmRecord, earlier: List<Log> = emptyList()): Outcome {
        val log = earlier + log(record, WakeEvent.Kind.up)
        val minutes = record.plan.wakeCheckMinutes
        if (minutes == 0) return end(record, log)

        val checking = record.copy(phase = AlarmPhase.CHECK)
        // The sound may have gone on during the challenge
        return comeBack(checking, Duration.ofMinutes(minutes.toLong()), listOf(Silence) + log)
    }

    // MARK: - Setting alarms

    /** Starts it fresh. The new time is set before anything of the old alarm goes. */
    fun set(plan: AlarmPlan, replacing: AlarmRecord? = null): Outcome {
        val at = plan.nextDue(now, zone)
        val rest = replacing?.let { cancelRing(it) + cancelFollowUp(it) + log(it, WakeEvent.Kind.switchedOff) }
        return Outcome(AlarmRecord(plan, mainAt = at), listOf(AlarmEffect.Set(Slot.MAIN, at)) + rest.orEmpty())
    }

    fun remove(record: AlarmRecord): List<AlarmEffect> =
        Slot.entries.map(::Cancel) + Silence + log(record, WakeEvent.Kind.switchedOff)

    // MARK: - Setting everything again

    /** @property effects - By the ID of the alarm */
    data class SyncResult(
        val records: List<AlarmRecord>,
        val effects: Map<String, List<AlarmEffect>>,
        /** One-time alarms that are done and should be switched off. */
        val finished: List<String>
    )

    /**
     * Brings Android in line with the alarms that are switched on. Leaves an alarm that is ringing, snoozed
     * or in a challenge as it is, unless it was changed.
     */
    fun sync(plans: List<AlarmPlan>, records: List<AlarmRecord>): SyncResult {
        val known = records.associateBy { it.plan.id }
        val outcomes = plans.map { plan ->
            val record = known[plan.id]
            if (record?.plan == plan) restore(record) else set(plan, replacing = record)
        }
        val gone = known - plans.map { it.id }.toSet()
        val synced = outcomes.map { it.record }
        return SyncResult(
            records = synced,
            effects = gone.mapValues { remove(it.value) } + outcomes.associate { it.record.plan.id to it.effects },
            finished = synced.filter { it.phase == AlarmPhase.FINISHED }.map { it.plan.id }
        )
    }

    /**
     * Sets everything again that is still to come of an alarm. Android drops it all in a restart and when
     * permission is taken away, and knows nothing of time zones. Setting something twice does no harm, so
     * this needs no reason.
     */
    fun restore(record: AlarmRecord): Outcome {
        if (record.phase == AlarmPhase.FINISHED) return Outcome(record)

        val mainAt = record.mainAt
        if (mainAt != null && mainAt <= now && now < mainAt + UNANSWERED_AFTER) return ringMain(record, mainAt)

        // The phone was off at its time, so it did not ring and nobody missed it
        val isPast = mainAt == null || (record.isOneTime && mainAt <= now)
        val next = if (isPast) null else record.plan.nextDue(now, zone)
        val rest = restoreSession(record.copy(mainAt = next))
        return rest.copy(effects = listOfNotNull(next?.let { AlarmEffect.Set(Slot.MAIN, it) }) + rest.effects)
    }

    private fun restoreSession(record: AlarmRecord): Outcome {
        val followUpAt = record.followUpAt
        val expires = if (record.needsAnswer) CHALLENGE_EXPIRES else UNANSWERED_AFTER
        return when {
            record.isRinging -> lookAfterRing(record)

            followUpAt == null ->
                if (record.mainAt == null) end(record) else Outcome(record)

            followUpAt > now -> Outcome(record, listOf(AlarmEffect.Set(Slot.FOLLOW_UP, followUpAt)))

            now < followUpAt + expires -> ringAgain(record, followUpAt)

            else -> end(record, log(record, WakeEvent.Kind.missed))
        }
    }

    // MARK: - Helpers

    /** This time if it has come, otherwise null. */
    private fun Instant?.ifDue() = this?.takeIf { it <= now }

    /** Quiet for now, and rings again later. */
    private fun comeBack(record: AlarmRecord, delay: Duration, then: List<AlarmEffect> = emptyList()): Outcome {
        val at = now + delay
        return Outcome(
            record.copy(ringingSince = null, followUpAt = at),
            listOf(AlarmEffect.Set(Slot.FOLLOW_UP, at)) + cancelRing(record) + then
        )
    }

    /** Leaves the alarm waiting for its next time, if it has one. */
    private fun end(record: AlarmRecord, log: List<Log> = emptyList()) = Outcome(
        AlarmRecord(
            plan = record.plan,
            mainAt = record.mainAt,
            phase = if (record.mainAt == null) AlarmPhase.FINISHED else AlarmPhase.IDLE
        ),
        listOf(Silence, Cancel(Slot.FOLLOW_UP), Cancel(Slot.BACKUP)) + log
    )

    private fun cancelRing(record: AlarmRecord) =
        if (record.isRinging) listOf(Silence, Cancel(Slot.BACKUP)) else emptyList()

    private fun cancelFollowUp(record: AlarmRecord) =
        if (record.followUpAt != null) listOf(Cancel(Slot.FOLLOW_UP)) else emptyList()

    /** Nothing without a morning: it has not rung, or is over. */
    private fun log(
        record: AlarmRecord,
        kind: WakeEvent.Kind,
        at: Instant = now,
        number: Int? = null,
        details: String? = null
    ): List<Log> {
        val morning = record.morning ?: return emptyList()
        return listOf(
            Log(
                WakeEvent(
                    id = UUID.randomUUID().toString(),
                    morning = morning,
                    alarmId = record.plan.id,
                    label = record.plan.label,
                    kind = kind,
                    at = at.toEpochMilli(),
                    utcOffsetMinutes = zone.rules.getOffset(at).totalSeconds / 60,
                    number = number,
                    details = details
                )
            )
        )
    }
}
