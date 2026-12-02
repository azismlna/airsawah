import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS, SPACING } from '@/constants/theme';
import { WaterStatus } from '@/types/telemetry';

type BadgeTone = 'normal' | 'warning' | 'danger' | 'neutral';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
}

export function getWaterStatusTone(status: WaterStatus | null): BadgeTone {
  if (status === 'Normal') return 'normal';
  if (status === 'Air Rendah') return 'warning';
  if (status === 'Air Tinggi') return 'danger';
  return 'neutral';
}

const TONE_STYLES: Record<BadgeTone, { bg: string; text: string }> = {
  normal: { bg: COLORS.primarySoft, text: COLORS.primary },
  warning: { bg: COLORS.warningSoft, text: COLORS.warning },
  danger: { bg: COLORS.dangerSoft, text: COLORS.danger },
  neutral: { bg: COLORS.surfaceSubtle, text: COLORS.textSecondary },
};

export function StatusBadge({ label, tone = 'neutral' }: StatusBadgeProps) {
  const colors = TONE_STYLES[tone];
  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }]}>
      <Text style={[styles.text, { color: colors.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 1,
    borderRadius: RADIUS.pill,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
  },
});
