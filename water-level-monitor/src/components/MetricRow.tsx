import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING } from '@/constants/theme';

interface MetricRowProps {
  label: string;
  value: string;
  iconName?: keyof typeof Ionicons.glyphMap;
  valueColor?: string;
  showDivider?: boolean;
}

export function MetricRow({
  label,
  value,
  iconName,
  valueColor = COLORS.text,
  showDivider = true,
}: MetricRowProps) {
  return (
    <View style={[styles.row, showDivider && styles.divider]}>
      <View style={styles.left}>
        {iconName && (
          <Ionicons
            name={iconName}
            size={18}
            color={COLORS.textSecondary}
            style={styles.icon}
          />
        )}
        <Text style={styles.label}>{label}</Text>
      </View>
      <Text style={[styles.value, { color: valueColor }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: SPACING.md,
  },
  icon: {
    marginRight: SPACING.sm + 2,
  },
  label: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  value: {
    fontSize: 14,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
  },
});
