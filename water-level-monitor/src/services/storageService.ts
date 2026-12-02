import AsyncStorage from '@react-native-async-storage/async-storage';
import { APP_CONFIG, DEFAULT_SETTINGS } from '@/config/appConfig';
import {
  AlertNotification,
  AlertTrackingState,
  MonitoringSettings,
  TelemetryReading,
} from '@/types/telemetry';

const STORAGE_KEYS = {
  READINGS: '@water_level_monitor/readings_v1',
  SETTINGS: '@water_level_monitor/settings_v1',
  NOTIFICATIONS: '@water_level_monitor/notifications_v1',
  ALERT_STATE: '@water_level_monitor/alert_state_v1',
} as const;

export const DEFAULT_ALERT_STATE: AlertTrackingState = {
  lastWaterStatus: null,
  lowBatteryAlerted: false,
  disconnectedAlerted: false,
};

async function safeGetJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function safeSetJson<T>(key: string, value: T): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export const storageService = {
  async loadSettings(): Promise<MonitoringSettings> {
    const stored = await safeGetJson<Partial<MonitoringSettings>>(
      STORAGE_KEYS.SETTINGS,
      {}
    );
    return {
      ...DEFAULT_SETTINGS,
      ...stored,
      notifications: {
        ...DEFAULT_SETTINGS.notifications,
        ...(stored.notifications ?? {}),
      },
    };
  },

  async saveSettings(settings: MonitoringSettings): Promise<void> {
    await safeSetJson(STORAGE_KEYS.SETTINGS, settings);
  },

  async loadReadings(): Promise<TelemetryReading[]> {
    return safeGetJson<TelemetryReading[]>(STORAGE_KEYS.READINGS, []);
  },

  async saveReadings(readings: TelemetryReading[]): Promise<void> {
    const trimmed = readings.slice(-APP_CONFIG.maxStoredReadings);
    await safeSetJson(STORAGE_KEYS.READINGS, trimmed);
  },

  async loadNotifications(): Promise<AlertNotification[]> {
    return safeGetJson<AlertNotification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
  },

  async saveNotifications(notifications: AlertNotification[]): Promise<void> {
    const trimmed = notifications.slice(0, 100);
    await safeSetJson(STORAGE_KEYS.NOTIFICATIONS, trimmed);
  },

  async loadAlertState(): Promise<AlertTrackingState> {
    return safeGetJson<AlertTrackingState>(
      STORAGE_KEYS.ALERT_STATE,
      DEFAULT_ALERT_STATE
    );
  },

  async saveAlertState(state: AlertTrackingState): Promise<void> {
    await safeSetJson(STORAGE_KEYS.ALERT_STATE, state);
  },
};
