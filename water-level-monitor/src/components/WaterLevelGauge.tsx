import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS, SPACING } from '@/constants/theme';
import { WaterStatus } from '@/types/telemetry';
import { formatCm } from '@/utils/formatters';

interface WaterLevelGaugeProps {
  waterLevelCm: number;
  minThresholdCm: number;
  maxThresholdCm: number;
  sensorHeightCm: number;
  status: WaterStatus | null;
}

export function WaterLevelGauge({
  waterLevelCm,
  minThresholdCm,
  maxThresholdCm,
  sensorHeightCm,
  status,
}: WaterLevelGaugeProps) {
  const safeMax = sensorHeightCm > 0 ? sensorHeightCm : 30;
  const levelPct = Math.max(0, Math.min(100, (waterLevelCm / safeMax) * 100));
  const minPct = Math.max(0, Math.min(100, (minThresholdCm / safeMax) * 100));
  const maxPct = Math.max(0, Math.min(100, (maxThresholdCm / safeMax) * 100));

  const markerColor =
    status === 'Air Tinggi'
      ? COLORS.danger
      : status === 'Air Rendah'
        ? COLORS.warning
        : COLORS.primary;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>Posisi Air di Sawah</Text>
        <Text style={styles.rangeLabel}>
          Batas aman: {formatCm(minThresholdCm)} – {formatCm(maxThresholdCm)}
        </Text>
      </View>

      <View style={styles.trackWrap}>
        <View style={styles.track}>
          {/* Normal range highlight band */}
          <View
            style={[
              styles.normalBand,
              {
                left: `${minPct}%`,
                width: `${Math.max(0, maxPct - minPct)}%`,
              },
            ]}
          />
        </View>

        {/* Boundary ruler ticks */}
        <View style={[styles.endTick, { left: 0 }]} />
        <View style={[styles.thresholdTick, { left: `${minPct}%` }]} />
        <View style={[styles.thresholdTick, { left: `${maxPct}%` }]} />
        <View style={[styles.endTick, { right: 0 }]} />

        {/* Current level circular marker */}
        <View
          style={[
            styles.marker,
            {
              left: `${levelPct}%`,
              backgroundColor: markerColor,
            },
          ]}
        />
      </View>

      <View style={styles.scaleRow}>
        <Text style={styles.scaleText}>0 cm</Text>
        <Text style={styles.scaleText}>Min {minThresholdCm} cm</Text>
        <Text style={styles.scaleText}>Maks {maxThresholdCm} cm</Text>
        <Text style={styles.scaleText}>{safeMax} cm</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: SPACING.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm + 2,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  rangeLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  trackWrap: {
    height: 24,
    justifyContent: 'center',
    position: 'relative',
  },
  track: {
    height: 8,
    backgroundColor: '#E5EAE6',
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
    position: 'relative',
  },
  normalBand: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    backgroundColor: '#B8DAC6',
  },
  endTick: {
    position: 'absolute',
    width: 1.5,
    height: 16,
    backgroundColor: '#B8C1BC',
    borderRadius: 1,
  },
  thresholdTick: {
    position: 'absolute',
    width: 1.5,
    height: 18,
    backgroundColor: COLORS.textSecondary,
    opacity: 0.7,
    marginLeft: -0.75,
  },
  marker: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    marginLeft: -9,
    borderWidth: 3,
    borderColor: COLORS.surface,
  },
  scaleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.xs,
  },
  scaleText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontVariant: ['tabular-nums'],
  },
});
