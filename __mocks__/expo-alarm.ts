/** Stands in for the native module, which only exists in a built app. */
export const scheduleAlarm = jest.fn().mockResolvedValue(undefined);
export const cancelAlarm = jest.fn().mockResolvedValue(undefined);
export const cancelAllAlarms = jest.fn().mockResolvedValue(undefined);
