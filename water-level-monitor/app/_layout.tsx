import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { COLORS } from '@/constants/theme';
import { MonitoringProvider } from '@/context/MonitoringContext';

export default function RootLayout() {
  const content = (
    <SafeAreaProvider>
      <MonitoringProvider>
        <StatusBar style="dark" backgroundColor={COLORS.surface} />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="simulator" />
        </Stack>
      </MonitoringProvider>
    </SafeAreaProvider>
  );

  if (Platform.OS === 'web') {
    return (
      <View style={styles.webBackdrop}>
        <View style={styles.webPhoneShell}>{content}</View>
      </View>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  webBackdrop: {
    flex: 1,
    backgroundColor: '#E9ECE9',
    alignItems: 'center',
  },
  webPhoneShell: {
    flex: 1,
    width: '100%',
    maxWidth: 460,
    backgroundColor: COLORS.background,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: COLORS.border,
  },
});
