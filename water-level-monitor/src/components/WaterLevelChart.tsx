import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Line,
  Polygon,
  Polyline,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { COLORS, SPACING } from '@/constants/theme';
import { TelemetryReading } from '@/types/telemetry';
import { formatShortDate, formatShortTime } from '@/utils/formatters';

interface WaterLevelChartProps {
  readings: TelemetryReading[];
  minThresholdCm: number;
  maxThresholdCm: number;
  sensorHeightCm?: number;
  height?: number;
  xAxisMode?: 'time' | 'date';
  showDots?: boolean;
}

function downsampleReadings(
  data: TelemetryReading[],
  maxPoints: number
): TelemetryReading[] {
  if (data.length <= maxPoints) return data;
  const step = (data.length - 1) / (maxPoints - 1);
  const result: TelemetryReading[] = [];
  for (let i = 0; i < maxPoints - 1; i += 1) {
    result.push(data[Math.round(i * step)]);
  }
  result.push(data[data.length - 1]);
  return result;
}

export function WaterLevelChart({
  readings,
  minThresholdCm,
  maxThresholdCm,
  sensorHeightCm = 30,
  height = 180,
  xAxisMode = 'time',
  showDots = false,
}: WaterLevelChartProps) {
  const [containerWidth, setContainerWidth] = useState<number>(360);

  const handleLayout = (event: LayoutChangeEvent) => {
    const nextWidth = Math.floor(event.nativeEvent.layout.width);
    if (nextWidth > 0 && Math.abs(nextWidth - containerWidth) > 1) {
      setContainerWidth(nextWidth);
    }
  };

  const maxPts = showDots ? 12 : 40;
  const sampled = useMemo(
    () => downsampleReadings(readings, maxPts),
    [readings, maxPts]
  );

  if (sampled.length < 2) {
    return (
      <View style={[styles.emptyBox, { height }]} onLayout={handleLayout}>
        <Text style={styles.emptyText}>
          Data grafik belum mencukupi untuk periode ini.
        </Text>
      </View>
    );
  }

  const paddingLeft = 34;
  const paddingRight = 16;
  const paddingTop = 14;
  const paddingBottom = 26;
  const svgWidth = Math.max(240, containerWidth);
  const plotWidth = Math.max(100, svgWidth - paddingLeft - paddingRight);
  const plotHeight = Math.max(60, height - paddingTop - paddingBottom);

  const maxDataVal = Math.max(
    maxThresholdCm + 3,
    ...sampled.map((r) => r.waterLevelCm)
  );
  const yMax = Math.min(sensorHeightCm, Math.ceil(maxDataVal / 5) * 5);
  const yMin = 0;

  const toX = (index: number) =>
    paddingLeft + (index / (sampled.length - 1)) * plotWidth;

  const toY = (val: number) => {
    const ratio = (val - yMin) / Math.max(1, yMax - yMin);
    return (
      paddingTop + plotHeight - Math.max(0, Math.min(1, ratio)) * plotHeight
    );
  };

  const baselineY = toY(0);
  const pointsList = sampled.map(
    (item, idx) =>
      `${toX(idx).toFixed(1)},${toY(item.waterLevelCm).toFixed(1)}`
  );
  const pointsAttr = pointsList.join(' ');
  const areaPointsAttr = `${paddingLeft.toFixed(1)},${baselineY.toFixed(1)} ${pointsAttr} ${(
    paddingLeft + plotWidth
  ).toFixed(1)},${baselineY.toFixed(1)}`;

  const lastPoint = sampled[sampled.length - 1];
  const lastX = toX(sampled.length - 1);
  const lastY = toY(lastPoint.waterLevelCm);

  const yMid = Math.round((yMax / 2) * 10) / 10;
  const yTicks = [yMin, yMid, yMax];

  const formatXLabel = (iso: string) =>
    xAxisMode === 'date' ? formatShortDate(iso) : formatShortTime(iso);

  const midIdx = Math.floor((sampled.length - 1) / 2);

  const safeTopY = toY(Math.min(maxThresholdCm, yMax));
  const safeBottomY = toY(Math.max(minThresholdCm, yMin));

  return (
    <View style={styles.wrapper} onLayout={handleLayout}>
      <Svg
        width="100%"
        height={height}
        viewBox={`0 0 ${svgWidth} ${height}`}
      >
        {/* Safe zone subtle highlight band */}
        {safeBottomY > safeTopY && (
          <Rect
            x={paddingLeft}
            y={safeTopY}
            width={plotWidth}
            height={safeBottomY - safeTopY}
            fill={COLORS.primarySoft}
            opacity={0.45}
          />
        )}

        {/* Horizontal grid lines & Y-axis labels */}
        {yTicks.map((tick) => {
          const y = toY(tick);
          return (
            <React.Fragment key={`y-${tick}`}>
              <Line
                x1={paddingLeft}
                y1={y}
                x2={paddingLeft + plotWidth}
                y2={y}
                stroke={COLORS.border}
                strokeWidth={1}
              />
              <SvgText
                x={paddingLeft - 6}
                y={y + 3.5}
                fontSize={10}
                fill={COLORS.textSecondary}
                textAnchor="end"
              >
                {tick}
              </SvgText>
            </React.Fragment>
          );
        })}

        {/* Min threshold dashed line */}
        {minThresholdCm <= yMax && (
          <Line
            x1={paddingLeft}
            y1={toY(minThresholdCm)}
            x2={paddingLeft + plotWidth}
            y2={toY(minThresholdCm)}
            stroke={COLORS.warning}
            strokeWidth={1}
            strokeDasharray="4,4"
            opacity={0.7}
          />
        )}

        {/* Max threshold dashed line */}
        {maxThresholdCm <= yMax && (
          <Line
            x1={paddingLeft}
            y1={toY(maxThresholdCm)}
            x2={paddingLeft + plotWidth}
            y2={toY(maxThresholdCm)}
            stroke={COLORS.danger}
            strokeWidth={1}
            strokeDasharray="4,4"
            opacity={0.7}
          />
        )}

        {/* Soft area fill under data line */}
        <Polygon
          points={areaPointsAttr}
          fill={COLORS.primary}
          opacity={0.1}
        />

        {/* Data polyline */}
        <Polyline
          points={pointsAttr}
          fill="none"
          stroke={COLORS.primary}
          strokeWidth={2.2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Optional data point markers */}
        {showDots &&
          sampled.map((item, idx) => (
            <Circle
              key={item.id}
              cx={toX(idx)}
              cy={toY(item.waterLevelCm)}
              r={3.2}
              fill={COLORS.surface}
              stroke={COLORS.primary}
              strokeWidth={1.8}
            />
          ))}

        {/* Latest point indicator */}
        <Circle
          cx={lastX}
          cy={lastY}
          r={4}
          fill={COLORS.primary}
          stroke={COLORS.surface}
          strokeWidth={1.8}
        />

        {/* X-axis labels */}
        <SvgText
          x={paddingLeft}
          y={height - 6}
          fontSize={10}
          fill={COLORS.textSecondary}
          textAnchor="start"
        >
          {formatXLabel(sampled[0].timestamp)}
        </SvgText>
        <SvgText
          x={toX(midIdx)}
          y={height - 6}
          fontSize={10}
          fill={COLORS.textSecondary}
          textAnchor="middle"
        >
          {formatXLabel(sampled[midIdx].timestamp)}
        </SvgText>
        <SvgText
          x={paddingLeft + plotWidth}
          y={height - 6}
          fontSize={10}
          fill={COLORS.textSecondary}
          textAnchor="end"
        >
          {formatXLabel(lastPoint.timestamp)}
        </SvgText>
      </Svg>

      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View
            style={[styles.legendLine, { backgroundColor: COLORS.primary }]}
          />
          <Text style={styles.legendText}>Tinggi Air</Text>
        </View>
        <View style={styles.legendItem}>
          <View
            style={[styles.legendSwatch, { backgroundColor: COLORS.primarySoft }]}
          />
          <Text style={styles.legendText}>
            Batas Aman ({minThresholdCm}–{maxThresholdCm} cm)
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceSubtle,
    paddingHorizontal: SPACING.lg,
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: SPACING.lg,
    marginTop: SPACING.xs,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendLine: {
    width: 14,
    height: 2.5,
    borderRadius: 2,
    marginRight: 6,
  },
  legendSwatch: {
    width: 12,
    height: 10,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: '#B8DAC6',
    marginRight: 6,
  },
  legendText: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
});
