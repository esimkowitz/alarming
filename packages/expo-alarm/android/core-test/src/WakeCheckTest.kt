package expo.modules.alarm.core

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class WakeCheckTest {
    /** Solved after 30 seconds, so the check comes at 330 */
    private fun waiting(repeats: Set<Int> = emptySet()) =
        Alarm(plan(challenges = 1, check = 5, repeats = repeats)).rings().stop(0).solve(30)

    private fun asking(repeats: Set<Int> = emptySet()) = waiting(repeats).ringsAgain(330).stop(340)

    @Test
    fun `finishing the challenge sets the check`() {
        val alarm = waiting()

        assertEquals(AlarmPhase.CHECK, alarm.phase)
        assertEquals(330, alarm.sets(Slot.FOLLOW_UP))
        assertTrue(alarm.silences)
    }

    @Test
    fun `stopping an alarm without a challenge sets the check`() {
        val alarm = Alarm(plan(check = 5)).rings().stop(0)

        assertEquals(AlarmPhase.CHECK, alarm.phase)
        assertEquals(300, alarm.sets(Slot.FOLLOW_UP))
        assertTrue(alarm.silences)
    }

    @Test
    fun `finishing again before the check does nothing`() {
        val alarm = waiting()
        assertEquals(emptyList(), alarm.solve(31).effects)
        assertEquals(AlarmPhase.CHECK, alarm.phase)
    }

    @Test
    fun `stopping the check asks the question`() {
        val alarm = asking()
        assertEquals(AlarmPhase.ASKING, alarm.phase)
        assertEquals(400, alarm.sets(Slot.FOLLOW_UP))
    }

    @Test
    fun `not answering rings again every time`() {
        val alarm = asking().ringsAgain(400).stop(410)
        assertEquals(AlarmPhase.ASKING, alarm.phase)
        assertEquals(470, alarm.followUp)
    }

    @Test
    fun `leaving the question brings the alarm back quickly`() {
        assertEquals(355, asking().leave(345).followUp)
    }

    @Test
    fun `answering ends a one-time alarm`() {
        val alarm = asking().confirm(345)
        assertEquals(AlarmPhase.FINISHED, alarm.phase)
        assertTrue(alarm.cancels(Slot.FOLLOW_UP))
    }

    @Test
    fun `answering keeps a repeating alarm`() {
        val alarm = asking(everyDay).confirm(345)
        assertEquals(AlarmPhase.IDLE, alarm.phase)
        assertEquals(DAY, alarm.main)
    }

    @Test
    fun `the check can be answered while it rings, but not before`() {
        val alarm = waiting().confirm(100)
        assertEquals(emptyList(), alarm.effects)

        alarm.ringsAgain(330).confirm(335)
        assertEquals(AlarmPhase.FINISHED, alarm.phase)
        assertFalse(alarm.record.isRinging)
        assertTrue(alarm.silences)
    }

    @Test
    fun `the check cannot be snoozed`() {
        assertEquals(emptyList(), waiting().ringsAgain(330).snooze(340).effects)
        assertEquals(emptyList(), asking().ringsAgain(400).snooze(410).effects)
    }

    @Test
    fun `the next alarm starts over`() {
        assertEquals(AlarmPhase.CHALLENGE, asking(everyDay).rings(DAY).stop(DAY + 5).phase)
    }
}
