import React, { useMemo, useRef, useState } from 'react';
import {
  Image,
  LayoutChangeEvent,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  Line,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { DemoBanner } from '@/components/DemoBanner';
import { getWaterStatusTone, StatusBadge } from '@/components/StatusBadge';
import { COLORS, RADIUS, SPACING } from '@/constants/theme';
import { useMonitoring } from '@/context/MonitoringContext';
import { formatCm } from '@/utils/formatters';
import { classifyWaterLevel } from '@/utils/waterLevel';

const PRODUCT_IMAGE = require('../assets/images/product-node.jpg');

export default function SimulatorScreen() {
  const router = useRouter();
  const {
    settings,
    latestReading,
    demoAutoPaused,
    setDemoAutoPaused,
    applyCustomDemoReading,
    toggleDemoMode,
  } = useMonitoring();

  const [barWidth, setBarWidth] = useState(300);
  const trackRef = useRef<View>(null);
  const trackPageXRef = useRef(0);
  const barWidthRef = useRef(300);

  const sensorHeight = settings.sensorHeightCm || 30;
  const currentLevel = latestReading?.waterLevelCm ?? 10.2;
  const measuredDistance =
    Math.round((sensorHeight - currentLevel) * 10) / 10;
  const batteryPercent = latestReading?.batteryPercent ?? 84;
  const solarCharging = latestReading?.solarCharging ?? true;
  const connectionStatus = latestReading?.connectionStatus ?? 'connected';

  const status = classifyWaterLevel(
    currentLevel,
    settings.minWaterLevelCm,
    settings.maxWaterLevelCm
  );

  const waterColor =
    status === 'Air Tinggi'
      ? COLORS.danger
      : status === 'Air Rendah'
        ? COLORS.warning
        : COLORS.primary;

  const waterOverlayColor =
    status === 'Air Tinggi'
      ? 'rgba(185, 28, 28, 0.36)'
      : status === 'Air Rendah'
        ? 'rgba(180, 83, 9, 0.32)'
        : 'rgba(40, 120, 76, 0.34)';

  const ensureDemoAndApply = async (next: {
    waterLevelCm?: number;
    batteryPercent?: number;
    solarCharging?: boolean;
    connectionStatus?: 'connected' | 'disconnected';
  }) => {
    if (!settings.demoMode) {
      await toggleDemoMode(true);
    }
    await applyCustomDemoReading({
      waterLevelCm: next.waterLevelCm ?? currentLevel,
      batteryPercent: next.batteryPercent ?? batteryPercent,
      solarCharging: next.solarCharging ?? solarCharging,
      connectionStatus: next.connectionStatus ?? connectionStatus,
    });
  };

  const adjustWater = (delta: number) => {
    const target = Math.max(
      0,
      Math.min(sensorHeight, Math.round((currentLevel + delta) * 10) / 10)
    );
    void ensureDemoAndApply({ waterLevelCm: target });
  };

  const handleTrackLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) {
      setBarWidth(w);
      barWidthRef.current = w;
    }
    trackRef.current?.measureInWindow((x) => {
      if (typeof x === 'number' && !Number.isNaN(x)) {
        trackPageXRef.current = x;
      }
    });
  };

  const applyFromPageX = (pageX: number) => {
    const width = Math.max(1, barWidthRef.current || barWidth);
    const localX = pageX - trackPageXRef.current;
    const ratio = Math.max(0, Math.min(1, localX / width));
    const nextCm = Math.round(ratio * sensorHeight * 2) / 2;
    void ensureDemoAndApply({ waterLevelCm: nextCm });
  };

  const applyFromPageXRef = useRef(applyFromPageX);
  applyFromPageXRef.current = applyFromPageX;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          const pageX = evt.nativeEvent.pageX;
          trackRef.current?.measureInWindow((x, _y, width) => {
            if (typeof x === 'number' && !Number.isNaN(x)) {
              trackPageXRef.current = x;
            }
            if (typeof width === 'number' && width > 0) {
              barWidthRef.current = width;
            }
            applyFromPageXRef.current(pageX);
          });
        },
        onPanResponderMove: (evt) => {
          applyFromPageXRef.current(evt.nativeEvent.pageX);
        },
      }),
    []
  );

  // Water overlay height on the product photo (lower 44% represents 0..30 cm pipe zone)
  const levelRatio = Math.max(0, Math.min(1, currentLevel / sensorHeight));
  const photoWaterPct = 8 + levelRatio * 36; // 8% (0 cm) to 44% (30 cm)

  // Cross-section SVG geometry
  const svgW = 148;
  const svgH = 240;
  const pipeX = 34;
  const pipeW = 76;
  const pipeTop = 26;
  const pipeBottom = 216;
  const pipeH = pipeBottom - pipeTop;
  const waterSurfaceY = pipeBottom - levelRatio * pipeH;
  const minLineY =
    pipeBottom -
    Math.max(0, Math.min(1, settings.minWaterLevelCm / sensorHeight)) * pipeH;
  const maxLineY =
    pipeBottom -
    Math.max(0, Math.min(1, settings.maxWaterLevelCm / sensorHeight)) * pipeH;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          accessibilityLabel="Kembali"
          style={({ pressed }) => [
            styles.backBtn,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="arrow-back" size={20} color={COLORS.text} />
        </Pressable>
        <View style={styles.topTitleCol}>
          <Text style={styles.topTitle}>Simulasi Produk</Text>
          <Text style={styles.topSubtitle}>
            Pratinjau Alat & Sensor Ultrasonik
          </Text>
        </View>
        <StatusBadge label={status} tone={getWaterStatusTone(status)} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
      >
        <DemoBanner visible={settings.demoMode} />

        {/* Product Visual + Sensor Cutaway Card */}
        <View style={styles.card}>
          <View style={styles.visualHeader}>
            <Text style={styles.cardTitle}>Tampilan Produk di Sawah</Text>
            <Text style={[styles.liveLevelText, { color: waterColor }]}>
              {formatCm(currentLevel)}
            </Text>
          </View>

          <View style={styles.stageRow}>
            {/* Real Product Photo with Live Water Overlay */}
            <View style={styles.photoFrame}>
              <Image
                source={PRODUCT_IMAGE}
                style={styles.productImage}
                resizeMode="cover"
              />

              {/* Top hardware pills */}
              <View style={styles.photoTopPills}>
                <View style={styles.miniPill}>
                  <Ionicons
                    name="sunny-outline"
                    size={11}
                    color={solarCharging ? '#15803D' : COLORS.textSecondary}
                  />
                  <Text style={styles.miniPillText}>
                    {solarCharging ? 'Surya Aktif' : 'Siaga'}
                  </Text>
                </View>
                <View style={styles.miniPill}>
                  <View
                    style={[
                      styles.miniDot,
                      {
                        backgroundColor:
                          connectionStatus === 'connected'
                            ? COLORS.primary
                            : COLORS.danger,
                      },
                    ]}
                  />
                  <Text style={styles.miniPillText}>
                    {connectionStatus === 'connected' ? 'LoRa' : 'Putus'}
                  </Text>
                </View>
              </View>

              {/* Dynamic rising/falling water overlay on lower pipe */}
              <View
                pointerEvents="none"
                style={[
                  styles.waterOverlay,
                  {
                    height: `${photoWaterPct}%`,
                    backgroundColor: waterOverlayColor,
                    borderTopColor: waterColor,
                  },
                ]}
              >
                <View
                  style={[
                    styles.waterSurfaceTag,
                    { backgroundColor: waterColor },
                  ]}
                >
                  <Text style={styles.waterSurfaceTagText}>
                    {formatCm(currentLevel)}
                  </Text>
                </View>
              </View>
            </View>

            {/* Cross-Section Ultrasonic Sensor SVG */}
            <View style={styles.cutawayBox}>
              <Text style={styles.cutawayLabel}>Potongan Pipa</Text>
              <Svg width="100%" height={svgH} viewBox={`0 0 ${svgW} ${svgH}`}>
                {/* Pipe Outer Wall */}
                <Rect
                  x={pipeX}
                  y={pipeTop}
                  width={pipeW}
                  height={pipeH}
                  rx={6}
                  fill="#F3F5F3"
                  stroke="#B8C1BC"
                  strokeWidth={2}
                />

                {/* Ultrasonic Sensor Head at Top */}
                <Rect
                  x={pipeX + 12}
                  y={pipeTop - 6}
                  width={pipeW - 24}
                  height={14}
                  rx={3}
                  fill="#374151"
                />
                <SvgText
                  x={pipeX + pipeW / 2}
                  y={14}
                  fontSize={9}
                  fontWeight="600"
                  fill={COLORS.textSecondary}
                  textAnchor="middle"
                >
                  Sensor (30 cm)
                </SvgText>

                {/* Water Column inside Pipe */}
                {levelRatio > 0 && (
                  <Rect
                    x={pipeX + 2}
                    y={waterSurfaceY}
                    width={pipeW - 4}
                    height={Math.max(0, pipeBottom - waterSurfaceY - 1)}
                    fill={waterColor}
                    opacity={0.28}
                  />
                )}

                {/* Water Surface Line */}
                <Line
                  x1={pipeX + 2}
                  y1={waterSurfaceY}
                  x2={pipeX + pipeW - 2}
                  y2={waterSurfaceY}
                  stroke={waterColor}
                  strokeWidth={2.5}
                />

                {/* Ultrasonic Distance Beam */}
                {waterSurfaceY - (pipeTop + 10) > 12 && (
                  <>
                    <Line
                      x1={pipeX + pipeW / 2}
                      y1={pipeTop + 10}
                      x2={pipeX + pipeW / 2}
                      y2={waterSurfaceY - 4}
                      stroke={COLORS.textSecondary}
                      strokeWidth={1.5}
                      strokeDasharray="3,3"
                    />
                    <SvgText
                      x={pipeX + pipeW / 2}
                      y={(pipeTop + 10 + waterSurfaceY) / 2 + 3}
                      fontSize={9}
                      fontWeight="600"
                      fill={COLORS.text}
                      textAnchor="middle"
                    >
                      {formatCm(measuredDistance)}
                    </SvgText>
                  </>
                )}

                {/* Max Threshold Marker */}
                <Line
                  x1={pipeX - 4}
                  y1={maxLineY}
                  x2={pipeX + pipeW + 4}
                  y2={maxLineY}
                  stroke={COLORS.danger}
                  strokeWidth={1.2}
                  strokeDasharray="3,2"
                />
                <SvgText
                  x={pipeX + pipeW + 6}
                  y={maxLineY + 3}
                  fontSize={8.5}
                  fill={COLORS.danger}
                >
                  {settings.maxWaterLevelCm}
                </SvgText>

                {/* Min Threshold Marker */}
                <Line
                  x1={pipeX - 4}
                  y1={minLineY}
                  x2={pipeX + pipeW + 4}
                  y2={minLineY}
                  stroke={COLORS.warning}
                  strokeWidth={1.2}
                  strokeDasharray="3,2"
                />
                <SvgText
                  x={pipeX + pipeW + 6}
                  y={minLineY + 3}
                  fontSize={8.5}
                  fill={COLORS.warning}
                >
                  {settings.minWaterLevelCm}
                </SvgText>

                {/* Perforated holes on bottom of PVC pipe */}
                {[0, 1, 2].map((row) =>
                  [0, 1, 2, 3].map((col) => (
                    <Circle
                      key={`hole-${row}-${col}`}
                      cx={pipeX + 14 + col * 16}
                      cy={pipeBottom - 10 - row * 12}
                      r={2}
                      fill="#6B7280"
                      opacity={0.45}
                    />
                  ))
                )}

                {/* Ground Label */}
                <SvgText
                  x={pipeX + pipeW / 2}
                  y={232}
                  fontSize={9}
                  fill={COLORS.textSecondary}
                  textAnchor="middle"
                >
                  Dasar Sawah (0 cm)
                </SvgText>
              </Svg>
            </View>
          </View>

          {/* Live Formula Bar */}
          <View style={styles.formulaBox}>
            <Text style={styles.formulaLabel}>Perhitungan Sensor Ultrasonik</Text>
            <Text style={styles.formulaValue}>
              {sensorHeight} cm − {formatCm(measuredDistance)} ={' '}
              <Text style={{ color: waterColor }}>{formatCm(currentLevel)}</Text>
            </Text>
          </View>
        </View>

        {/* Interactive Water Level Controls */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Ubah Ketinggian Air</Text>
          <Text style={styles.cardSubtitle}>
            Ketuk batang di bawah atau tekan tombol untuk menaikkan dan menurunkan air sawah.
          </Text>

          {/* Interactive Water Level Slider (Web native range + Mobile PanResponder) */}
          {Platform.OS === 'web' ? (
            <View style={styles.webSliderWrap}>
              {React.createElement('input', {
                type: 'range',
                min: 0,
                max: sensorHeight,
                step: 0.5,
                value: currentLevel,
                'aria-label': 'Slider Ketinggian Air',
                onChange: (e: { target: { value: string } }) => {
                  const nextVal = Number(e.target.value);
                  if (!Number.isNaN(nextVal)) {
                    void ensureDemoAndApply({ waterLevelCm: nextVal });
                  }
                },
                style: {
                  width: '100%',
                  height: 36,
                  accentColor: waterColor,
                  cursor: 'pointer',
                  margin: 0,
                },
              })}
            </View>
          ) : (
            <View
              ref={trackRef}
              onLayout={handleTrackLayout}
              style={styles.sliderTouchArea}
              {...panResponder.panHandlers}
            >
              <View pointerEvents="none" style={styles.sliderTrack}>
                <View
                  style={[
                    styles.sliderFill,
                    {
                      width: `${levelRatio * 100}%`,
                      backgroundColor: waterColor,
                    },
                  ]}
                />
              </View>
              <View
                pointerEvents="none"
                style={[
                  styles.sliderThumb,
                  {
                    left: `${levelRatio * 100}%`,
                    borderColor: waterColor,
                  },
                ]}
              />
            </View>
          )}

          <View style={styles.sliderScale}>
            <Text style={styles.scaleText}>0 cm (Kering)</Text>
            <Text style={styles.scaleText}>15 cm</Text>
            <Text style={styles.scaleText}>{sensorHeight} cm (Penuh)</Text>
          </View>

          {/* Fine & Coarse Step Buttons */}
          <View style={styles.stepButtonsRow}>
            {[
              { label: '− 2 cm', delta: -2 },
              { label: '− 0,5 cm', delta: -0.5 },
              { label: '+ 0,5 cm', delta: 0.5 },
              { label: '+ 2 cm', delta: 2 },
            ].map((btn) => (
              <Pressable
                key={btn.label}
                onPress={() => adjustWater(btn.delta)}
                style={({ pressed }) => [
                  styles.stepBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.stepBtnText}>{btn.label}</Text>
              </Pressable>
            ))}
          </View>

          {/* Quick Presets */}
          <Text style={styles.presetHeading}>Kondisi Cepat</Text>
          <View style={styles.presetRow}>
            <Pressable
              onPress={() =>
                void ensureDemoAndApply({
                  waterLevelCm: Math.max(1, settings.minWaterLevelCm - 2),
                })
              }
              style={({ pressed }) => [
                styles.presetBtn,
                styles.presetWarn,
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.presetText, { color: COLORS.warning }]}>
                Air Rendah
              </Text>
            </Pressable>

            <Pressable
              onPress={() =>
                void ensureDemoAndApply({
                  waterLevelCm: 10.2,
                  batteryPercent: 84,
                  connectionStatus: 'connected',
                })
              }
              style={({ pressed }) => [
                styles.presetBtn,
                styles.presetNormal,
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.presetText, { color: COLORS.primary }]}>
                Normal (10,2)
              </Text>
            </Pressable>

            <Pressable
              onPress={() =>
                void ensureDemoAndApply({
                  waterLevelCm: Math.min(
                    sensorHeight - 1,
                    settings.maxWaterLevelCm + 3
                  ),
                })
              }
              style={({ pressed }) => [
                styles.presetBtn,
                styles.presetDanger,
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.presetText, { color: COLORS.danger }]}>
                Air Tinggi
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Hardware Condition Toggles */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Simulasi Kondisi Alat</Text>

          <View style={styles.toggleRow}>
            <View style={styles.toggleInfo}>
              <Text style={styles.toggleTitle}>Jeda Pembaruan Otomatis</Text>
              <Text style={styles.toggleDesc}>
                Tahan nilai air saat presentasi agar tidak berubah otomatis setiap 5 detik.
              </Text>
            </View>
            <Switch
              value={demoAutoPaused}
              onValueChange={setDemoAutoPaused}
              trackColor={{ false: COLORS.border, true: COLORS.primarySoft }}
              thumbColor={
                demoAutoPaused ? COLORS.primary : COLORS.textSecondary
              }
            />
          </View>

          <View style={styles.toggleRow}>
            <View style={styles.toggleInfo}>
              <Text style={styles.toggleTitle}>Panel Surya Mengisi</Text>
              <Text style={styles.toggleDesc}>
                Simulasikan kondisi siang (mengisi) atau malam/mendung (siaga).
              </Text>
            </View>
            <Switch
              value={solarCharging}
              onValueChange={(val) =>
                void ensureDemoAndApply({ solarCharging: val })
              }
              trackColor={{ false: COLORS.border, true: COLORS.primarySoft }}
              thumbColor={solarCharging ? COLORS.primary : COLORS.textSecondary}
            />
          </View>

          <View style={styles.toggleRow}>
            <View style={styles.toggleInfo}>
              <Text style={styles.toggleTitle}>
                Baterai Lemah ({batteryPercent}%)
              </Text>
              <Text style={styles.toggleDesc}>
                Aktifkan untuk memicu peringatan baterai lemah (15%).
              </Text>
            </View>
            <Switch
              value={batteryPercent <= 20}
              onValueChange={(low) =>
                void ensureDemoAndApply({
                  batteryPercent: low ? 15 : 84,
                  solarCharging: low ? false : solarCharging,
                })
              }
              trackColor={{ false: COLORS.border, true: COLORS.warningSoft }}
              thumbColor={
                batteryPercent <= 20 ? COLORS.warning : COLORS.textSecondary
              }
            />
          </View>

          <View style={[styles.toggleRow, styles.toggleRowLast]}>
            <View style={styles.toggleInfo}>
              <Text style={styles.toggleTitle}>Koneksi LoRa Terhubung</Text>
              <Text style={styles.toggleDesc}>
                Matikan untuk memicu peringatan koneksi perangkat terputus.
              </Text>
            </View>
            <Switch
              value={connectionStatus === 'connected'}
              onValueChange={(ok) =>
                void ensureDemoAndApply({
                  connectionStatus: ok ? 'connected' : 'disconnected',
                })
              }
              trackColor={{ false: COLORS.dangerSoft, true: COLORS.primarySoft }}
              thumbColor={
                connectionStatus === 'connected'
                  ? COLORS.primary
                  : COLORS.danger
              }
            />
          </View>
        </View>

        {/* Jump to Beranda */}
        <Pressable
          onPress={() => router.push('/(tabs)')}
          style={({ pressed }) => [
            styles.primaryBtn,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons
            name="grid-outline"
            size={18}
            color="#FFFFFF"
            style={{ marginRight: 8 }}
          />
          <Text style={styles.primaryBtnText}>Lihat Hasil di Beranda</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: SPACING.sm,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceSubtle,
  },
  topTitleCol: {
    flex: 1,
  },
  topTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  topSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  visualHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  cardSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 3,
    marginBottom: SPACING.md,
    lineHeight: 17,
  },
  liveLevelText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
    fontVariant: ['tabular-nums'],
  },
  stageRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    alignItems: 'stretch',
  },
  photoFrame: {
    flex: 1.25,
    height: 252,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSubtle,
    position: 'relative',
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  photoTopPills: {
    position: 'absolute',
    top: 8,
    left: 8,
    right: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
  },
  miniPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  miniDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  miniPillText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.text,
  },
  waterOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 2.5,
    alignItems: 'flex-end',
  },
  waterSurfaceTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderBottomLeftRadius: RADIUS.sm,
  },
  waterSurfaceTagText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  cutawayBox: {
    flex: 1,
    height: 252,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    paddingTop: 4,
    alignItems: 'center',
  },
  cutawayLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  formulaBox: {
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  formulaLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  formulaValue: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    fontVariant: ['tabular-nums'],
  },
  webSliderWrap: {
    height: 40,
    justifyContent: 'center',
    width: '100%',
  },
  sliderTouchArea: {
    height: 36,
    justifyContent: 'center',
    position: 'relative',
  },
  sliderTrack: {
    height: 12,
    borderRadius: RADIUS.pill,
    backgroundColor: '#E5EAE6',
    overflow: 'hidden',
  },
  sliderFill: {
    height: '100%',
    borderRadius: RADIUS.pill,
  },
  sliderThumb: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    marginLeft: -12,
    backgroundColor: COLORS.surface,
    borderWidth: 3.5,
  },
  sliderScale: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  scaleText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  stepButtonsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  stepBtn: {
    flex: 1,
    paddingVertical: SPACING.sm + 4,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
  },
  stepBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    fontVariant: ['tabular-nums'],
  },
  presetHeading: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  presetRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  presetBtn: {
    flex: 1,
    paddingVertical: SPACING.sm + 4,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  presetWarn: {
    backgroundColor: COLORS.warningSoft,
    borderColor: '#F3D2A2',
  },
  presetNormal: {
    backgroundColor: COLORS.primarySoft,
    borderColor: '#C6E2D1',
  },
  presetDanger: {
    backgroundColor: COLORS.dangerSoft,
    borderColor: '#F5BDBD',
  },
  presetText: {
    fontSize: 12,
    fontWeight: '700',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: SPACING.md,
  },
  toggleRowLast: {
    borderBottomWidth: 0,
    paddingBottom: 0,
  },
  toggleInfo: {
    flex: 1,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  toggleDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md + 2,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
});
