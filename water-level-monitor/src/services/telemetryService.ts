import { TelemetryReading } from '@/types/telemetry';
import { calculateWaterLevel } from '@/utils/waterLevel';

export interface TelemetryApiConfig {
  baseUrl: string;
  apiKey?: string;
  timeoutMs?: number;
}

export interface TelemetryFetchResult {
  reading: TelemetryReading | null;
  error?: string;
}

interface RawCloudTelemetryPayload {
  id?: string;
  deviceId: string;
  measuredDistanceCm?: number;
  sensorHeightCm?: number;
  waterLevelCm?: number;
  batteryPercent: number;
  connectionStatus?: 'connected' | 'disconnected';
  solarCharging?: boolean;
  timestamp: string;
}

function normalizeCloudPayload(
  payload: RawCloudTelemetryPayload,
  fallbackSensorHeightCm: number
): TelemetryReading {
  const sensorHeightCm = payload.sensorHeightCm ?? fallbackSensorHeightCm;
  const measuredDistanceCm =
    payload.measuredDistanceCm ??
    Math.max(0, sensorHeightCm - (payload.waterLevelCm ?? 0));
  const waterLevelCm =
    payload.waterLevelCm ??
    calculateWaterLevel(sensorHeightCm, measuredDistanceCm);

  return {
    id: payload.id ?? `iot-${payload.deviceId}-${payload.timestamp}`,
    deviceId: payload.deviceId,
    measuredDistanceCm,
    sensorHeightCm,
    waterLevelCm,
    batteryPercent: payload.batteryPercent,
    connectionStatus: payload.connectionStatus ?? 'connected',
    solarCharging: Boolean(payload.solarCharging),
    timestamp: payload.timestamp,
    dataSource: 'iot_gateway',
  };
}

/**
 * Future IoT Cloud Server integration layer.
 * Architecture: Ultrasonic Sensor -> ESP32 -> LoRa -> Gateway -> Cloud Server -> Mobile App.
 *
 * When Demo Mode is disabled, this service queries the configured Cloud Server REST API.
 * If no server URL is configured or the server is unreachable, it returns a disconnected state
 * without fabricating measurements.
 */
export const telemetryService = {
  async fetchLatestTelemetry(
    deviceId: string,
    sensorHeightCm: number,
    config: TelemetryApiConfig
  ): Promise<TelemetryFetchResult> {
    const trimmedUrl = config.baseUrl.trim().replace(/\/+$/, '');
    if (!trimmedUrl) {
      return {
        reading: null,
        error:
          'Server cloud IoT belum dikonfigurasi. Aktifkan Mode Demo atau hubungkan perangkat gateway.',
      };
    }

    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      config.timeoutMs ?? 6000
    );

    try {
      const headers: Record<string, string> = {
        Accept: 'application/json',
      };
      if (config.apiKey) {
        headers.Authorization = `Bearer ${config.apiKey}`;
      }

      const response = await fetch(
        `${trimmedUrl}/api/v1/devices/${encodeURIComponent(deviceId)}/telemetry/latest`,
        {
          method: 'GET',
          headers,
          signal: controller.signal,
        }
      );

      if (!response.ok) {
        return {
          reading: null,
          error: `Server mengembalikan status ${response.status}.`,
        };
      }

      const payload = (await response.json()) as RawCloudTelemetryPayload;
      return {
        reading: normalizeCloudPayload(payload, sensorHeightCm),
      };
    } catch {
      return {
        reading: null,
        error:
          'Tidak dapat terhubung ke server gateway IoT. Periksa koneksi jaringan atau status perangkat.',
      };
    } finally {
      clearTimeout(timeout);
    }
  },
};
