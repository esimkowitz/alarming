import { create } from 'zustand';

/** Whether the splash screen has been hidden, so that what is out of sight can be drawn too */
export const useLaunchStore = create<{ launched: boolean }>(() => ({ launched: false }));
