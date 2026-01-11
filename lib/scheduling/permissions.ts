import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export type PermissionStatus = 'granted' | 'denied' | 'undetermined';

export interface NotificationPermissions {
  status: PermissionStatus;
  canSchedule: boolean;
  canShowAlerts: boolean;
  canPlaySounds: boolean;
  isTimeSensitive: boolean;
}

/**
 * Request notification permissions for alarm scheduling.
 * On iOS, requests Time Sensitive and Critical Alert permissions.
 */
export async function requestNotificationPermissions(): Promise<NotificationPermissions> {
  if (Platform.OS !== 'ios') {
    return {
      status: 'granted',
      canSchedule: true,
      canShowAlerts: true,
      canPlaySounds: true,
      isTimeSensitive: true,
    };
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();

  if (existingStatus === 'granted') {
    return getPermissionDetails();
  }

  const { status } = await Notifications.requestPermissionsAsync({
    ios: {
      allowAlert: true,
      allowSound: true,
      allowBadge: false,
      allowCriticalAlerts: true, // For alarm-style notifications
    },
  });

  if (status !== 'granted') {
    return {
      status: status as PermissionStatus,
      canSchedule: false,
      canShowAlerts: false,
      canPlaySounds: false,
      isTimeSensitive: false,
    };
  }

  return getPermissionDetails();
}

/**
 * Get current notification permission details.
 */
export async function getNotificationPermissions(): Promise<NotificationPermissions> {
  if (Platform.OS !== 'ios') {
    return {
      status: 'granted',
      canSchedule: true,
      canShowAlerts: true,
      canPlaySounds: true,
      isTimeSensitive: true,
    };
  }

  return getPermissionDetails();
}

async function getPermissionDetails(): Promise<NotificationPermissions> {
  const settings = await Notifications.getPermissionsAsync();

  const granted = settings.status === 'granted';
  const ios = settings.ios;

  return {
    status: settings.status as PermissionStatus,
    canSchedule: granted,
    canShowAlerts: granted && (ios?.allowsAlert ?? true),
    canPlaySounds: granted && (ios?.allowsSound ?? true),
    // Time Sensitive requires explicit user permission in iOS 15+
    isTimeSensitive: granted && (ios?.allowsCriticalAlerts ?? false),
  };
}

/**
 * Check if we have sufficient permissions for reliable alarm delivery.
 */
export async function hasAlarmPermissions(): Promise<boolean> {
  const permissions = await getNotificationPermissions();
  return permissions.canSchedule && permissions.canShowAlerts && permissions.canPlaySounds;
}
