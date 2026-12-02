export type ConnectionStatus = 'connected' | 'disconnected';

export type DataSource = 'demo' | 'iot_gateway';

export type WaterStatus = 'Air Rendah' | 'Normal' | 'Air Tinggi';

export type HistoryRange = 'today' | '7d' | '30d';

export type NotificationCategory =
  | 'water_low'
  | 'water_high'
  | 'water_normal'
  | 'battery_low'
  | 'connection_lost';

export interface TelemetryReading {
  id: string;
  deviceId: string;
  measuredDistanceCm: number;
  sensorHeightCm: number;
  waterLevelCm: number;
  batteryPercent: number;
  connectionStatus: ConnectionStatus;
  solarCharging: boolean;
  timestamp: string;
  dataSource: DataSource;
}

export interface NotificationPreferences {
  waterLevelAlerts: boolean;
  lowBatteryAlerts: boolean;
  connectionAlerts: boolean;
}

export interface MonitoringSettings {
  minWaterLevelCm: number;
  maxWaterLevelCm: number;
  sensorHeightCm: number;
  demoMode: boolean;
  notifications: NotificationPreferences;
  apiBaseUrl: string;
}

export interface DeviceMetadata {
  deviceId: string;
  deviceName: string;
  locationName: string;
  microcontroller: string;
  sensor: string;
  communication: string;
  powerSource: string;
}

export interface AlertNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  waterLevelCm?: number;
  batteryPercent?: number;
}

export interface AlertTrackingState {
  lastWaterStatus: WaterStatus | null;
  lowBatteryAlerted: boolean;
  disconnectedAlerted: boolean;
}
