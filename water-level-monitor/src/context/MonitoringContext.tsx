import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  APP_CONFIG,
  DEFAULT_DEVICE,
  DEFAULT_SETTINGS,
} from '@/config/appConfig';
import {
  DemoScenario,
  generateDemoScenarioReading,
  generateInitialDemoHistory,
  generateNextDemoReading,
  syncSimulatorWithLastReading,
} from '@/services/demoSimulator';
import {
  DEFAULT_ALERT_STATE,
  storageService,
} from '@/services/storageService';
import { telemetryService } from '@/services/telemetryService';
import {
  AlertNotification,
  AlertTrackingState,
  ConnectionStatus,
  DeviceMetadata,
  MonitoringSettings,
  TelemetryReading,
  WaterStatus,
} from '@/types/telemetry';
import { formatCm } from '@/utils/formatters';
import { calculateWaterLevel, classifyWaterLevel } from '@/utils/waterLevel';

export interface CustomDemoReadingInput {
  waterLevelCm: number;
  batteryPercent?: number;
  solarCharging?: boolean;
  connectionStatus?: ConnectionStatus;
}

interface MonitoringContextValue {
  isLoading: boolean;
  device: DeviceMetadata;
  settings: MonitoringSettings;
  readings: TelemetryReading[];
  latestReading: TelemetryReading | null;
  currentWaterStatus: WaterStatus | null;
  notifications: AlertNotification[];
  unreadCount: number;
  connectionError: string | null;
  demoAutoPaused: boolean;
  setDemoAutoPaused: (paused: boolean) => void;
  updateSettings: (next: MonitoringSettings) => Promise<void>;
  toggleDemoMode: (enabled: boolean) => Promise<void>;
  markNotificationAsRead: (id: string) => Promise<void>;
  markAllNotificationsAsRead: () => Promise<void>;
  clearNotifications: () => Promise<void>;
  refreshTelemetry: () => Promise<void>;
  triggerDemoScenario: (scenario: DemoScenario) => Promise<void>;
  applyCustomDemoReading: (input: CustomDemoReadingInput) => Promise<void>;
  resetDemoData: () => Promise<void>;
}

const MonitoringContext = createContext<MonitoringContextValue | undefined>(
  undefined
);

