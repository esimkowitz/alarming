package expo.modules.alarm.core

import java.time.LocalDateTime
import java.time.ZoneId
import kotlin.test.Test
import kotlin.test.assertEquals

class NextDueTest {
    private val newYork = ZoneId.of("America/New_York")

    private fun plan(hour: Int, minute: Int = 0, repeats: Set<Int> = emptySet()) =
        AlarmPlan(id = "a", label = "Work", hour = hour, minute = minute, repeatDays = repeats, sound = "bell")

    /** The next time after a local time, both in New York */
    private fun next(plan: AlarmPlan, after: String): String =
        plan.nextDue(LocalDateTime.parse(after).atZone(newYork).toInstant(), newYork)
            .atZone(newYork).toLocalDateTime().toString()

    // 2026-12-24 is a Thursday

    @Test
    fun `later today`() {
        assertEquals("2026-12-24T07:30", next(plan(7, 30), after = "2026-12-24T06:00"))
    }

    @Test
    fun `tomorrow once the time has passed, also in the same minute`() {
        assertEquals("2026-12-25T07:00", next(plan(7), after = "2026-12-24T07:00"))
        assertEquals("2026-12-25T07:00", next(plan(7), after = "2026-12-24T07:00:20"))
    }

    @Test
    fun `the next chosen weekday`() {
        val mondayAndFriday = setOf(1, 5)
        assertEquals("2026-12-25T07:00", next(plan(7, repeats = mondayAndFriday), after = "2026-12-24T09:00"))
        assertEquals("2026-12-28T07:00", next(plan(7, repeats = mondayAndFriday), after = "2026-12-25T09:00"))
    }

    @Test
    fun `Sunday is day 0`() {
        assertEquals("2026-12-27T07:00", next(plan(7, repeats = setOf(0)), after = "2026-12-24T09:00"))
    }

    @Test
    fun `a week later if today was the only day`() {
        assertEquals("2026-12-31T07:00", next(plan(7, repeats = setOf(4)), after = "2026-12-24T07:00"))
    }

    @Test
    fun `keeps its time of day when the clocks change`() {
        assertEquals("2026-03-08T07:00", next(plan(7), after = "2026-03-07T08:00"))
        assertEquals("2026-11-01T07:00", next(plan(7), after = "2026-10-31T08:00"))
    }

    @Test
    fun `a time that is skipped rings as soon as the clocks have changed`() {
        assertEquals("2026-03-08T03:00", next(plan(2, 30), after = "2026-03-07T12:00"))
    }

    @Test
    fun `a time that comes twice rings once`() {
        val first = plan(1, 30).nextDue(LocalDateTime.parse("2026-10-31T12:00").atZone(newYork).toInstant(), newYork)
        assertEquals("2026-11-01T05:30:00Z", first.toString())
        assertEquals("2026-11-02T06:30:00Z", plan(1, 30).nextDue(first, newYork).toString())
    }

    @Test
    fun `follows the time zone`() {
        val now = LocalDateTime.parse("2026-12-24T12:00").atZone(newYork).toInstant()
        assertEquals("2026-12-25T12:00:00Z", plan(7).nextDue(now, newYork).toString())
        assertEquals("2026-12-25T06:00:00Z", plan(7).nextDue(now, ZoneId.of("Europe/Berlin")).toString())
    }
}
