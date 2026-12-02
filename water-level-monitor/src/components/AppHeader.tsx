import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { APP_CONFIG } from '@/config/appConfig';
import { COLORS, RADIUS, SPACING } from '@/constants/theme';
import { useMonitoring } from '@/context/MonitoringContext';

interface AppHeaderProps {
  title: string;
  subtitle?: string;
}

export function AppHeader({ title, subtitle }: AppHeaderProps) {
  const router = useRouter();
  const { unreadCount, settings } = useMonitoring();

  const resolvedSubtitle =
    subtitle ??
    (settings.demoMode
      ? `${APP_CONFIG.appTitle} • Mode Demo`
      : APP_CONFIG.appTitle);

  return (
    <View style={styles.container}>
      <View style={styles.left}>
        <View style={styles.iconBadge}>
          <Ionicons name="water-outline" size={20} color="#FFFFFF" />
        </View>
        <View style={styles.titleBlock}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {resolvedSubtitle}
          </Text>
        </View>
      </View>

      <View style={styles.right}>
        <Pressable
          onPress={() => router.push('/(tabs)/notifications')}
          accessibilityLabel="Buka Notifikasi"
          style={({ pressed }) => [
            styles.iconButton,
            pressed && styles.iconButtonPressed,
          ]}
        >
          <Ionicons
            name="notifications-outline"
            size={21}
            color={COLORS.text}
          />
          {unreadCount > 0 && <View style={styles.unreadDot} />}
        </Pressable>

        <Pressable
          onPress={() => router.push('/(tabs)/device')}
          accessibilityLabel="Buka Pengaturan Perangkat"
          style={({ pressed }) => [
            styles.deviceButton,
            pressed && styles.iconButtonPressed,
          ]}
        >
          <Ionicons name="settings-outline" size={18} color="#FFFFFF" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: SPACING.sm,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  titleBlock: {
    flex: 1,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  deviceButton: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconButtonPressed: {
    opacity: 0.75,
  },
  unreadDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.danger,
    borderWidth: 1.5,
    borderColor: COLORS.surface,
  },
});
