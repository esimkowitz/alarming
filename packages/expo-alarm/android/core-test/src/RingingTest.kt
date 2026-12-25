package expo.modules.alarm.core

import expo.modules.alarm.core.WakeEvent.Kind
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class RingingTest {
    @Test
    fun `an alarm that is due rings, with its backup set first`() {
        val alarm = Alarm(plan(fadeIn = 30)).rings()

        assertTrue(alarm.record.isRinging)
        assertEquals(AlarmEffect.Set(Slot.BACKUP, sevenAM.plusSeconds(60)), alarm.effects[0])
        assertEquals(AlarmEffect.Ring(fadesIn = true), alarm.effects[1])
    }

    @Test
    fun `a repeating alarm sets its next time at once`() {
        val alarm = Alarm(plan(repeats = everyDay)).rings()

        assertEquals(DAY, alarm.sets(Slot.MAIN))
        assertEquals(DAY, alarm.main)
    }

    @Test
    fun `a one-time alarm has no next time`() {
        val alarm = Alarm(plan()).rings()

        assertNull(alarm.sets(Slot.MAIN))
        assertNull(alarm.main)
    }

    @Test
    fun `nothing rings before its time or without one`() {
        val alarm = Alarm(plan())

        assertEquals(emptyList(), alarm.rings(at = -10).effects)
        assertEquals(emptyList(), alarm.ringsAgain(at = 0).effects)
        assertEquals(emptyList(), alarm.backup(at = 0).effects)
        assertFalse(alarm.record.isRinging)
    }

    @Test
    fun `the same ring does not count twice`() {
        val alarm = Alarm(plan(repeats = everyDay)).rings()

        assertEquals(emptyList(), alarm.rings(at = 1).effects)
    }

    @Test
    fun `the next morning starts over`() {
        val alarm = Alarm(plan(repeats = everyDay, challenges = 2)).rings().snooze(5).ringsAgain(305)
            .stop(310).solve(320)
        val yesterday = alarm.record.morning
        alarm.rings(at = DAY)

        assertEquals(AlarmPhase.IDLE, alarm.phase)
        assertEquals(0, alarm.record.snoozesUsed)
        assertEquals(0, alarm.record.challengesDone)
        assertNull(alarm.followUp)
        assertTrue(alarm.cancels(Slot.FOLLOW_UP))
        assertNotEquals(yesterday, alarm.record.morning)
        assertEquals(listOf(Kind.missed, Kind.rang), alarm.kinds)
    }

    // The backup

    @Test
    fun `the backup rings again without a fade, and comes back every minute`() {
        val alarm = Alarm(plan(fadeIn = 30)).rings().backup(60)

        assertEquals(AlarmEffect.Ring(fadesIn = false), alarm.ring)
        assertEquals(120, alarm.sets(Slot.BACKUP))
        assertEquals(sevenAM, alarm.record.ringingSince)
        assertEquals(emptyList(), alarm.log)
    }

    @Test
    fun `nobody answers for 15 minutes`() {
        val alarm = Alarm(plan()).rings().backup(14 * 60)
        assertTrue(alarm.record.isRinging)

        alarm.backup(15 * 60)
        assertFalse(alarm.record.isRinging)
        assertEquals(AlarmPhase.FINISHED, alarm.phase)
        assertTrue(alarm.silences)
        assertNull(alarm.sets(Slot.BACKUP))
        assertEquals(listOf(Kind.missed), alarm.kinds)
    }

    @Test
    fun `a repeating alarm nobody answers waits for its next time`() {
        val alarm = Alarm(plan(repeats = everyDay)).rings().backup(15 * 60)

        assertEquals(AlarmPhase.IDLE, alarm.phase)
        assertEquals(DAY, alarm.main)
        assertFalse(alarm.cancels(Slot.MAIN))
        assertNull(alarm.record.morning)
    }

    @Test
    fun `every ring has its own 15 minutes`() {
        val alarm = Alarm(plan()).rings().snooze(14 * 60).ringsAgain(19 * 60).backup(20 * 60)

        assertTrue(alarm.record.isRinging)
    }

    @Test
    fun `answering ends the backup`() {
        assertTrue(Alarm(plan()).rings().stop(5).cancels(Slot.BACKUP))
        assertTrue(Alarm(plan()).rings().snooze(5).cancels(Slot.BACKUP))
        assertEquals(emptyList(), Alarm(plan()).rings().snooze(5).backup(60).effects)
    }

    // Stop

    @Test
    fun `stop without a challenge ends the alarm`() {
        val alarm = Alarm(plan()).rings().stop(20)

        assertEquals(AlarmPhase.FINISHED, alarm.phase)
        assertTrue(alarm.silences)
        assertFalse(alarm.record.isRinging)
        assertNull(alarm.followUp)
    }

    @Test
    fun `stop keeps the schedule of a repeating alarm`() {
        val alarm = Alarm(plan(repeats = everyDay)).rings().stop(20)

        assertEquals(AlarmPhase.IDLE, alarm.phase)
        assertEquals(DAY, alarm.main)
        assertFalse(alarm.cancels(Slot.MAIN))
    }

    @Test
    fun `stop with a challenge rings again in 60 seconds`() {
        val alarm = Alarm(plan(challenges = 1)).rings().stop(20)

        assertEquals(AlarmPhase.CHALLENGE, alarm.phase)
        assertEquals(80, alarm.sets(Slot.FOLLOW_UP))
        assertEquals(80, alarm.followUp)
    }

    @Test
    fun `the next ring is set before this one is silenced`() {
        for (alarm in listOf(
            Alarm(plan(challenges = 1)).rings().stop(5),
            Alarm(plan()).rings().snooze(5),
            Alarm(plan(check = 5)).rings().stop(5)
        )) {
            val set = alarm.effects.indexOfFirst { it is AlarmEffect.Set && it.slot == Slot.FOLLOW_UP }
            assertTrue(set >= 0 && set < alarm.effects.indexOf(AlarmEffect.Silence))
        }
    }

    @Test
    fun `stop does nothing when the alarm is quiet`() {
        val alarm = Alarm(plan(challenges = 1))
        assertEquals(emptyList(), alarm.stop(-10).effects)

        alarm.rings().stop(5)
        assertEquals(emptyList(), alarm.stop(6).effects)
        assertEquals(65, alarm.followUp)
    }

    @Test
    fun `an ignored challenge rings again without a fade or a snooze`() {
        val alarm = Alarm(plan(challenges = 1, fadeIn = 30)).rings().stop(0).ringsAgain(60)

        assertEquals(AlarmEffect.Ring(fadesIn = false), alarm.ring)
        assertEquals(0, alarm.record.snoozesLeft)
        assertNull(alarm.followUp)
        assertEquals(emptyList(), alarm.snooze(65).effects)
        assertEquals(AlarmPhase.CHALLENGE, alarm.stop(70).phase)
        assertEquals(130, alarm.followUp)
    }

    // Snooze

    @Test
    fun `snooze uses the alarm's own duration`() {
        val alarm = Alarm(plan(fadeIn = 30)).rings().snooze(10)

        assertEquals(AlarmPhase.SNOOZED, alarm.phase)
        assertEquals(310, alarm.sets(Slot.FOLLOW_UP))
        assertEquals(2, alarm.record.snoozesLeft)
        assertEquals(AlarmEffect.Ring(fadesIn = true), alarm.ringsAgain(310).ring)
    }

    @Test
    fun `snoozing a repeating alarm keeps both the snooze and its next time`() {
        val alarm = Alarm(plan(repeats = everyDay)).rings().snooze(10)

        assertEquals(310, alarm.followUp)
        assertEquals(DAY, alarm.main)
    }

    @Test
    fun `snooze does nothing beyond the limit`() {
        val alarm = Alarm(plan(snoozes = 1)).rings().snooze(0).ringsAgain(300)
        val before = alarm.record

        assertEquals(emptyList(), alarm.snooze(310).effects)
        assertEquals(before, alarm.record)
    }

    @Test
    fun `the snoozes start over the next morning`() {
        val alarm = Alarm(plan(repeats = everyDay, snoozes = 1)).rings().snooze(0).rings(DAY).snooze(DAY + 5)

        assertEquals(1, alarm.record.snoozesUsed)
        assertEquals(DAY + 305, alarm.followUp)
    }

    // When the snoozes run out

    private fun usedUp(plan: AlarmPlan) = Alarm(plan).rings().snooze(0).ringsAgain(300).snooze(300).ringsAgain(600)

    @Test
    fun `stop still ends the alarm while a snooze is left`() {
        val alarm = Alarm(plan(snoozes = 2)).rings().snooze(0).ringsAgain(300).stop(305)
        assertEquals(AlarmPhase.FINISHED, alarm.phase)
    }

    @Test
    fun `after the last snooze, stop asks for one challenge`() {
        val alarm = usedUp(plan(repeats = everyDay, snoozes = 2)).stop(605)
        assertEquals(AlarmPhase.CHALLENGE, alarm.phase)

        alarm.solve(620)
        assertEquals(AlarmPhase.IDLE, alarm.phase)
        assertEquals(0, alarm.record.challengeCount)
    }

    @Test
    fun `an alarm with snooze off asks for none`() {
        assertEquals(AlarmPhase.FINISHED, Alarm(plan(snoozes = 0)).rings().stop(5).phase)
    }

    @Test
    fun `an alarm with challenges keeps its own`() {
        assertEquals(2, usedUp(plan(snoozes = 2, challenges = 2)).record.challengeCount)
    }

    @Test
    fun `the wake-up check comes after that challenge`() {
        assertEquals(AlarmPhase.CHECK, usedUp(plan(snoozes = 2, check = 5)).stop(605).solve(620).phase)
    }

    @Test
    fun `a ring belongs to a morning`() {
        assertNull(Alarm(plan()).record.morning)
        assertNotNull(Alarm(plan()).rings().record.morning)
    }
}
