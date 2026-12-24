/** Stands in for the native module, which only exists in a built app. */
export const scheduleAlarm = jest.fn().mockResolvedValue(undefined);
export const cancelAlarm = jest.fn().mockResolvedValue(undefined);
export const syncAlarms = jest.fn().mockResolvedValue([]);
export const getAuthorizationStatus = jest.fn().mockResolvedValue('authorized');
export const requestAuthorization = jest.fn().mockResolvedValue('authorized');
export const getRingingAlarmId = jest.fn().mockReturnValue(null);
export const getPendingChallengeAlarmId = jest.fn().mockReturnValue(null);
export const scheduleChallengeSnooze = jest.fn().mockResolvedValue(undefined);
export const extendChallengeDeadline = jest.fn().mockResolvedValue(undefined);
export const dismissAlarm = jest.fn().mockResolvedValue(undefined);
export const clearChallengeState = jest.fn();
export const getWakeLog = jest.fn().mockResolvedValue([]);
export const removeFromWakeLog = jest.fn().mockResolvedValue(undefined);
export const startTestAlarm = jest.fn().mockResolvedValue(undefined);
export const stopTestAlarm = jest.fn().mockResolvedValue(undefined);
