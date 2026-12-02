import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppHeader } from '@/components/AppHeader';
import { DemoBanner } from '@/components/DemoBanner';
import { EmptyState } from '@/components/EmptyState';
import { MetricRow } from '@/components/MetricRow';
import { getWaterStatusTone, StatusBadge } from '@/components/StatusBadge';
import { WaterLevelChart } from '@/components/WaterLevelChart';
import { WaterLevelGauge } from '@/components/WaterLevelGauge';
import { APP_CONFIG } from '@/config/appConfig';
import { COLORS, RADIUS, SPACING } from '@/constants/theme';
import { useMonitoring } from '@/context/MonitoringContext';
import { WaterStatus } from '@/types/telemetry';
import {
  formatCm,
  formatRelativeTime,
  formatTimeWithSeconds,
} from '@/utils/formatters';
import { computeWaterStats, filterLast24Hours } from '@/utils/waterLevel';

function getFarmerAdvice(status: WaterStatus | null): {
  icon: keyof typeof Ionicons.glyphMap;
  text: string;
  bg: string;
  border: string;
  color: string;
} {
  if (status === 'Air Rendah') {
    return {
      icon: 'alert-circle-outline',
      text: 'Air sawah kurang. Segera alirkan air masuk ke petak sawah.',
      bg: COLORS.warningSoft,
      border: '#F3D2A2',
      color: COLORS.warning,
    };
  }
  if (status === 'Air Tinggi') {
    return {
      icon: 'warning-outline',
      text: 'Air sawah terlalu penuh. Buka saluran pembuangan air.',
      bg: COLORS.dangerSoft,
      border: '#F5BDBD',
      color: COLORS.danger,
    };
  }
  return {
    icon: 'checkmark-circle-outline',
    text: 'Air sawah cukup dan aman. Tidak perlu tambah atau buang air.',
    bg: COLORS.primarySoft,
    border: '#C6E2D1',
    color: COLORS.primary,
  };
}

