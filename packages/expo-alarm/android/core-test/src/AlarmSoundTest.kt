package expo.modules.alarm.core

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class AlarmSoundTest {
    private fun sound(vararg alarms: Alarm) = soundOf(alarms.map { it.record })

    @Test
    fun `only a ringing alarm sounds`() {
        assertNull(sound(Alarm(plan())))
        assertNotNull(sound(Alarm(plan()).rings()))
        assertNull(sound(Alarm(plan()).rings().snooze(5)))
        assertNull(sound(Alarm(plan(challenges = 1)).rings().stop(5)))
    }

    @Test
    fun `the sound goes on during a challenge if the alarm asks for it`() {
        val alarm = Alarm(plan(challenges = 1, check = 5).copy(soundInChallenge = true)).rings().stop(5)
        assertEquals(false, sound(alarm)?.isRinging)
        assertNull(sound(alarm.solve(20)))
    }

    @Test
    fun `the challenge sound can be switched off and on`() {
        val alarm = Alarm(plan(challenges = 1).copy(soundInChallenge = true)).rings().stop(0)
        assertNull(sound(alarm.at(5) { setChallengeSound(it, false) }))
        assertNotNull(sound(alarm.at(6) { setChallengeSound(it, true) }))
    }

    @Test
    fun `the first of two ringing alarms sounds, and then the other`() {
        val first = Alarm(plan()).rings()
        val second = Alarm(plan(id = "b")).rings(at = 30)
        assertEquals("a", sound(second, first)?.plan?.id)
        assertEquals("b", sound(second, first.stop(40))?.plan?.id)
    }

    @Test
    fun `snooze is offered only while some are left`() {
        val alarm = Alarm(plan(snoozes = 1)).rings()
        assertTrue(sound(alarm)!!.canSnooze)
        assertFalse(sound(alarm.snooze(0).ringsAgain(300))!!.canSnooze)
        assertFalse(sound(Alarm(plan(challenges = 1)).rings().stop(0).ringsAgain(60))!!.canSnooze)
    }

    @Test
    fun `stop needs the app for a challenge and for the wake-up check`() {
        assertFalse(sound(Alarm(plan()).rings())!!.needsApp)
        assertTrue(sound(Alarm(plan(challenges = 1)).rings())!!.needsApp)
        assertTrue(sound(Alarm(plan(snoozes = 1)).rings().snooze(0).ringsAgain(300))!!.needsApp)
        assertTrue(sound(Alarm(plan(check = 5)).rings().stop(0).ringsAgain(300))!!.needsApp)
    }

    @Test
    fun `a fade rises to the chosen level and stays there`() {
        assertEquals(0.01f, Volume.gain(100, 30, 0), 0.001f)
        assertTrue(Volume.gain(100, 30, 15_000) in 0.2f..0.4f)
        assertEquals(1f, Volume.gain(100, 30, 30_000))
        assertEquals(0.25f, Volume.gain(50, 30, 900_000), 0.001f)
    }

    @Test
    fun `the volume can never be silent`() {
        assertEquals(0.04f, Volume.gain(0, 0, 0), 0.001f)
        assertEquals(1f, Volume.gain(150, 0, 0))
    }

    @Test
    fun `the lowest good volume is rounded up`() {
        assertEquals(3, Volume.lowestGood(7))
        assertEquals(5, Volume.lowestGood(15))
    }
}
