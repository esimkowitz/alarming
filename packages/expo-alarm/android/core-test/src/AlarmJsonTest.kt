package expo.modules.alarm.core

import com.google.gson.JsonParser
import kotlin.test.Test
import kotlin.test.assertEquals

class AlarmJsonTest {
    private fun reload(record: AlarmRecord) =
        alarmRecordFrom(JsonParser.parseString(record.toJson().toString()).asJsonObject)

    @Test
    fun `an alarm is the same after saving and loading it`() {
        val full = plan(repeats = setOf(0, 6), challenges = 2, check = 5, fadeIn = 30).copy(soundInChallenge = true)
        for (alarm in listOf(
            Alarm(plan()),
            Alarm(full).rings(),
            Alarm(full).rings().stop(5).solve(10),
            Alarm(full).rings().stop(5).trip(10),
            Alarm(full).rings().stop(5).at(10) { setChallengeSound(it, false) },
            Alarm(plan()).rings().stop(5)
        )) {
            assertEquals(alarm.record, reload(alarm.record))
        }
    }

    /** An app update must never forget an alarm that is set. */
    @Test
    fun `an alarm saved without the newer fields still loads`() {
        val plan = """{"id":"a","label":"Work","hour":7,"minute":0,"sound":"bell"}"""
        val old = """{"plan":$plan,"mainAt":${sevenAM.toEpochMilli()}}"""

        assertEquals(
            AlarmRecord(AlarmPlan(id = "a", label = "Work", hour = 7, minute = 0, sound = "bell"), mainAt = sevenAM),
            alarmRecordFrom(JsonParser.parseString(old).asJsonObject)
        )
    }
}
