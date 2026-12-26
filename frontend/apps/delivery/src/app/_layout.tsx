import '../global.css';
import { FiraCode_500Medium } from '@expo-google-fonts/fira-code';
import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
} from '@expo-google-fonts/manrope';
import { Satisfy_400Regular } from '@expo-google-fonts/satisfy';
import { LahmThemeProvider, useLahmTheme } from '@lahm/ui';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

function RootNavigator() {
  const { isDark } = useLahmTheme();

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Satisfy_400Regular,
    FiraCode_500Medium,
  });

  if (!fontsLoaded) {
    return null;
  }

  return (
    <LahmThemeProvider initialPreference="system">
      <RootNavigator />
    </LahmThemeProvider>
  );
}
