import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { create } from 'zustand';

/** iOS asks the tabs for the color, also while another page covers them. See `app/_layout.tsx`. */
export const useStatusBarStore = create(() => ({ isLight: false }));

/** For a page that is dark in light mode too, as long as it is shown. */
export function LightStatusBar() {
  useEffect(() => {
    useStatusBarStore.setState({ isLight: true });
    return () => useStatusBarStore.setState({ isLight: false });
  }, []);

  return Platform.OS === 'android' ? <StatusBar style="light" /> : null;
}
