/** Stands in for the native module, which only exists in a built app. */
export const scheduleAlarm = jest.fn().mockResolvedValue(undefined);
export const cancelAlarm = jest.fn().mockResolvedValue(undefined);
export const syncAlarms = jest.fn().mockResolvedValue([]);
export const getAuthorizationStatus = jest.fn().mockResolvedValue('authorized');
export const requestAuthorization = jest.fn().mockResolvedValue('authorized');
