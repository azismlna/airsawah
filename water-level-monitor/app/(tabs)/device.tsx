import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppHeader } from '@/components/AppHeader';
import { DemoBanner } from '@/components/DemoBanner';
import { MetricRow } from '@/components/MetricRow';
import { COLORS, RADIUS, SPACING } from '@/constants/theme';
import { useMonitoring } from '@/context/MonitoringContext';
import { DemoScenario } from '@/services/demoSimulator';
import { confirmAction } from '@/utils/confirm';
import { formatDateTime } from '@/utils/formatters';
import { validateThresholds } from '@/utils/waterLevel';

const DEMO_SCENARIOS: { key: DemoScenario; label: string }[] = [
  { key: 'water_low', label: 'Air Rendah' },
  { key: 'water_normal', label: 'Normal' },
  { key: 'water_high', label: 'Air Tinggi' },
  { key: 'battery_low', label: 'Baterai Lemah' },
  { key: 'connection_lost', label: 'Koneksi Putus' },
];

export default function PerangkatScreen() {
  const router = useRouter();
  const {
    device,
    settings,
    latestReading,
    updateSettings,
    toggleDemoMode,
    triggerDemoScenario,
    resetDemoData,
  } = useMonitoring();

  const [minInput, setMinInput] = useState(String(settings.minWaterLevelCm));
  const [maxInput, setMaxInput] = useState(String(settings.maxWaterLevelCm));
  const [apiBaseUrl, setApiBaseUrl] = useState(settings.apiBaseUrl);
  const [waterAlerts, setWaterAlerts] = useState(
    settings.notifications.waterLevelAlerts
  );
  const [batteryAlerts, setBatteryAlerts] = useState(
    settings.notifications.lowBatteryAlerts
  );
  const [connectionAlerts, setConnectionAlerts] = useState(
    settings.notifications.connectionAlerts
  );

  const [formError, setFormError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [demoFeedback, setDemoFeedback] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setMinInput(String(settings.minWaterLevelCm));
    setMaxInput(String(settings.maxWaterLevelCm));
    setApiBaseUrl(settings.apiBaseUrl);
    setWaterAlerts(settings.notifications.waterLevelAlerts);
    setBatteryAlerts(settings.notifications.lowBatteryAlerts);
    setConnectionAlerts(settings.notifications.connectionAlerts);
  }, [settings]);

  const adjustValue = (
    currentStr: string,
    delta: number,
    setter: (val: string) => void
  ) => {
    const parsed = Number(currentStr.replace(',', '.'));
    const base = Number.isNaN(parsed) ? 0 : parsed;
    const next = Math.max(
      0,
      Math.min(settings.sensorHeightCm, Math.round((base + delta) * 10) / 10)
    );
    setter(String(next));
    setFormError(null);
    setSaveMessage(null);
  };

  const handleSave = async () => {
    setFormError(null);
    setSaveMessage(null);

    const validation = validateThresholds(
      minInput,
      maxInput,
      settings.sensorHeightCm
    );
    if (
      !validation.valid ||
      validation.min === undefined ||
      validation.max === undefined
    ) {
      setFormError(validation.error ?? 'Input batas ketinggian air tidak valid.');
      return;
    }

    setIsSaving(true);
    try {
      await updateSettings({
        ...settings,
        minWaterLevelCm: validation.min,
        maxWaterLevelCm: validation.max,
        apiBaseUrl: apiBaseUrl.trim(),
        notifications: {
          waterLevelAlerts: waterAlerts,
          lowBatteryAlerts: batteryAlerts,
          connectionAlerts: connectionAlerts,
        },
      });
      setSaveMessage('Pengaturan berhasil disimpan.');
    } finally {
      setIsSaving(false);
    }
  };

  const isConnected = settings.demoMode
    ? latestReading?.connectionStatus === 'connected'
    : latestReading?.dataSource === 'iot_gateway' &&
      latestReading.connectionStatus === 'connected';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <AppHeader title="Perangkat" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <DemoBanner visible={settings.demoMode} />

          {/* Header Strip */}
          <View style={styles.pageHeaderRow}>
            <View style={styles.flex}>
              <Text style={styles.pageTitle}>Pengaturan Sawah</Text>
              <Text style={styles.pageSubtitle}>
                Atur batas air aman dan cek kondisi alat
              </Text>
            </View>
            <View
              style={[
                styles.syncPill,
                isConnected ? styles.syncPillOk : styles.syncPillOff,
              ]}
            >
              <View
                style={[
                  styles.syncDot,
                  {
                    backgroundColor: isConnected
                      ? COLORS.primary
                      : COLORS.danger,
                  },
                ]}
              />
              <Text
                style={[
                  styles.syncText,
                  { color: isConnected ? COLORS.primary : COLORS.danger },
                ]}
              >
                {isConnected ? 'Tersinkron' : 'Terputus'}
              </Text>
            </View>
          </View>

          {/* SECTION 1: Farmer-Friendly Water Threshold Controls */}
          <Text style={styles.sectionOverline}>ATUR BATAS AIR AMAN</Text>
          <View style={styles.card}>
            {/* Min Threshold Stepper */}
            <View style={styles.stepperRow}>
              <View style={styles.stepperInfo}>
                <Text style={styles.settingTitle}>Batas Air Kurang (Min)</Text>
                <Text style={styles.settingDesc}>
                  Peringatan jika air di bawah batas ini
                </Text>
              </View>
              <View style={styles.stepperControl}>
                <Pressable
                  onPress={() => adjustValue(minInput, -1, setMinInput)}
                  accessibilityLabel="Kurangi batas minimum"
                  style={({ pressed }) => [
                    styles.stepBtn,
                    pressed && styles.stepBtnPressed,
                  ]}
                >
                  <Ionicons name="remove" size={20} color={COLORS.text} />
                </Pressable>
                <TextInput
                  value={minInput}
                  onChangeText={(text) => {
                    setMinInput(text);
                    setFormError(null);
                    setSaveMessage(null);
                  }}
                  keyboardType="decimal-pad"
                  style={styles.stepInput}
                />
                <Text style={styles.unitText}>cm</Text>
                <Pressable
                  onPress={() => adjustValue(minInput, 1, setMinInput)}
                  accessibilityLabel="Tambah batas minimum"
                  style={({ pressed }) => [
                    styles.stepBtn,
                    pressed && styles.stepBtnPressed,
                  ]}
                >
                  <Ionicons name="add" size={20} color={COLORS.text} />
                </Pressable>
              </View>
            </View>

            <View style={styles.rowDivider} />

            {/* Max Threshold Stepper */}
            <View style={styles.stepperRow}>
              <View style={styles.stepperInfo}>
                <Text style={styles.settingTitle}>Batas Air Penuh (Maks)</Text>
                <Text style={styles.settingDesc}>
                  Peringatan jika air melebihi batas ini
                </Text>
              </View>
              <View style={styles.stepperControl}>
                <Pressable
                  onPress={() => adjustValue(maxInput, -1, setMaxInput)}
                  accessibilityLabel="Kurangi batas maksimum"
                  style={({ pressed }) => [
                    styles.stepBtn,
                    pressed && styles.stepBtnPressed,
                  ]}
                >
                  <Ionicons name="remove" size={20} color={COLORS.text} />
                </Pressable>
                <TextInput
                  value={maxInput}
                  onChangeText={(text) => {
                    setMaxInput(text);
                    setFormError(null);
                    setSaveMessage(null);
                  }}
                  keyboardType="decimal-pad"
                  style={styles.stepInput}
                />
                <Text style={styles.unitText}>cm</Text>
                <Pressable
                  onPress={() => adjustValue(maxInput, 1, setMaxInput)}
                  accessibilityLabel="Tambah batas maksimum"
                  style={({ pressed }) => [
                    styles.stepBtn,
                    pressed && styles.stepBtnPressed,
                  ]}
                >
                  <Ionicons name="add" size={20} color={COLORS.text} />
                </Pressable>
              </View>
            </View>

            <Text style={styles.helperNote}>
              Tekan tombol − atau + untuk mengubah angka. Nilai awal (5 cm dan 15 cm) adalah contoh demo, bukan standar baku irigasi. Tinggi sensor terpasang: {settings.sensorHeightCm} cm.
            </Text>

            {formError && <Text style={styles.errorText}>{formError}</Text>}
            {saveMessage && (
              <Text style={styles.successText}>{saveMessage}</Text>
            )}

            <Pressable
              onPress={() => void handleSave()}
              disabled={isSaving}
              style={({ pressed }) => [
                styles.saveButton,
                pressed && styles.saveButtonPressed,
                isSaving && styles.saveButtonDisabled,
              ]}
            >
              <Text style={styles.saveButtonText}>
                {isSaving ? 'Menyimpan...' : 'Simpan Pengaturan'}
              </Text>
            </Pressable>
          </View>

          {/* SECTION 2: Notification Preferences */}
          <Text style={styles.sectionOverline}>NOTIFIKASI & PERINGATAN</Text>
          <View style={styles.card}>
            <View style={styles.prefRow}>
              <View style={styles.prefTextCol}>
                <Text style={styles.settingTitle}>
                  Peringatan Ketinggian Air
                </Text>
                <Text style={styles.settingDesc}>
                  Beri tahu saat air kurang atau terlalu penuh
                </Text>
              </View>
              <Switch
                value={waterAlerts}
                onValueChange={(val) => {
                  setWaterAlerts(val);
                  setSaveMessage(null);
                }}
                trackColor={{ false: COLORS.border, true: COLORS.primarySoft }}
                thumbColor={waterAlerts ? COLORS.primary : COLORS.textSecondary}
              />
            </View>

            <View style={styles.prefRow}>
              <View style={styles.prefTextCol}>
                <Text style={styles.settingTitle}>
                  Peringatan Baterai Lemah
                </Text>
                <Text style={styles.settingDesc}>
                  Beri tahu jika baterai alat hampir habis
                </Text>
              </View>
              <Switch
                value={batteryAlerts}
                onValueChange={(val) => {
                  setBatteryAlerts(val);
                  setSaveMessage(null);
                }}
                trackColor={{ false: COLORS.border, true: COLORS.primarySoft }}
                thumbColor={
                  batteryAlerts ? COLORS.primary : COLORS.textSecondary
                }
              />
            </View>

            <View style={[styles.prefRow, styles.prefRowLast]}>
              <View style={styles.prefTextCol}>
                <Text style={styles.settingTitle}>
                  Peringatan Sinyal Terputus
                </Text>
                <Text style={styles.settingDesc}>
                  Beri tahu jika alat di sawah tidak mengirim data
                </Text>
              </View>
              <Switch
                value={connectionAlerts}
                onValueChange={(val) => {
                  setConnectionAlerts(val);
                  setSaveMessage(null);
                }}
                trackColor={{ false: COLORS.border, true: COLORS.primarySoft }}
                thumbColor={
                  connectionAlerts ? COLORS.primary : COLORS.textSecondary
                }
              />
            </View>
          </View>

          {/* SECTION 3: Demo Mode & Presentation Controls */}
          <Text style={styles.sectionOverline}>MODE SIMULASI (DEMO)</Text>
          <View style={styles.card}>
            <View style={styles.switchRow}>
              <View style={styles.prefTextCol}>
                <Text style={styles.settingTitle}>Aktifkan Mode Demo</Text>
                <Text style={styles.settingDesc}>
                  Simulasikan data sensor setiap 5 detik tanpa alat fisik.
                </Text>
              </View>
              <Switch
                value={settings.demoMode}
                onValueChange={(val) => {
                  setDemoFeedback(null);
                  void toggleDemoMode(val);
                }}
                trackColor={{
                  false: COLORS.border,
                  true: COLORS.primarySoft,
                }}
                thumbColor={
                  settings.demoMode ? COLORS.primary : COLORS.textSecondary
                }
              />
            </View>

            {settings.demoMode && (
              <View style={styles.demoControlsBox}>
                <Pressable
                  onPress={() => router.push('/simulator')}
                  style={({ pressed }) => [
                    styles.openSimButton,
                    pressed && styles.demoChipPressed,
                  ]}
                >
                  <Ionicons
                    name="water-outline"
                    size={18}
                    color={COLORS.primary}
                  />
                  <Text style={styles.openSimButtonText}>
                    Buka Halaman Simulasi Produk
                  </Text>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={COLORS.primary}
                  />
                </Pressable>

                <Text style={styles.demoControlsTitle}>
                  Kontrol Simulasi Presentasi
                </Text>
                <Text style={styles.demoControlsDesc}>
                  Tekan salah satu kondisi di bawah untuk melihat perubahan di Beranda dan Notifikasi secara langsung.
                </Text>
                <View style={styles.demoChipsRow}>
                  {DEMO_SCENARIOS.map((item) => (
                    <Pressable
                      key={item.key}
                      onPress={async () => {
                        await triggerDemoScenario(item.key);
                        setDemoFeedback(
                          `Skenario "${item.label}" diterapkan. Cek tab Beranda & Notifikasi.`
                        );
                      }}
                      style={({ pressed }) => [
                        styles.demoChip,
                        pressed && styles.demoChipPressed,
                      ]}
                    >
                      <Text style={styles.demoChipText}>{item.label}</Text>
                    </Pressable>
                  ))}
                  <Pressable
                    onPress={() => {
                      confirmAction(
                        'Reset Data Demo',
                        'Riwayat pengukuran dan notifikasi akan dikembalikan ke kondisi awal (10,2 cm). Lanjutkan?',
                        'Reset',
                        async () => {
                          await resetDemoData();
                          setDemoFeedback(
                            'Data demo dikembalikan ke kondisi awal.'
                          );
                        }
                      );
                    }}
                    style={({ pressed }) => [
                      styles.demoResetChip,
                      pressed && styles.demoChipPressed,
                    ]}
                  >
                    <Text style={styles.demoResetChipText}>
                      Reset Data Demo
                    </Text>
                  </Pressable>
                </View>
                {demoFeedback && (
                  <Text style={styles.demoFeedbackText}>{demoFeedback}</Text>
                )}
              </View>
            )}
          </View>

          {/* SECTION 4: Device Specs & Status */}
          <Text style={styles.sectionOverline}>INFORMASI ALAT DI SAWAH</Text>
          <View style={styles.card}>
            <MetricRow label="Nama Perangkat" value={device.deviceName} />
            <MetricRow label="Lokasi" value={device.locationName} />
            <MetricRow label="Mikrokontroler" value={device.microcontroller} />
            <MetricRow label="Sensor" value={device.sensor} />
            <MetricRow label="Komunikasi" value={device.communication} />
            <MetricRow label="Sumber Daya" value={device.powerSource} />
            <MetricRow
              label="Status Perangkat"
              value={isConnected ? 'Terhubung' : 'Terputus'}
              valueColor={isConnected ? COLORS.primary : COLORS.danger}
            />
            <MetricRow
              label="Persentase Baterai"
              value={latestReading ? `${latestReading.batteryPercent}%` : '-'}
            />
            <MetricRow
              label="Data Terakhir Diterima"
              value={
                latestReading ? formatDateTime(latestReading.timestamp) : '-'
              }
              showDivider={false}
            />
          </View>

          {/* SECTION 5: Future Cloud API Integration */}
          <Text style={styles.sectionOverline}>
            INTEGRASI SERVER CLOUD (OPSIONAL)
          </Text>
          <View style={styles.card}>
            <Text style={styles.helperNoteNoTop}>
              Isi alamat server hanya jika sudah menghubungkan perangkat gateway LoRa fisik dan mematikan Mode Demo.
            </Text>
            <TextInput
              value={apiBaseUrl}
              onChangeText={(text) => {
                setApiBaseUrl(text);
                setSaveMessage(null);
              }}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              placeholder="https://api.contoh-server.id"
              placeholderTextColor={COLORS.textSecondary}
              style={styles.urlInput}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  content: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  pageHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  pageTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  pageSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  syncPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 1,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  syncPillOk: {
    backgroundColor: COLORS.primarySoft,
    borderColor: '#C6E2D1',
  },
  syncPillOff: {
    backgroundColor: COLORS.dangerSoft,
    borderColor: '#F5BDBD',
  },
  syncDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 6,
  },
  syncText: {
    fontSize: 12,
    fontWeight: '600',
  },
  sectionOverline: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
    marginTop: SPACING.xs,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  stepperRow: {
    gap: SPACING.sm,
  },
  stepperInfo: {
    marginBottom: SPACING.xs,
  },
  settingTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  settingDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 17,
  },
  stepperControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  stepBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnPressed: {
    opacity: 0.7,
  },
  stepInput: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    fontVariant: ['tabular-nums'],
  },
  unitText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
    width: 24,
  },
  rowDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: SPACING.md,
  },
  helperNote: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 18,
    marginTop: SPACING.md,
  },
  helperNoteNoTop: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 18,
    marginBottom: SPACING.sm,
  },
  urlInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 4,
    fontSize: 14,
    color: COLORS.text,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: SPACING.md,
  },
  prefRowLast: {
    borderBottomWidth: 0,
    paddingBottom: 0,
  },
  prefTextCol: {
    flex: 1,
  },
  errorText: {
    fontSize: 13,
    color: COLORS.danger,
    marginTop: SPACING.md,
    fontWeight: '500',
  },
  successText: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '600',
    marginTop: SPACING.md,
  },
  saveButton: {
    marginTop: SPACING.lg,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md + 2,
    alignItems: 'center',
  },
  saveButtonPressed: {
    opacity: 0.88,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  demoControlsBox: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  openSimButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: '#C6E2D1',
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    marginBottom: SPACING.md,
  },
  openSimButtonText: {
    flex: 1,
    marginLeft: SPACING.sm,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
  demoControlsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  demoControlsDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
    marginBottom: SPACING.sm + 2,
    lineHeight: 17,
  },
  demoChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  demoChip: {
    borderWidth: 1,
    borderColor: '#C6E2D1',
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
  },
  demoChipPressed: {
    opacity: 0.75,
  },
  demoChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  demoResetChip: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
  },
  demoResetChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  demoFeedbackText: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: '500',
    marginTop: SPACING.sm + 2,
  },
});
