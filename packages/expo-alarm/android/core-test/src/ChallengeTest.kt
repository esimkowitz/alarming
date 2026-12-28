package expo.modules.alarm.core

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class ChallengeTest {
    private fun started(count: Int = 1, repeats: Set<Int> = emptySet(), check: Int = 0) =
        Alarm(plan(challenges = count, repeats = repeats, check = check)).rings().stop(0)

    private fun sounding(count: Int = 1) = Alarm(plan(challenges = count).copy(soundInChallenge = true)).rings().stop(0)

    private fun Alarm.switchSound(isOn: Boolean, at: Long = 5) = at(at) { setChallengeSound(it, isOn) }

    @Test
    fun `the challenge sound follows the alarm until it is switched, both ways`() {
        assertTrue(sounding().record.soundsInChallenge)
        assertFalse(started().record.soundsInChallenge)
        assertFalse(sounding().switchSound(false).record.soundsInChallenge)
        assertTrue(started().switchSound(true).record.soundsInChallenge)
    }

    /** Or switching it now and then would hold the alarm off. */
    @Test
    fun `switching the sound is not progress`() {
        val alarm = sounding().switchSound(false, at = 50)
        assertEquals(emptyList(), alarm.effects)
        assertEquals(60, alarm.followUp)
    }

    @Test
    fun `the switched sound lasts through progress, a short absence and the next challenge`() {
        val alarm = sounding(2).switchSound(false).at(10) { extendChallenge(it) }.leave(20)
            .at(25) { returnToApp(it) }.solve(30)
        assertFalse(alarm.record.soundsInChallenge)
    }

    @Test
    fun `the sound is back when the alarm rings again`() {
        val alarm = sounding().switchSound(false).ringsAgain(60)
        assertTrue(alarm.record.soundsInChallenge)
        assertTrue(alarm.stop(65).record.soundsInChallenge)
    }

    @Test
    fun `the sound can only be switched while a challenge waits`() {
        val ringing = Alarm(plan(challenges = 1).copy(soundInChallenge = true)).rings()
        assertTrue(ringing.switchSound(false).record.soundsInChallenge)
        assertTrue(sounding().ringsAgain(60).switchSound(false, at = 61).record.soundsInChallenge)
    }

    @Test
    fun `progress pushes the next ring back`() {
        val alarm = started().at(30) { extendChallenge(it) }
        assertEquals(90, alarm.sets(Slot.FOLLOW_UP))
        assertEquals(90, alarm.followUp)
    }

    @Test
    fun `progress while it rings again silences it`() {
        val alarm = started().ringsAgain(60).at(62) { extendChallenge(it) }

        assertFalse(alarm.record.isRinging)
        assertTrue(alarm.silences)
        assertTrue(alarm.cancels(Slot.BACKUP))
        assertEquals(122, alarm.followUp)
    }

    @Test
    fun `there is no progress without a challenge`() {
        assertEquals(emptyList(), Alarm(plan()).rings().at(5) { extendChallenge(it) }.effects)
    }

    @Test
    fun `leaving the app brings the alarm back quickly`() {
        assertEquals(15, started().leave(5).sets(Slot.FOLLOW_UP))
    }

    @Test
    fun `leaving the app never delays the alarm`() {
        val alarm = started().leave(55)
        assertEquals(emptyList(), alarm.effects)
        assertEquals(60, alarm.followUp)
    }

    /** Unlike on iOS, the sound goes on. */
    @Test
    fun `leaving the app while it rings changes nothing`() {
        assertEquals(emptyList(), Alarm(plan(challenges = 1)).rings().leave(5).effects)
        assertEquals(emptyList(), started().ringsAgain(60).leave(65).effects)
    }

    @Test
    fun `a trip to the system's settings may take longer`() {
        val away = started().trip(20).leave(21)
        assertEquals(50, away.sets(Slot.FOLLOW_UP))
        assertEquals(88, away.at(28) { returnToApp(it) }.followUp)
    }

    @Test
    fun `there is only one such trip, or it would be a way to sleep on`() {
        val back = started().trip(20).leave(21).at(28) { returnToApp(it) }
        assertEquals(70, back.trip(60).leave(60).followUp)
        assertEquals(110, started().trip(20).leave(21).ringsAgain(50).stop(60).trip(99).leave(100).followUp)
    }

    @Test
    fun `leaving late in the trip still gives the usual time`() {
        assertEquals(55, started().trip(20).leave(45).followUp)
    }

    @Test
    fun `there is a new trip the next time the alarm rings`() {
        val tomorrow = Alarm(plan(repeats = everyDay, challenges = 1)).rings().stop(0).trip(5).solve(20)
            .rings(DAY).stop(DAY).trip(DAY + 5).leave(DAY + 6)
        assertEquals(DAY + 35, tomorrow.followUp)
    }

    @Test
    fun `no trip starts without a challenge`() {
        val ringing = Alarm(plan(challenges = 1)).rings()
        val before = ringing.record
        assertEquals(before, ringing.trip(5).record)
    }

    @Test
    fun `leaving the app otherwise does nothing`() {
        assertEquals(emptyList(), Alarm(plan()).rings().snooze(0).leave(5).effects)
        assertEquals(emptyList(), started(check = 5).solve(30).leave(60).effects)
    }

    @Test
    fun `coming back gives the full time again, but does not silence a ring`() {
        assertEquals(68, started().leave(5).at(8) { returnToApp(it) }.followUp)

        val ringing = started().leave(5).ringsAgain(15).at(20) { returnToApp(it) }
        assertEquals(emptyList(), ringing.effects)
        assertTrue(ringing.record.isRinging)
    }

    @Test
    fun `finishing the only one ends the alarm`() {
        val alarm = started().solve(30)

        assertEquals(AlarmPhase.FINISHED, alarm.phase)
        assertNull(alarm.followUp)
        assertTrue(alarm.cancels(Slot.FOLLOW_UP))
        // The sound may have gone on during the challenge
        assertTrue(alarm.silences)
    }

    @Test
    fun `finishing keeps a repeating alarm`() {
        val alarm = started(repeats = everyDay).solve(30)

        assertEquals(AlarmPhase.IDLE, alarm.phase)
        assertEquals(DAY, alarm.main)
        assertFalse(alarm.cancels(Slot.MAIN))
    }

    @Test
    fun `finishing one starts the next with the full time`() {
        val alarm = started(3).solve(30)

        assertEquals(AlarmPhase.CHALLENGE, alarm.phase)
        assertEquals(1, alarm.record.challengesDone)
        assertEquals(90, alarm.followUp)
        assertFalse(alarm.silences)
    }

    @Test
    fun `only the last one ends the alarm`() {
        val alarm = started(3).solve(10, 0).solve(20, 1)
        assertEquals(AlarmPhase.CHALLENGE, alarm.phase)
        assertEquals(AlarmPhase.FINISHED, alarm.solve(30, 2).phase)
    }

    /** Tapping twice on the last answer must not skip the next challenge. */
    @Test
    fun `finishing the same one twice counts once`() {
        val alarm = started(3).solve(10)
        val before = alarm.record

        assertEquals(emptyList(), alarm.solve(10).effects)
        assertEquals(before, alarm.record)
    }

    @Test
    fun `finished ones stay finished when the alarm rings again`() {
        val alarm = started(3).solve(10).leave(15).ringsAgain(25).stop(30)

        assertEquals(AlarmPhase.CHALLENGE, alarm.phase)
        assertEquals(1, alarm.record.challengesDone)
    }

    @Test
    fun `nothing can be finished before stop`() {
        val alarm = Alarm(plan(challenges = 1)).rings().solve(5)
        assertEquals(emptyList(), alarm.effects)
        assertEquals(AlarmPhase.IDLE, alarm.phase)
    }

    @Test
    fun `the last answer still counts if the alarm has just started to ring again`() {
        val alarm = started().ringsAgain(60).solve(60)

        assertEquals(AlarmPhase.FINISHED, alarm.phase)
        assertFalse(alarm.record.isRinging)
        assertTrue(alarm.silences)
        assertTrue(alarm.cancels(Slot.BACKUP))
    }
}