export default function BerandaScreen() {
  const router = useRouter();
  const {
    isLoading,
    device,
    settings,
    readings,
    latestReading,
    currentWaterStatus,
    connectionError,
    refreshTelemetry,
  } = useMonitoring();

  const [refreshing, setRefreshing] = React.useState(false);

  const last24hReadings = useMemo(() => filterLast24Hours(readings), [readings]);
  const stats24h = useMemo(
    () => computeWaterStats(last24hReadings),
    [last24hReadings]
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshTelemetry();
    setRefreshing(false);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <AppHeader title="Beranda" />
        <View style={styles.centered}>
          <ActivityIndicator size="small" color={COLORS.primary} />
          <Text style={styles.loadingText}>Memuat data sawah...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isWaitingForRealHardware =
    !settings.demoMode &&
    (Boolean(connectionError) ||
      !latestReading ||
      latestReading.dataSource !== 'iot_gateway');

  const isDeviceOnline =
    latestReading?.connectionStatus === 'connected' &&
    !isWaitingForRealHardware;

  const advice = getFarmerAdvice(currentWaterStatus);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <AppHeader title="Beranda" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[COLORS.primary]}
          />
        }
      >
        <DemoBanner visible={settings.demoMode} />

        {/* Field Location & Connection Strip */}
        <View style={styles.fieldStrip}>
          <View style={styles.fieldTitleRow}>
            <Text style={styles.fieldName}>{device.locationName}</Text>
            <View
              style={[
                styles.connectionPill,
                isDeviceOnline
                  ? styles.connectionPillOnline
                  : styles.connectionPillOffline,
              ]}
            >
              <View
                style={[
                  styles.connectionDot,
                  {
                    backgroundColor: isDeviceOnline
                      ? COLORS.primary
                      : COLORS.danger,
                  },
                ]}
              />
              <Text
                style={[
                  styles.connectionPillText,
                  {
                    color: isDeviceOnline ? COLORS.primary : COLORS.danger,
                  },
                ]}
              >
                {isDeviceOnline ? 'Alat Terhubung' : 'Alat Terputus'}
              </Text>
            </View>
          </View>
          <View style={styles.updateRow}>
            <Ionicons
              name="time-outline"
              size={14}
              color={COLORS.textSecondary}
              style={styles.updateIcon}
            />
            <Text style={styles.updateText}>
              Terakhir diperbarui{' '}
              {latestReading
                ? `${formatTimeWithSeconds(latestReading.timestamp)} (${formatRelativeTime(latestReading.timestamp)})`
                : '-'}
            </Text>
          </View>
        </View>

        {isWaitingForRealHardware ? (
          <EmptyState
            iconName="cloud-offline-outline"
            title="Alat Belum Terhubung"
            description={
              connectionError ??
              'Mode Demo sedang mati dan belum ada data dari alat di sawah. Aktifkan Mode Demo atau hubungkan alat.'
            }
            actionLabel="Buka Pengaturan Perangkat"
            onAction={() => router.push('/(tabs)/device')}
          />
        ) : (
          <>
            {/* Primary Water Level Card */}
            <View style={styles.heroCard}>
              <View style={styles.heroTopRow}>
                <Text style={styles.overline}>KETINGGIAN AIR SAAT INI</Text>
                <StatusBadge
                  label={currentWaterStatus ?? 'Normal'}
                  tone={getWaterStatusTone(currentWaterStatus)}
                />
              </View>

              <Text style={styles.waterLevelValue}>
                {formatCm(latestReading?.waterLevelCm)}
              </Text>

              {/* Farmer-friendly guidance box */}
              <View
                style={[
                  styles.adviceBox,
                  {
                    backgroundColor: advice.bg,
                    borderColor: advice.border,
                  },
                ]}
              >
                <Ionicons
                  name={advice.icon}
                  size={18}
                  color={advice.color}
                  style={styles.adviceIcon}
                />
                <Text style={[styles.adviceText, { color: advice.color }]}>
                  {advice.text}
                </Text>
              </View>

              {latestReading && (
                <WaterLevelGauge
                  waterLevelCm={latestReading.waterLevelCm}
                  minThresholdCm={settings.minWaterLevelCm}
                  maxThresholdCm={settings.maxWaterLevelCm}
                  sensorHeightCm={settings.sensorHeightCm}
                  status={currentWaterStatus}
                />
              )}

              {latestReading && (
                <Text style={styles.sensorFormulaText}>
                  Jarak sensor {formatCm(latestReading.measuredDistanceCm)} •
                  Tinggi pasang {latestReading.sensorHeightCm} cm
                </Text>
              )}
            </View>

            {/* 24-Hour Water Level Chart */}
            <View style={styles.card}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Riwayat 24 Jam</Text>
                <Text style={styles.sectionMeta}>
                  Rata-rata: {formatCm(stats24h.averageCm)}
                </Text>
              </View>
              <WaterLevelChart
                readings={last24hReadings}
                minThresholdCm={settings.minWaterLevelCm}
                maxThresholdCm={settings.maxWaterLevelCm}
                sensorHeightCm={settings.sensorHeightCm}
                height={180}
                xAxisMode="time"
              />
            </View>

            {/* Device Status Summary */}
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Informasi Perangkat</Text>
              <View style={styles.metricsList}>
                <MetricRow
                  iconName="battery-half-outline"
                  label="Baterai Alat"
                  value={
                    latestReading
                      ? `${latestReading.batteryPercent}% (${
                          latestReading.batteryPercent <=
                          APP_CONFIG.lowBatteryThresholdPercent
                            ? 'Lemah'
                            : 'Cukup'
                        })`
                      : '-'
                  }
                  valueColor={
                    latestReading &&
                    latestReading.batteryPercent <=
                      APP_CONFIG.lowBatteryThresholdPercent
                      ? COLORS.warning
                      : COLORS.text
                  }
                />
                <MetricRow
                  iconName="radio-outline"
                  label="Koneksi Sinyal"
                  value={
                    latestReading?.connectionStatus === 'connected'
                      ? 'Terhubung (LoRa)'
                      : 'Terputus'
                  }
                  valueColor={
                    latestReading?.connectionStatus === 'connected'
                      ? COLORS.primary
                      : COLORS.danger
                  }
                />
                <MetricRow
                  iconName="sunny-outline"
                  label="Panel Surya"
                  value={
                    latestReading?.solarCharging ? 'Sedang Mengisi' : 'Siaga'
                  }
                  valueColor={
                    latestReading?.solarCharging
                      ? COLORS.primary
                      : COLORS.textSecondary
                  }
                />
                <MetricRow
                  iconName="hardware-chip-outline"
                  label="Sensor Air"
                  value={`Aktif (${device.sensor})`}
                  showDivider={false}
                />
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  fieldStrip: {
    marginBottom: SPACING.md,
  },
  fieldTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  fieldName: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  connectionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 1,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  connectionPillOnline: {
    backgroundColor: COLORS.primarySoft,
    borderColor: '#C6E2D1',
  },
  connectionPillOffline: {
    backgroundColor: COLORS.dangerSoft,
    borderColor: '#F5BDBD',
  },
  connectionDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 6,
  },
  connectionPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  updateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
  },
  updateIcon: {
    marginRight: 5,
  },
  updateText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  overline: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
    color: COLORS.textSecondary,
  },
  waterLevelValue: {
    fontSize: 42,
    fontWeight: '700',
    color: COLORS.text,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.5,
    marginTop: SPACING.sm,
  },
  adviceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    marginTop: SPACING.md,
  },
  adviceIcon: {
    marginRight: SPACING.sm,
  },
  adviceText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 19,
  },
  sensorFormulaText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    fontVariant: ['tabular-nums'],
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
    fontWeight: '500',
    color: COLORS.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  metricsList: {
    marginTop: SPACING.xs,
  },
});
