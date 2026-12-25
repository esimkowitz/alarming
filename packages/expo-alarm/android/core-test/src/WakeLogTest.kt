package expo.modules.alarm.core

import expo.modules.alarm.core.WakeEvent.Kind
import java.time.ZoneId
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotEquals
import kotlin.test.assertTrue

class WakeLogTest {
    private val Alarm.times get() = log.map { (it.at - sevenAM.toEpochMilli()) / 1000 }

    @Test
    fun `a ring is logged when it was due`() {
        val alarm = Alarm(plan()).rings(at = 2)
        assertEquals(listOf(Kind.rang), alarm.kinds)
        assertEquals(listOf(0L), alarm.times)
        assertEquals("a", alarm.log[0].alarmId)
        assertEquals("Work", alarm.log[0].label)
    }

    @Test
    fun `stopping logs getting up`() {
        val alarm = Alarm(plan()).rings()
        val morning = alarm.log[0].morning
        alarm.stop(20)

        assertEquals(listOf(Kind.up), alarm.kinds)
        assertEquals(listOf(20L), alarm.times)
        assertEquals(morning, alarm.log[0].morning)
    }

    @Test
    fun `each day is a morning of its own`() {
        val alarm = Alarm(plan(repeats = everyDay)).rings()
        val first = alarm.log[0].morning
        alarm.stop(20).rings(DAY)

        assertEquals(listOf(Kind.rang), alarm.kinds)
        assertNotEquals(first, alarm.log[0].morning)
    }

    @Test
    fun `a snooze and its ring belong to the same morning`() {
        val alarm = Alarm(plan()).rings().snooze(20)
        val snoozed = alarm.log.single()
        assertEquals(Kind.snoozed, snoozed.kind)

        val rang = alarm.ringsAgain(320).log.single()
        assertEquals(Kind.rang, rang.kind)
        assertEquals(snoozed.morning, rang.morning)
    }

    @Test
    fun `challenges are logged by number`() {
        val alarm = Alarm(plan(challenges = 2)).rings().stop(5)
        assertEquals(listOf(Kind.stopped), alarm.kinds)

        val first = alarm.solve(30, 0, "two mistakes").log.single()
        assertEquals(Triple(Kind.solved, 0, "two mistakes"), Triple(first.kind, first.number, first.details))

        alarm.solve(50, 1)
        assertEquals(listOf(Kind.solved, Kind.up), alarm.kinds)
        assertEquals(1, alarm.log[0].number)
    }

    @Test
    fun `the wake-up check is logged after getting up`() {
        val alarm = Alarm(plan(check = 5)).rings()
        assertEquals(listOf(Kind.up), alarm.stop(0).kinds)
        assertEquals(listOf(Kind.rang), alarm.ringsAgain(300).kinds)
        assertEquals(listOf(Kind.stopped), alarm.stop(310).kinds)
        assertEquals(listOf(Kind.awake), alarm.confirm(315).kinds)
    }

    /** Logging must never hold up the next ring or silencing this one. */
    @Test
    fun `the log comes after everything else`() {
        for (alarm in listOf(
            Alarm(plan(repeats = everyDay)).rings(),
            Alarm(plan(repeats = everyDay, challenges = 1)).rings().stop(0).rings(DAY),
            Alarm(plan(challenges = 2)).rings().stop(0).solve(5),
            Alarm(plan()).rings().stop(0)
        )) {
            val first = alarm.effects.indexOfFirst { it is AlarmEffect.Log }
            assertTrue(alarm.effects.drop(first).all { it is AlarmEffect.Log })
        }
    }

    @Test
    fun `switching an alarm off counts only once it has rung`() {
        val alarm = Alarm(plan())
        assertEquals(emptyList(), alarm.rules(-60).remove(alarm.record).log)

        alarm.rings().snooze(0)
        assertEquals(listOf(Kind.switchedOff), alarm.rules(60).remove(alarm.record).log.map { it.kind })

        alarm.at(60) { set(plan(hour = 8), replacing = it) }
        assertEquals(listOf(Kind.switchedOff), alarm.kinds)
    }

    @Test
    fun `remembers the time zone`() {
        val alarm = Alarm(plan()).at(0, ZoneId.of("America/New_York")) { due(it, Slot.MAIN) }
        assertEquals(-300, alarm.log[0].utcOffsetMinutes)
    }
}