function evaluateAlerts(
  reading: TelemetryReading,
  settings: MonitoringSettings,
  prevState: AlertTrackingState
): {
  newAlerts: AlertNotification[];
  nextState: AlertTrackingState;
} {
  const newAlerts: AlertNotification[] = [];
  const nextState: AlertTrackingState = { ...prevState };
  const status = classifyWaterLevel(
    reading.waterLevelCm,
    settings.minWaterLevelCm,
    settings.maxWaterLevelCm
  );

  // Water level status transitions
  if (settings.notifications.waterLevelAlerts) {
    if (status === 'Air Rendah' && prevState.lastWaterStatus !== 'Air Rendah') {
      newAlerts.push({
        id: `notif-low-${Date.now()}`,
        category: 'water_low',
        title: 'Air terlalu rendah',
        message: `Ketinggian air turun menjadi ${formatCm(reading.waterLevelCm)} (batas minimum ${formatCm(settings.minWaterLevelCm)}).`,
        timestamp: reading.timestamp,
        read: false,
        waterLevelCm: reading.waterLevelCm,
      });
    } else if (
      status === 'Air Tinggi' &&
      prevState.lastWaterStatus !== 'Air Tinggi'
    ) {
      newAlerts.push({
        id: `notif-high-${Date.now()}`,
        category: 'water_high',
        title: 'Air terlalu tinggi',
        message: `Ketinggian air naik menjadi ${formatCm(reading.waterLevelCm)} (batas maksimum ${formatCm(settings.maxWaterLevelCm)}).`,
        timestamp: reading.timestamp,
        read: false,
        waterLevelCm: reading.waterLevelCm,
      });
    } else if (
      status === 'Normal' &&
      (prevState.lastWaterStatus === 'Air Rendah' ||
        prevState.lastWaterStatus === 'Air Tinggi')
    ) {
      newAlerts.push({
        id: `notif-norm-${Date.now()}`,
        category: 'water_normal',
        title: 'Ketinggian air kembali normal',
        message: `Ketinggian air saat ini ${formatCm(reading.waterLevelCm)}, berada dalam batas normal.`,
        timestamp: reading.timestamp,
        read: false,
        waterLevelCm: reading.waterLevelCm,
      });
    }
  }
  nextState.lastWaterStatus = status;

  // Low battery alert
  if (
    reading.batteryPercent <= APP_CONFIG.lowBatteryThresholdPercent &&
    !prevState.lowBatteryAlerted
  ) {
    if (settings.notifications.lowBatteryAlerts) {
      newAlerts.push({
        id: `notif-bat-${Date.now()}`,
        category: 'battery_low',
        title: 'Baterai perangkat lemah',
        message: `Daya baterai perangkat tersisa ${reading.batteryPercent}%. Periksa panel surya atau baterai.`,
        timestamp: reading.timestamp,
        read: false,
        batteryPercent: reading.batteryPercent,
      });
    }
    nextState.lowBatteryAlerted = true;
  } else if (
    reading.batteryPercent >
    APP_CONFIG.lowBatteryThresholdPercent + 5
  ) {
    nextState.lowBatteryAlerted = false;
  }

  // Connection lost alert
  if (
    reading.connectionStatus === 'disconnected' &&
    !prevState.disconnectedAlerted
  ) {
    if (settings.notifications.connectionAlerts) {
      newAlerts.push({
        id: `notif-conn-${Date.now()}`,
        category: 'connection_lost',
        title: 'Koneksi perangkat terputus',
        message: `Sinyal LoRa dari ${DEFAULT_DEVICE.deviceName} tidak diterima oleh gateway.`,
        timestamp: reading.timestamp,
        read: false,
      });
    }
    nextState.disconnectedAlerted = true;
  } else if (reading.connectionStatus === 'connected') {
    nextState.disconnectedAlerted = false;
  }

  return { newAlerts, nextState };
}

