import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppHeader } from '@/components/AppHeader';
import { DemoBanner } from '@/components/DemoBanner';
import { EmptyState } from '@/components/EmptyState';
import { getWaterStatusTone, StatusBadge } from '@/components/StatusBadge';
import { WaterLevelChart } from '@/components/WaterLevelChart';
import { COLORS, RADIUS, SPACING } from '@/constants/theme';
import { useMonitoring } from '@/context/MonitoringContext';
import { HistoryRange, TelemetryReading } from '@/types/telemetry';
import {
  formatCm,
  formatDateTime,
  formatShortTime,
  formatTimeWithSeconds,
} from '@/utils/formatters';
import {
  classifyWaterLevel,
  computeWaterStats,
  filterReadingsByRange,
} from '@/utils/waterLevel';

const FILTER_OPTIONS: { key: HistoryRange; label: string }[] = [
  { key: 'today', label: 'Hari Ini' },
  { key: '7d', label: '7 Hari' },
  { key: '30d', label: '30 Hari' },
];

export default function RiwayatScreen() {
  const { device, settings, readings } = useMonitoring();
  const [selectedRange, setSelectedRange] = useState<HistoryRange>('today');

  const filteredReadings = useMemo(
    () => filterReadingsByRange(readings, selectedRange),
    [readings, selectedRange]
  );

  const stats = useMemo(
    () => computeWaterStats(filteredReadings),
    [filteredReadings]
  );

  const extremesMeta = useMemo(() => {
    if (filteredReadings.length === 0) {
      return { minTime: '-', maxTime: '-' };
    }
    let minItem = filteredReadings[0];
    let maxItem = filteredReadings[0];
    for (const r of filteredReadings) {
      if (r.waterLevelCm < minItem.waterLevelCm) minItem = r;
      if (r.waterLevelCm > maxItem.waterLevelCm) maxItem = r;
    }
    const fmt = selectedRange === 'today' ? formatShortTime : formatDateTime;
    return {
      minTime: fmt(minItem.timestamp),
      maxTime: fmt(maxItem.timestamp),
    };
  }, [filteredReadings, selectedRange]);

  const listReadings = useMemo(
    () => [...filteredReadings].reverse().slice(0, 80),
    [filteredReadings]
  );

  const avgStatus =
    stats.averageCm !== null
      ? classifyWaterLevel(
          stats.averageCm,
          settings.minWaterLevelCm,
          settings.maxWaterLevelCm
        )
      : '-';

  const renderHeader = () => (
    <View>
      <DemoBanner visible={settings.demoMode} />

      <View style={styles.headerBlock}>
        <Text style={styles.title}>Riwayat Pengukuran</Text>
        <Text style={styles.subtitle}>
          {device.locationName} • {device.deviceName}
        </Text>
      </View>

      {/* Large Farmer-Friendly Filter Pills */}
      <View style={styles.filterRow}>
        {FILTER_OPTIONS.map((opt) => {
          const active = selectedRange === opt.key;
          return (
            <Pressable
              key={opt.key}
              onPress={() => setSelectedRange(opt.key)}
              style={[styles.filterPill, active && styles.filterPillActive]}
            >
              <Text
                style={[
                  styles.filterText,
                  active && styles.filterTextActive,
                ]}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Chart Card */}
      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Perubahan Tinggi Air (cm)</Text>
          <Text style={styles.sectionMeta}>{stats.count} data</Text>
        </View>
        <WaterLevelChart
          readings={filteredReadings}
          minThresholdCm={settings.minWaterLevelCm}
          maxThresholdCm={settings.maxWaterLevelCm}
          sensorHeightCm={settings.sensorHeightCm}
          height={195}
          xAxisMode={selectedRange === 'today' ? 'time' : 'date'}
          showDots
        />
      </View>

      {/* 3-Column Summary Statistics Card */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryCol}>
          <Text style={styles.statLabel}>Rata-rata</Text>
          <Text style={styles.statValue}>{formatCm(stats.averageCm)}</Text>
          <Text style={styles.statSub}>{avgStatus}</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryCol}>
          <Text style={styles.statLabel}>Terendah</Text>
          <Text style={styles.statValue}>{formatCm(stats.minCm)}</Text>
          <Text style={styles.statSub}>{extremesMeta.minTime}</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryCol}>
          <Text style={styles.statLabel}>Tertinggi</Text>
          <Text style={styles.statValue}>{formatCm(stats.maxCm)}</Text>
          <Text style={styles.statSub}>{extremesMeta.maxTime}</Text>
        </View>
      </View>

      <View style={styles.listHeaderRow}>
        <Text style={styles.listHeading}>CATATAN PENGUKURAN</Text>
        <Text style={styles.listSubHeading}>Terbaru</Text>
      </View>
    </View>
  );

  const renderItem = ({ item }: { item: TelemetryReading }) => {
    const status = classifyWaterLevel(
      item.waterLevelCm,
      settings.minWaterLevelCm,
      settings.maxWaterLevelCm
    );
    const timeText =
      selectedRange === 'today'
        ? formatTimeWithSeconds(item.timestamp)
        : formatDateTime(item.timestamp);

    return (
      <View style={styles.historyRow}>
        <View style={styles.dropIconCircle}>
          <Ionicons name="water-outline" size={18} color={COLORS.primary} />
        </View>

        <View style={styles.historyCenter}>
          <View style={styles.historyTopLine}>
            <Text style={styles.historyLevel}>
              {formatCm(item.waterLevelCm)}
            </Text>
            <StatusBadge label={status} tone={getWaterStatusTone(status)} />
          </View>
          <Text style={styles.historyTime}>
            {timeText} • Jarak {formatCm(item.measuredDistanceCm)}
          </Text>
        </View>

        <View style={styles.batteryCol}>
          <Ionicons
            name="battery-half-outline"
            size={15}
            color={COLORS.textSecondary}
          />
          <Text style={styles.batteryText}>{item.batteryPercent}%</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <AppHeader title="Riwayat" />
      <FlatList
        data={listReadings}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <EmptyState
            iconName="analytics-outline"
            title="Belum Ada Data Riwayat"
            description="Data pengukuran untuk rentang waktu ini belum tersedia."
          />
        }
        contentContainerStyle={styles.content}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  headerBlock: {
    marginBottom: SPACING.md,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  filterRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  filterPill: {
    flex: 1,
    paddingVertical: SPACING.sm + 3,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterPillActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: '#B8DAC6',
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  filterTextActive: {
    color: COLORS.primary,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  sectionMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  summaryCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.md + 2,
    marginBottom: SPACING.lg,
  },
  summaryCol: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: SPACING.xs,
  },
  summaryDivider: {
    width: 1,
    backgroundColor: COLORS.border,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    fontVariant: ['tabular-nums'],
  },
  statSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  listHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  listHeading: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: COLORS.textSecondary,
  },
  listSubHeading: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    marginBottom: SPACING.sm,
  },
  dropIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  historyCenter: {
    flex: 1,
    paddingRight: SPACING.sm,
  },
  historyTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  historyLevel: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    fontVariant: ['tabular-nums'],
  },
  historyTime: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 3,
    fontVariant: ['tabular-nums'],
  },
  batteryCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  batteryText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    fontVariant: ['tabular-nums'],
  },
});
