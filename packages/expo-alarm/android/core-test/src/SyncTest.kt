package expo.modules.alarm.core

import java.time.ZoneId
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class SyncTest {
    private fun Alarm.sync(at: Long, plan: AlarmPlan? = record.plan) =
        rules(at).sync(listOfNotNull(plan), listOf(record))

    // Setting and removing

    @Test
    fun `setting an alarm sets only its time`() {
        assertEquals(listOf(AlarmEffect.Set(Slot.MAIN, sevenAM)), Alarm(plan()).effects)
    }

    @Test
    fun `changing a snoozed alarm starts it fresh`() {
        val alarm = Alarm(plan()).rings().snooze(0).at(10) { set(plan(hour = 8), replacing = it) }

        assertEquals(AlarmPhase.IDLE, alarm.phase)
        assertEquals(3600, alarm.sets(Slot.MAIN))
        assertTrue(alarm.cancels(Slot.FOLLOW_UP))
        assertNull(alarm.followUp)
    }

    @Test
    fun `changing a ringing alarm sets its new time before silencing it`() {
        val effects = Alarm(plan()).rings().at(10) { set(plan(hour = 8), replacing = it) }.effects

        assertTrue(effects.first() is AlarmEffect.Set)
        assertTrue(AlarmEffect.Silence in effects)
        assertTrue(AlarmEffect.Cancel(Slot.BACKUP) in effects)
    }

    @Test
    fun `removing an alarm leaves nothing behind`() {
        val alarm = Alarm(plan(repeats = everyDay)).rings()
        val effects = alarm.rules(5).remove(alarm.record)

        assertEquals(
            Slot.entries.map { AlarmEffect.Cancel(it) }.toSet(),
            effects.filter { it is AlarmEffect.Cancel }.toSet()
        )
        assertTrue(AlarmEffect.Silence in effects)
    }

    // Opening the app

    @Test
    fun `a new alarm is set, and a deleted one is removed`() {
        val old = Alarm(plan(id = "old"))
        val result = old.rules(-60).sync(listOf(plan(id = "new")), listOf(old.record))

        assertEquals(listOf("new"), result.records.map { it.plan.id })
        assertEquals(listOf(AlarmEffect.Set(Slot.MAIN, sevenAM)), result.effects["new"])
        assertTrue(AlarmEffect.Cancel(Slot.MAIN) in result.effects.getValue("old"))
    }

    @Test
    fun `a changed alarm is set again`() {
        val result = Alarm(plan()).sync(-60, plan(hour = 8))
        assertEquals(sevenAM.plusSeconds(3600), result.records.single().mainAt)
    }

    @Test
    fun `an alarm that was changed while it is snoozed starts fresh`() {
        val result = Alarm(plan()).rings().snooze(0).sync(10, plan(hour = 8))

        assertEquals(AlarmPhase.IDLE, result.records.single().phase)
        assertTrue(AlarmEffect.Cancel(Slot.FOLLOW_UP) in result.effects.getValue("a"))
    }

    @Test
    fun `what an alarm is doing does not change`() {
        val doing = listOf(
            Alarm(plan(repeats = everyDay)),
            Alarm(plan()).rings(),
            Alarm(plan()).rings().snooze(5),
            Alarm(plan(challenges = 2)).rings().stop(5).solve(8),
            Alarm(plan(check = 5)).rings().stop(5)
        )
        for (alarm in doing) {
            val at = if (alarm.record.morning == null) -10L else 10L
            val result = alarm.sync(at)
            assertEquals(alarm.record, result.records.single())
            assertFalse(AlarmEffect.Silence in result.effects.getValue("a"))
        }
    }

    @Test
    fun `a finished one-time alarm is reported, and not set again`() {
        val result = Alarm(plan()).rings().stop(5).sync(60)

        assertEquals(listOf("a"), result.finished)
        assertEquals(emptyList(), result.effects["a"])
    }

    @Test
    fun `a finished alarm can be set again`() {
        val alarm = Alarm(plan()).rings().stop(5).at(60) { set(it.plan, replacing = it) }

        assertEquals(AlarmPhase.IDLE, alarm.phase)
        assertEquals(DAY, alarm.main)
    }

    // After a restart, or when Android has dropped everything

    @Test
    fun `everything still to come is set again`() {
        val alarm = Alarm(plan(repeats = everyDay)).rings().snooze(5).restore(60)

        assertEquals(305, alarm.sets(Slot.FOLLOW_UP))
        assertEquals(DAY, alarm.sets(Slot.MAIN))
    }

    @Test
    fun `an alarm that was due a moment ago rings now`() {
        val alarm = Alarm(plan()).restore(5 * 60)
        assertNotNull(alarm.ring)
        assertEquals(sevenAM.toEpochMilli(), alarm.log.single().at)
    }

    @Test
    fun `an alarm that was due long ago does not ring, and was not missed by anyone`() {
        val once = Alarm(plan()).restore(3600)
        assertEquals(AlarmPhase.FINISHED, once.phase)
        assertNull(once.ring)
        assertEquals(emptyList(), once.log)

        val repeating = Alarm(plan(repeats = everyDay)).restore(3600)
        assertEquals(DAY, repeating.sets(Slot.MAIN))
        assertEquals(emptyList(), repeating.log)
    }

    @Test
    fun `a restart does not get rid of a ringing alarm`() {
        val alarm = Alarm(plan()).rings().restore(120)
        assertEquals(AlarmEffect.Ring(fadesIn = false), alarm.ring)
        assertEquals(180, alarm.sets(Slot.BACKUP))

        val late = Alarm(plan()).rings().restore(3600)
        assertNull(late.ring)
        assertEquals(AlarmPhase.FINISHED, late.phase)
        assertEquals(listOf(WakeEvent.Kind.missed), late.log.map { it.kind })
    }

    @Test
    fun `a restart does not get rid of a challenge`() {
        val alarm = Alarm(plan(challenges = 1)).rings().stop(0).restore(30 * 60)
        assertNotNull(alarm.ring)
        assertEquals(AlarmPhase.CHALLENGE, alarm.phase)

        val afternoon = Alarm(plan(challenges = 1)).rings().stop(0).restore(3 * 3600)
        assertNull(afternoon.ring)
        assertEquals(AlarmPhase.FINISHED, afternoon.phase)
        assertEquals(listOf(WakeEvent.Kind.missed), afternoon.log.map { it.kind })
    }

    @Test
    fun `a restart does not get rid of the wake-up check`() {
        val waiting = Alarm(plan(check = 5)).rings().stop(0).restore(60)
        assertEquals(300, waiting.sets(Slot.FOLLOW_UP))
        assertEquals(AlarmPhase.CHECK, waiting.phase)

        val asking = Alarm(plan(check = 5)).rings().stop(0).ringsAgain(300).stop(310).restore(600)
        assertNotNull(asking.ring)
        assertEquals(AlarmPhase.ASKING, asking.phase)
    }

    @Test
    fun `a snooze that ended long ago is over`() {
        val alarm = Alarm(plan(repeats = everyDay)).rings().snooze(0).restore(7200)

        assertNull(alarm.ring)
        assertEquals(AlarmPhase.IDLE, alarm.phase)
        assertNull(alarm.followUp)
        assertEquals(DAY, alarm.main)
        assertEquals(listOf(WakeEvent.Kind.missed), alarm.log.map { it.kind })
    }

    @Test
    fun `today's alarm comes before what is left of yesterday's`() {
        val alarm = Alarm(plan(repeats = everyDay, challenges = 1)).rings().stop(0).restore(DAY + 60)

        assertNotNull(alarm.ring)
        assertEquals(AlarmPhase.IDLE, alarm.phase)
        assertEquals(2 * DAY, alarm.main)
        assertEquals(listOf(WakeEvent.Kind.missed, WakeEvent.Kind.rang), alarm.log.map { it.kind })
    }

    // Time zones

    @Test
    fun `an alarm moves with the time zone`() {
        // Seven in Berlin comes an hour before seven in London
        val alarm = Alarm(plan(repeats = everyDay), setAt = -7200).restore(-7200, ZoneId.of("Europe/Berlin"))
        assertEquals(-3600, alarm.sets(Slot.MAIN))
        assertEquals(-3600, alarm.main)
    }

    @Test
    fun `a snooze does not move with the time zone`() {
        val alarm = Alarm(plan()).rings().snooze(0).restore(60, ZoneId.of("Asia/Tokyo"))
        assertEquals(300, alarm.followUp)
        assertNull(alarm.main)
    }
}
