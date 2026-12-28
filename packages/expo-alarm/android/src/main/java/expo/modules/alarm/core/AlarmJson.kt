package expo.modules.alarm.core

import com.google.gson.JsonArray
import com.google.gson.JsonElement
import com.google.gson.JsonObject
import java.time.Instant

// Written out by hand, because Gson leaves out Kotlin's defaults: a field that an older version did not
// save would become 0 or null, whatever its type says. A new field needs a default here.

fun AlarmRecord.toJson() = JsonObject().apply {
    add("plan", plan.toJson())
    addProperty("mainAt", mainAt?.toEpochMilli())
    addProperty("phase", phase.name)
    addProperty("ringingSince", ringingSince?.toEpochMilli())
    addProperty("snoozesUsed", snoozesUsed)
    addProperty("challengesDone", challengesDone)
    addProperty("soundChoice", soundChoice)
    addProperty("followUpAt", followUpAt?.toEpochMilli())
    addProperty("tripUntil", tripUntil?.toEpochMilli())
    addProperty("morning", morning)
}

private fun AlarmPlan.toJson() = JsonObject().apply {
    addProperty("id", id)
    addProperty("label", label)
    addProperty("hour", hour)
    addProperty("minute", minute)
    add("repeatDays", JsonArray().also { days -> repeatDays.forEach(days::add) })
    addProperty("sound", sound)
    addProperty("snoozeMinutes", snoozeMinutes)
    addProperty("maxSnoozes", maxSnoozes)
    addProperty("challengeCount", challengeCount)
    addProperty("volume", volume)
    addProperty("fadeInSeconds", fadeInSeconds)
    addProperty("soundInChallenge", soundInChallenge)
    addProperty("wakeCheckMinutes", wakeCheckMinutes)
}

fun alarmRecordFrom(json: JsonObject) = AlarmRecord(
    plan = alarmPlanFrom(json.getAsJsonObject("plan")),
    mainAt = json.instant("mainAt"),
    phase = json.value("phase")?.let { AlarmPhase.valueOf(it.asString) } ?: AlarmPhase.IDLE,
    ringingSince = json.instant("ringingSince"),
    snoozesUsed = json.int("snoozesUsed") ?: 0,
    challengesDone = json.int("challengesDone") ?: 0,
    soundChoice = json.value("soundChoice")?.asBoolean,
    followUpAt = json.instant("followUpAt"),
    tripUntil = json.instant("tripUntil"),
    morning = json.value("morning")?.asString
)

private fun alarmPlanFrom(json: JsonObject) = AlarmPlan(
    id = json.get("id").asString,
    label = json.get("label").asString,
    hour = json.get("hour").asInt,
    minute = json.get("minute").asInt,
    repeatDays = json.value("repeatDays")?.asJsonArray?.map { it.asInt }?.toSet() ?: emptySet(),
    sound = json.get("sound").asString,
    snoozeMinutes = json.int("snoozeMinutes") ?: 10,
    maxSnoozes = json.int("maxSnoozes") ?: 0,
    challengeCount = json.int("challengeCount") ?: 0,
    volume = json.int("volume") ?: 100,
    fadeInSeconds = json.int("fadeInSeconds") ?: 0,
    soundInChallenge = json.value("soundInChallenge")?.asBoolean ?: false,
    wakeCheckMinutes = json.int("wakeCheckMinutes") ?: 0
)

private fun JsonObject.value(name: String): JsonElement? = get(name)?.takeUnless { it.isJsonNull }

private fun JsonObject.int(name: String): Int? = value(name)?.asInt

private fun JsonObject.instant(name: String): Instant? = value(name)?.let { Instant.ofEpochMilli(it.asLong) }
