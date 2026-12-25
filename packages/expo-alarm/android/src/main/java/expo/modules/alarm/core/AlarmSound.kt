package expo.modules.alarm.core

import kotlin.math.ceil

/** What should be heard and shown in the notification now. */
data class AlarmSound(
    val plan: AlarmPlan,
    /** False while only its challenge is open, which some alarms go on sounding in. */
    val isRinging: Boolean,
    val isChecking: Boolean,
    val canSnooze: Boolean,
    /** Whether Stop leads to something on the screen instead of ending the alarm. */
    val needsApp: Boolean
)

/** Of several ringing alarms only the first sounds. The next one follows once it is answered. */
fun soundOf(records: List<AlarmRecord>): AlarmSound? {
    val record = records.filter { it.isRinging }.minByOrNull { it.ringingSince!! }
        ?: records.find { it.needsAnswer }?.takeIf { it.plan.soundInChallenge }
        ?: return null
    return AlarmSound(
        plan = record.plan,
        isRinging = record.isRinging,
        isChecking = record.isChecking,
        canSnooze = record.isRinging && record.snoozesLeft > 0,
        needsApp = record.isChecking || record.challengeCount > 0
    )
}

object Volume {
    /** An alarm must always be audible. */
    private const val QUIETEST = 20

    /** Below this share of its maximum, the phone's alarm volume may not wake anyone. */
    private const val VERY_LOW = 0.3

    /**
     * How much to scale the sound at a moment, the same as `RingSound.gain` on iOS. Squared because
     * hearing is not linear: halving the samples barely sounds quieter.
     */
    fun gain(volume: Int, fadeInSeconds: Int, elapsedMs: Long): Float {
        val progress = if (fadeInSeconds <= 0) 1.0 else (elapsedMs / (fadeInSeconds * 1000.0)).coerceIn(0.0, 1.0)
        val level = volume.coerceIn(QUIETEST, 100) / 100.0 * (0.1 + 0.9 * progress)
        return (level * level).toFloat()
    }

    /** The lowest step of the phone's alarm volume that is not very low. */
    fun lowestGood(max: Int): Int = ceil(max * VERY_LOW).toInt()
}
