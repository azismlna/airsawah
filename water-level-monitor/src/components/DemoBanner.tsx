import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import { COLORS, RADIUS, SPACING } from '@/constants/theme';

interface DemoBannerProps {
  visible: boolean;
}

export function DemoBanner({ visible }: DemoBannerProps) {
  const router = useRouter();
  const pathname = usePathname();

  if (!visible) return null;

  const isOnSimulator = pathname === '/simulator';

  return (
    <View style={styles.container} accessibilityRole="text">
      <Ionicons
        name="flask-outline"
        size={16}
        color={COLORS.demoBannerText}
        style={styles.icon}
      />
      <Text style={styles.text}>Mode Demo</Text>
      {!isOnSimulator && (
        <Pressable
          onPress={() => router.push('/simulator')}
          style={({ pressed }) => [
            styles.simLink,
            pressed && styles.simLinkPressed,
          ]}
        >
          <Text style={styles.simLinkText}>Simulasi →</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.demoBannerBg,
    borderColor: COLORS.demoBannerBorder,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginBottom: SPACING.md,
    gap: SPACING.xs,
  },
  icon: {
    marginRight: 4,
  },
  text: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.demoBannerText,
  },
  simLink: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
    backgroundColor: 'rgba(138, 90, 0, 0.12)',
  },
  simLinkPressed: {
    opacity: 0.7,
  },
  simLinkText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.demoBannerText,
  },
});
