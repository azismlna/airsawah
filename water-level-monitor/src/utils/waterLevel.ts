import { HistoryRange, TelemetryReading, WaterStatus } from '@/types/telemetry';

export function calculateWaterLevel(
  sensorHeightCm: number,
  measuredDistanceCm: number
): number {
  const raw = sensorHeightCm - measuredDistanceCm;
  const clamped = Math.max(0, Math.min(sensorHeightCm, raw));
  return Math.round(clamped * 10) / 10;
}

export function classifyWaterLevel(
  waterLevelCm: number,
  minThresholdCm: number,
  maxThresholdCm: number
): WaterStatus {
  if (waterLevelCm < minThresholdCm) {
    return 'Air Rendah';
  }
  if (waterLevelCm > maxThresholdCm) {
    return 'Air Tinggi';
  }
  return 'Normal';
}

export interface ThresholdValidationResult {
  valid: boolean;
  error?: string;
  min?: number;
  max?: number;
}

export function validateThresholds(
  minInput: string,
  maxInput: string,
  sensorHeightCm: number
): ThresholdValidationResult {
  const normalizedMin = minInput.replace(',', '.').trim();
  const normalizedMax = maxInput.replace(',', '.').trim();

  if (!normalizedMin || !normalizedMax) {
    return {
      valid: false,
      error: 'Batas minimum dan maksimum tidak boleh kosong.',
    };
  }

  const min = Number(normalizedMin);
  const max = Number(normalizedMax);

  if (Number.isNaN(min) || Number.isNaN(max)) {
    return {
      valid: false,
      error: 'Masukkan angka yang valid untuk batas ketinggian air.',
    };
  }

  if (min < 0) {
    return {
      valid: false,
      error: 'Batas minimum tidak boleh kurang dari 0 cm.',
    };
  }

  if (max > sensorHeightCm) {
    return {
      valid: false,
      error: `Batas maksimum tidak boleh melebihi tinggi sensor (${sensorHeightCm} cm).`,
    };
  }

  if (min >= max) {
    return {
      valid: false,
      error: 'Batas minimum harus lebih kecil daripada batas maksimum.',
    };
  }

  if (max - min < 1) {
    return {
      valid: false,
      error: 'Selisih batas minimum dan maksimum minimal 1 cm.',
    };
  }

  return {
    valid: true,
    min: Math.round(min * 10) / 10,
    max: Math.round(max * 10) / 10,
  };
}

export function filterReadingsByRange(
  readings: TelemetryReading[],
  range: HistoryRange,
  now: Date = new Date()
): TelemetryReading[] {
  let cutoffMs: number;
  if (range === 'today') {
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    cutoffMs = startOfDay.getTime();
  } else if (range === '7d') {
    cutoffMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  } else {
    cutoffMs = now.getTime() - 30 * 24 * 60 * 60 * 1000;
  }

  return readings.filter((r) => new Date(r.timestamp).getTime() >= cutoffMs);
}

export function filterLast24Hours(
  readings: TelemetryReading[],
  now: Date = new Date()
): TelemetryReading[] {
  const cutoffMs = now.getTime() - 24 * 60 * 60 * 1000;
  return readings.filter((r) => new Date(r.timestamp).getTime() >= cutoffMs);
}

export interface WaterStats {
  averageCm: number | null;
  minCm: number | null;
  maxCm: number | null;
  count: number;
}

export function computeWaterStats(readings: TelemetryReading[]): WaterStats {
  if (readings.length === 0) {
    return {
      averageCm: null,
      minCm: null,
      maxCm: null,
      count: 0,
    };
  }

  let sum = 0;
  let min = readings[0].waterLevelCm;
  let max = readings[0].waterLevelCm;

  for (const r of readings) {
    sum += r.waterLevelCm;
    if (r.waterLevelCm < min) min = r.waterLevelCm;
    if (r.waterLevelCm > max) max = r.waterLevelCm;
  }

  return {
    averageCm: Math.round((sum / readings.length) * 10) / 10,
    minCm: Math.round(min * 10) / 10,
    maxCm: Math.round(max * 10) / 10,
    count: readings.length,
  };
}
