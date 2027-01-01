package expo.modules.alarm

import android.Manifest
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import expo.modules.interfaces.permissions.Permissions
import expo.modules.interfaces.permissions.PermissionsResponse
import expo.modules.interfaces.permissions.PermissionsResponseListener
import expo.modules.interfaces.permissions.PermissionsStatus

/**
 * Whether a ringing alarm can show itself. It is heard either way. Android ties its screen to the
 * notification, so without permission for that there is neither.
 */
class ScreenAccess(private val context: Context, private val permissions: Permissions?) {
    private val manager = context.getSystemService(NotificationManager::class.java)

    fun get(then: (String) -> Unit) = answer(then) { getPermissions(it, NOTIFICATIONS) }

    fun request(then: (String) -> Unit) = answer(then) { askForPermissions(it, NOTIFICATIONS) }

    fun openSettings() {
        val needsFullScreen = manager.areNotificationsEnabled() && !canUseFullScreen
        val intent = if (needsFullScreen && Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:${context.packageName}"))
        } else {
            Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
        }
        context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    /** @param ask - How to get the permission for notifications, where Android has one */
    private fun answer(then: (String) -> Unit, ask: Permissions.(PermissionsResponseListener) -> Unit) {
        if (!mustAsk || permissions == null) {
            then(access(null))
        } else {
            permissions.ask(PermissionsResponseListener { then(access(it[NOTIFICATIONS])) })
        }
    }

    private fun access(response: PermissionsResponse?) = when {
        response != null && response.status != PermissionsStatus.GRANTED ->
            if (response.canAskAgain) "notDetermined" else "denied"

        !manager.areNotificationsEnabled() || isChannelOff -> "denied"

        !canUseFullScreen -> "notificationOnly"

        else -> "authorized"
    }

    private val mustAsk get() = Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU

    /** Each kind of notification has its own switch in the system's settings. */
    private val isChannelOff
        get() = manager.getNotificationChannel(AlarmService.CHANNEL_ID)?.importance ==
            NotificationManager.IMPORTANCE_NONE

    private val canUseFullScreen
        get() = Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE || manager.canUseFullScreenIntent()

    private companion object {
        const val NOTIFICATIONS = Manifest.permission.POST_NOTIFICATIONS
    }
}
