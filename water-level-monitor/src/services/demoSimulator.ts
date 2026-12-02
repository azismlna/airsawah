import { DEFAULT_DEVICE } from '@/config/appConfig';
import { ConnectionStatus, TelemetryReading } from '@/types/telemetry';
import { calculateWaterLevel } from '@/utils/waterLevel';

interface SimulatorState {
  waterLevelCm: number;
  trendDirection: 1 | -1;
  batteryPercent: number;
  tickCount: number;
}

const state: SimulatorState = {
  waterLevelCm: 10.2,
  trendDirection: 1,
  batteryPercent: 84,
  tickCount: 0,
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

function isDaytime(date: Date): boolean {
  const hour = date.getHours();
  return hour >= 6 && hour < 18;
}

/**
 * Generates a realistic 30-day historical baseline for Demo Mode
 * so 24-hour, 7-day, and 30-day charts work immediately on first launch.
 */
export function generateInitialDemoHistory(
  sensorHeightCm: number,
  deviceId: string = DEFAULT_DEVICE.deviceId
): TelemetryReading[] {
  const now = Date.now();
  const readings: TelemetryReading[] = [];

  // Days 30 down to 1: one reading every 6 hours
  for (let hoursAgo = 30 * 24; hoursAgo > 24; hoursAgo -= 6) {
    const timestamp = new Date(now - hoursAgo * 60 * 60 * 1000);
    const wave = Math.sin(hoursAgo / 18) * 3.8 + Math.cos(hoursAgo / 42) * 2.2;
    const jitter = ((hoursAgo * 13) % 7 - 3) * 0.15;
    const targetLevel = clamp(roundOneDecimal(10.0 + wave + jitter), 3.2, 17.4);
    const measuredDistance = roundOneDecimal(sensorHeightCm - targetLevel);
    const waterLevelCm = calculateWaterLevel(sensorHeightCm, measuredDistance);
    const solar = isDaytime(timestamp);

    readings.push({
      id: `demo-hist-${timestamp.getTime()}`,
      deviceId,
      measuredDistanceCm: measuredDistance,
      sensorHeightCm,
      waterLevelCm,
      batteryPercent: solar ? 86 : 74,
      connectionStatus: 'connected',
      solarCharging: solar,
      timestamp: timestamp.toISOString(),
      dataSource: 'demo',
    });
  }

  // Last 24 hours: one reading every hour, ending near 10.2 cm
  for (let hoursAgo = 24; hoursAgo >= 1; hoursAgo -= 1) {
    const timestamp = new Date(now - hoursAgo * 60 * 60 * 1000);
    const smoothCurve = Math.sin((24 - hoursAgo) / 4.2) * 2.4;
    const targetLevel = clamp(roundOneDecimal(9.8 + smoothCurve), 4.0, 16.2);
    const measuredDistance = roundOneDecimal(sensorHeightCm - targetLevel);
    const waterLevelCm = calculateWaterLevel(sensorHeightCm, measuredDistance);
    const solar = isDaytime(timestamp);

    readings.push({
      id: `demo-24h-${timestamp.getTime()}`,
      deviceId,
      measuredDistanceCm: measuredDistance,
      sensorHeightCm,
      waterLevelCm,
      batteryPercent: solar ? 85 : 79,
      connectionStatus: 'connected',
      solarCharging: solar,
      timestamp: timestamp.toISOString(),
      dataSource: 'demo',
    });
  }

  // Current initial point at 10.2 cm
  const currentTime = new Date(now);
  const initialDistance = roundOneDecimal(sensorHeightCm - 10.2);
  readings.push({
    id: `demo-init-${now}`,
    deviceId,
    measuredDistanceCm: initialDistance,
    sensorHeightCm,
    waterLevelCm: calculateWaterLevel(sensorHeightCm, initialDistance),
    batteryPercent: 84,
    connectionStatus: 'connected',
    solarCharging: isDaytime(currentTime),
    timestamp: currentTime.toISOString(),
    dataSource: 'demo',
  });

  state.waterLevelCm = 10.2;
  state.batteryPercent = 84;
  state.tickCount = 0;

  return readings;
}

export function syncSimulatorWithLastReading(lastReading?: TelemetryReading): void {
  if (!lastReading) return;
  state.waterLevelCm = lastReading.waterLevelCm;
  state.batteryPercent = lastReading.batteryPercent;
}

/**
 * Generates the next simulated telemetry reading with gradual water-level changes.
 */
export function generateNextDemoReading(
  sensorHeightCm: number,
  deviceId: string = DEFAULT_DEVICE.deviceId
): TelemetryReading {
  state.tickCount += 1;
  const now = new Date();

  // Gradual step between -0.3 and +0.4 cm biased by trendDirection
  const randomMagnitude = 0.1 + Math.random() * 0.35;
  const noise = (Math.random() - 0.5) * 0.2;
  let nextLevel =
    state.waterLevelCm + state.trendDirection * randomMagnitude + noise;

  // Reverse direction smoothly near bounds so the simulation naturally
  // demonstrates Normal, Air Rendah, and Air Tinggi over time
  if (nextLevel >= 16.8) {
    state.trendDirection = -1;
    nextLevel = 16.8;
  } else if (nextLevel <= 3.6) {
    state.trendDirection = 1;
    nextLevel = 3.6;
  } else if (Math.random() < 0.08) {
    state.trendDirection = state.trendDirection === 1 ? -1 : 1;
  }

  state.waterLevelCm = clamp(roundOneDecimal(nextLevel), 0, sensorHeightCm);

  const measuredDistanceCm = roundOneDecimal(
    sensorHeightCm - state.waterLevelCm
  );
  const waterLevelCm = calculateWaterLevel(sensorHeightCm, measuredDistanceCm);

  const solarCharging = isDaytime(now);
  if (state.tickCount % 3 === 0) {
    const batteryDelta = solarCharging ? 1 : -1;
    state.batteryPercent = clamp(state.batteryPercent + batteryDelta, 15, 100);
  }

  // Keep demo connection reliably connected; simulate a brief 1-tick drop very rarely
  const connectionStatus: ConnectionStatus =
    state.tickCount % 60 === 45 ? 'disconnected' : 'connected';

  return {
    id: `demo-${now.getTime()}-${state.tickCount}`,
    deviceId,
    measuredDistanceCm,
    sensorHeightCm,
    waterLevelCm,
    batteryPercent: state.batteryPercent,
    connectionStatus,
    solarCharging,
    timestamp: now.toISOString(),
    dataSource: 'demo',
  };
}

export type DemoScenario =
  | 'water_low'
  | 'water_normal'
  | 'water_high'
  | 'battery_low'
  | 'connection_lost';

/**
 * Generates an immediate simulated reading for a specific class presentation scenario.
 */
export function generateDemoScenarioReading(
  scenario: DemoScenario,
  sensorHeightCm: number,
  minThresholdCm: number,
  maxThresholdCm: number,
  deviceId: string = DEFAULT_DEVICE.deviceId
): TelemetryReading {
  state.tickCount += 1;
  const now = new Date();
  let connectionStatus: ConnectionStatus = 'connected';

  if (scenario === 'water_low') {
    state.waterLevelCm = clamp(roundOneDecimal(minThresholdCm - 1.8), 0.5, sensorHeightCm);
    state.trendDirection = 1;
  } else if (scenario === 'water_high') {
    state.waterLevelCm = clamp(roundOneDecimal(maxThresholdCm + 2.2), 0, sensorHeightCm - 0.5);
    state.trendDirection = -1;
  } else if (scenario === 'water_normal') {
    state.waterLevelCm = clamp(
      roundOneDecimal((minThresholdCm + maxThresholdCm) / 2),
      0,
      sensorHeightCm
    );
    state.batteryPercent = Math.max(state.batteryPercent, 84);
  } else if (scenario === 'battery_low') {
    state.batteryPercent = 15;
  } else if (scenario === 'connection_lost') {
    connectionStatus = 'disconnected';
  }

  const measuredDistanceCm = roundOneDecimal(
    sensorHeightCm - state.waterLevelCm
  );
  const waterLevelCm = calculateWaterLevel(sensorHeightCm, measuredDistanceCm);

  return {
    id: `demo-scene-${now.getTime()}-${state.tickCount}`,
    deviceId,
    measuredDistanceCm,
    sensorHeightCm,
    waterLevelCm,
    batteryPercent: state.batteryPercent,
    connectionStatus,
    solarCharging: scenario === 'battery_low' ? false : isDaytime(now),
    timestamp: now.toISOString(),
    dataSource: 'demo',
  };
}
