import '../global.css';
import { FiraCode_500Medium } from '@expo-google-fonts/fira-code';
import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
} from '@expo-google-fonts/manrope';
import { Satisfy_400Regular } from '@expo-google-fonts/satisfy';
import { createLahmQueryClient } from '@lahm/api';
import { LahmThemeProvider, useLahmTheme } from '@lahm/ui';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { NavigationBar } from 'expo-navigation-bar';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { loadStoredAuthTokens } from '../features/auth/services/tokenStorage.service';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  const { isDark } = useLahmTheme();

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <NavigationBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="location" />
        <Stack.Screen name="search" />
        <Stack.Screen name="category/[category]" />
        <Stack.Screen name="outlet/[outletId]" />
        <Stack.Screen name="cart" />
        <Stack.Screen name="auth/phone" />
        <Stack.Screen name="auth/otp" />
        <Stack.Screen name="auth/customer-details" />
        <Stack.Screen
          name="order-result"
          options={{ gestureEnabled: false }}
        />
        <Stack.Screen name="orders/[orderId]" />
        <Stack.Screen name="track/[orderId]" />
        <Stack.Screen name="support/index" />
        <Stack.Screen name="support/report" />
        <Stack.Screen name="support/[ticketId]" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [queryClient] = useState(createLahmQueryClient);
  const [fontsLoaded, fontError] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Satisfy_400Regular,
    FiraCode_500Medium,
    LahmWordmark: Satisfy_400Regular,
  });
  const isReady = fontsLoaded || fontError !== null;

  useEffect(() => {
    void loadStoredAuthTokens();
  }, []);

  useEffect(() => {
    if (isReady) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [isReady]);

  if (!isReady) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <LahmThemeProvider initialPreference="system">
        <RootNavigator />
      </LahmThemeProvider>
    </QueryClientProvider>
  );
}