export function MonitoringProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isLoading, setIsLoading] = useState(true);
  const [settings, setSettings] = useState<MonitoringSettings>(DEFAULT_SETTINGS);
  const [readings, setReadings] = useState<TelemetryReading[]>([]);
  const [notifications, setNotifications] = useState<AlertNotification[]>([]);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [demoAutoPaused, setDemoAutoPaused] = useState(false);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const readingsRef = useRef(readings);
  readingsRef.current = readings;

  const alertStateRef = useRef<AlertTrackingState>(DEFAULT_ALERT_STATE);

  const processIncomingReading = useCallback(
    async (incoming: TelemetryReading) => {
      const currentSettings = settingsRef.current;

      setReadings((prev) => {
        const next = [...prev, incoming].slice(-APP_CONFIG.maxStoredReadings);
        void storageService.saveReadings(next);
        return next;
      });

      const { newAlerts, nextState } = evaluateAlerts(
        incoming,
        currentSettings,
        alertStateRef.current
      );
      alertStateRef.current = nextState;
      void storageService.saveAlertState(nextState);

      if (newAlerts.length > 0) {
        setNotifications((prev) => {
          const next = [...newAlerts, ...prev].slice(0, 100);
          void storageService.saveNotifications(next);
          return next;
        });
      }
    },
    []
  );

  // Initial hydration from AsyncStorage
  useEffect(() => {
    let mounted = true;

    async function hydrate() {
      try {
        const [loadedSettings, loadedReadings, loadedNotifs, loadedAlertState] =
          await Promise.all([
            storageService.loadSettings(),
            storageService.loadReadings(),
            storageService.loadNotifications(),
            storageService.loadAlertState(),
          ]);

        if (!mounted) return;

        let initialReadings = loadedReadings;
        if (initialReadings.length === 0 && loadedSettings.demoMode) {
          initialReadings = generateInitialDemoHistory(
            loadedSettings.sensorHeightCm,
            DEFAULT_DEVICE.deviceId
          );
          await storageService.saveReadings(initialReadings);
        } else if (initialReadings.length > 0) {
          syncSimulatorWithLastReading(
            initialReadings[initialReadings.length - 1]
          );
        }

        const latest =
          initialReadings.length > 0
            ? initialReadings[initialReadings.length - 1]
            : null;

        if (latest && loadedAlertState.lastWaterStatus === null) {
          loadedAlertState.lastWaterStatus = classifyWaterLevel(
            latest.waterLevelCm,
            loadedSettings.minWaterLevelCm,
            loadedSettings.maxWaterLevelCm
          );
        }

        alertStateRef.current = loadedAlertState;
        setSettings(loadedSettings);
        setReadings(initialReadings);
        setNotifications(loadedNotifs);
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    void hydrate();
    return () => {
      mounted = false;
    };
  }, []);

  const refreshTelemetry = useCallback(async () => {
    const currentSettings = settingsRef.current;

    if (currentSettings.demoMode) {
      setConnectionError(null);
      const nextReading = generateNextDemoReading(
        currentSettings.sensorHeightCm,
        DEFAULT_DEVICE.deviceId
      );
      await processIncomingReading(nextReading);
      return;
    }

    const result = await telemetryService.fetchLatestTelemetry(
      DEFAULT_DEVICE.deviceId,
      currentSettings.sensorHeightCm,
      { baseUrl: currentSettings.apiBaseUrl }
    );

    if (result.reading) {
      setConnectionError(null);
      await processIncomingReading(result.reading);
    } else {
      setConnectionError(
        result.error ?? 'Perangkat tidak terhubung. Menunggu data sensor.'
      );
    }
  }, [processIncomingReading]);

  // Automatic 5-second Demo Mode loop or real IoT polling loop
  useEffect(() => {
    if (isLoading) return;

    if (!settings.demoMode) {
      void refreshTelemetry();
      const pollTimer = setInterval(() => {
        void refreshTelemetry();
      }, APP_CONFIG.iotPollingIntervalMs);
      return () => clearInterval(pollTimer);
    }

    setConnectionError(null);
    if (demoAutoPaused) return;

    const demoTimer = setInterval(() => {
      void refreshTelemetry();
    }, APP_CONFIG.demoIntervalMs);

    return () => clearInterval(demoTimer);
  }, [
    isLoading,
    settings.demoMode,
    settings.apiBaseUrl,
    demoAutoPaused,
    refreshTelemetry,
  ]);

  const updateSettings = useCallback(async (next: MonitoringSettings) => {
    setSettings(next);
    settingsRef.current = next;
    await storageService.saveSettings(next);
  }, []);

  const toggleDemoMode = useCallback(
    async (enabled: boolean) => {
      const next: MonitoringSettings = {
        ...settingsRef.current,
        demoMode: enabled,
      };
      await updateSettings(next);

      if (enabled) {
        setConnectionError(null);
        if (readings.length === 0) {
          const seeded = generateInitialDemoHistory(
            next.sensorHeightCm,
            DEFAULT_DEVICE.deviceId
          );
          setReadings(seeded);
          await storageService.saveReadings(seeded);
        } else {
          const immediate = generateNextDemoReading(
            next.sensorHeightCm,
            DEFAULT_DEVICE.deviceId
          );
          await processIncomingReading(immediate);
        }
      } else {
        await refreshTelemetry();
      }
    },
    [processIncomingReading, readings.length, refreshTelemetry, updateSettings]
  );

  const markNotificationAsRead = useCallback(async (id: string) => {
    setNotifications((prev) => {
      const next = prev.map((item) =>
        item.id === id ? { ...item, read: true } : item
      );
      void storageService.saveNotifications(next);
      return next;
    });
  }, []);

  const markAllNotificationsAsRead = useCallback(async () => {
    setNotifications((prev) => {
      const next = prev.map((item) => ({ ...item, read: true }));
      void storageService.saveNotifications(next);
      return next;
    });
  }, []);

  const clearNotifications = useCallback(async () => {
    setNotifications([]);
    await storageService.saveNotifications([]);
  }, []);

  const triggerDemoScenario = useCallback(
    async (scenario: DemoScenario) => {
      const currentSettings = settingsRef.current;
      if (!currentSettings.demoMode) return;

      const reading = generateDemoScenarioReading(
        scenario,
        currentSettings.sensorHeightCm,
        currentSettings.minWaterLevelCm,
        currentSettings.maxWaterLevelCm,
        DEFAULT_DEVICE.deviceId
      );
      await processIncomingReading(reading);
    },
    [processIncomingReading]
  );

  const applyCustomDemoReading = useCallback(
    async (input: CustomDemoReadingInput) => {
      const currentSettings = settingsRef.current;
      const sensorHeightCm = currentSettings.sensorHeightCm;
      const clampedLevel = Math.max(
        0,
        Math.min(sensorHeightCm, Math.round(input.waterLevelCm * 10) / 10)
      );
      const measuredDistanceCm =
        Math.round((sensorHeightCm - clampedLevel) * 10) / 10;
      const waterLevelCm = calculateWaterLevel(
        sensorHeightCm,
        measuredDistanceCm
      );
      const currentReadings = readingsRef.current;
      const prevLatest =
        currentReadings.length > 0
          ? currentReadings[currentReadings.length - 1]
          : null;

      const reading: TelemetryReading = {
        id: `demo-manual-${Date.now()}`,
        deviceId: DEFAULT_DEVICE.deviceId,
        measuredDistanceCm,
        sensorHeightCm,
        waterLevelCm,
        batteryPercent: input.batteryPercent ?? prevLatest?.batteryPercent ?? 84,
        connectionStatus:
          input.connectionStatus ?? prevLatest?.connectionStatus ?? 'connected',
        solarCharging:
          input.solarCharging ?? prevLatest?.solarCharging ?? true,
        timestamp: new Date().toISOString(),
        dataSource: 'demo',
      };

      syncSimulatorWithLastReading(reading);
      await processIncomingReading(reading);
    },
    [processIncomingReading]
  );

  const resetDemoData = useCallback(async () => {
    const currentSettings = settingsRef.current;
    const baseline = generateInitialDemoHistory(
      currentSettings.sensorHeightCm,
      DEFAULT_DEVICE.deviceId
    );
    const latest = baseline[baseline.length - 1];
    const nextAlertState: AlertTrackingState = {
      lastWaterStatus: latest
        ? classifyWaterLevel(
            latest.waterLevelCm,
            currentSettings.minWaterLevelCm,
            currentSettings.maxWaterLevelCm
          )
        : null,
      lowBatteryAlerted: false,
      disconnectedAlerted: false,
    };

    alertStateRef.current = nextAlertState;
    setReadings(baseline);
    setNotifications([]);
    setConnectionError(null);

    await Promise.all([
      storageService.saveReadings(baseline),
      storageService.saveNotifications([]),
      storageService.saveAlertState(nextAlertState),
    ]);
  }, []);

  const latestReading = useMemo(() => {
    if (readings.length === 0) return null;
    return readings[readings.length - 1];
  }, [readings]);

  const currentWaterStatus = useMemo(() => {
    if (!latestReading) return null;
    return classifyWaterLevel(
      latestReading.waterLevelCm,
      settings.minWaterLevelCm,
      settings.maxWaterLevelCm
    );
  }, [latestReading, settings.minWaterLevelCm, settings.maxWaterLevelCm]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const value: MonitoringContextValue = {
    isLoading,
    device: DEFAULT_DEVICE,
    settings,
    readings,
    latestReading,
    currentWaterStatus,
    notifications,
    unreadCount,
    connectionError,
    demoAutoPaused,
    setDemoAutoPaused,
    updateSettings,
    toggleDemoMode,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    clearNotifications,
    refreshTelemetry,
    triggerDemoScenario,
    applyCustomDemoReading,
    resetDemoData,
  };

  return (
    <MonitoringContext.Provider value={value}>
      {children}
    </MonitoringContext.Provider>
  );
}

export function useMonitoring(): MonitoringContextValue {
  const ctx = useContext(MonitoringContext);
  if (!ctx) {
    throw new Error('useMonitoring must be used within a MonitoringProvider');
  }
  return ctx;
}
