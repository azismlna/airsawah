import { DeviceMetadata, MonitoringSettings } from '@/types/telemetry';

export interface AppIdentityConfig {
  /** Temporary interface title; configurable for future branding updates. */
  appTitle: string;
  /** Default simulation update interval in milliseconds. */
  demoIntervalMs: number;
  /** Default polling interval when connected to a real cloud server. */
  iotPollingIntervalMs: number;
  /** Battery threshold below which a low-battery warning is triggered. */
  lowBatteryThresholdPercent: number;
  /** Maximum number of telemetry readings retained in local storage. */
  maxStoredReadings: number;
}

export const APP_CONFIG: AppIdentityConfig = {
  appTitle: 'Monitoring Air Sawah',
  demoIntervalMs: 5000,
  iotPollingIntervalMs: 10000,
  lowBatteryThresholdPercent: 20,
  maxStoredReadings: 1500,
};

export const DEFAULT_DEVICE: DeviceMetadata = {
  deviceId: 'ESP32-SAWAH-01',
  deviceName: 'Perangkat 01',
  locationName: 'Sawah Blok A',
  microcontroller: 'ESP32',
  sensor: 'Ultrasonik HC-SR04',
  communication: 'LoRa',
  powerSource: 'Panel Surya dan Baterai',
};

export const DEFAULT_SETTINGS: MonitoringSettings = {
  minWaterLevelCm: 5,
  maxWaterLevelCm: 15,
  sensorHeightCm: 30,
  demoMode: true,
  notifications: {
    waterLevelAlerts: true,
    lowBatteryAlerts: true,
    connectionAlerts: true,
  },
  apiBaseUrl: '',
};
