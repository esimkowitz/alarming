package expo.modules.alarm.core

import expo.modules.alarm.core.AlarmSession.Phase
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class AlarmSessionTest {
    private fun session(vararg alarms: Alarm) = sessionOf(alarms.map { it.record })

    @Test
    fun `nothing to show`() {
        assertNull(session())
        assertNull(session(Alarm(plan()), Alarm(plan(id = "b")).rings().snooze(0)))
    }

    @Test
    fun `ringing says how many snoozes are left`() {
        assertEquals(AlarmSession("a", Phase.RINGING, snoozesLeft = 3), session(Alarm(plan()).rings()))
        assertEquals(2, session(Alarm(plan()).rings().snooze(0).ringsAgain(300))?.snoozesLeft)
    }

    @Test
    fun `ringing says whether Stop asks for a challenge`() {
        fun asks(alarm: Alarm) = session(alarm)?.asksForChallenge
        assertEquals(false, asks(Alarm(plan()).rings()))
        assertEquals(true, asks(Alarm(plan(challenges = 1)).rings()))

        val lastSnooze = Alarm(plan()).rings().snooze(0).ringsAgain(300).snooze(300).ringsAgain(600).snooze(600)
        assertEquals(true, asks(lastSnooze.ringsAgain(900)))
    }

    @Test
    fun `the check asks for no challenge`() {
        val alarm = Alarm(plan(challenges = 1, check = 5)).rings().stop(0).solve(10).ringsAgain(310)
        assertEquals(AlarmSession("a", Phase.CHECK), session(alarm))
    }

    @Test
    fun `a challenge has a deadline`() {
        val alarm = Alarm(plan(challenges = 2)).rings().stop(0).solve(10)
        assertEquals(
            AlarmSession(
                "a",
                Phase.CHALLENGE,
                challengesDone = 1,
                deadline = sevenAM.plusSeconds(70),
                asksForChallenge = true
            ),
            session(alarm)
        )
    }

    @Test
    fun `a challenge says whether its sound plays`() {
        val alarm = Alarm(plan(challenges = 1).copy(soundInChallenge = true)).rings().stop(0)
        assertEquals(true, session(alarm)?.soundInChallenge)
        assertEquals(false, session(alarm.at(5) { setChallengeSound(it, false) })?.soundInChallenge)
    }

    @Test
    fun `an ignored challenge rings, and keeps what is done`() {
        val alarm = Alarm(plan(challenges = 2)).rings().stop(0).solve(10).ringsAgain(70)
        assertEquals(AlarmSession("a", Phase.RINGING, challengesDone = 1, asksForChallenge = true), session(alarm))
    }

    @Test
    fun `the check waits, then asks`() {
        val alarm = Alarm(plan(check = 5)).rings().stop(0)
        assertEquals(AlarmSession("a", Phase.WAITING, deadline = sevenAM.plusSeconds(300)), session(alarm))
        assertEquals(AlarmSession("a", Phase.CHECK), session(alarm.ringsAgain(300)))
        assertEquals(AlarmSession("a", Phase.CHECK, deadline = sevenAM.plusSeconds(370)), session(alarm.stop(310)))
    }

    @Test
    fun `of two ringing alarms, the first keeps the screen`() {
        val second = Alarm(plan(id = "b")).rings(at = 30)
        val first = Alarm(plan()).rings()
        assertEquals("a", session(second, first)?.alarmId)
        assertEquals("b", session(second, first.stop(40))?.alarmId)
    }

    @Test
    fun `a ringing alarm comes before a challenge, and a challenge before waiting`() {
        val challenge = Alarm(plan(id = "c", challenges = 1)).rings().stop(0)
        val waiting = Alarm(plan(id = "w", check = 5)).rings().stop(0)
        assertEquals("a", session(waiting, challenge, Alarm(plan()).rings())?.alarmId)
        assertEquals("c", session(waiting, challenge)?.alarmId)
    }
}
