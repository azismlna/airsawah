import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppHeader } from '@/components/AppHeader';
import { DemoBanner } from '@/components/DemoBanner';
import { EmptyState } from '@/components/EmptyState';
import { COLORS, RADIUS, SPACING } from '@/constants/theme';
import { useMonitoring } from '@/context/MonitoringContext';
import { AlertNotification, NotificationCategory } from '@/types/telemetry';
import { confirmAction } from '@/utils/confirm';
import { formatDateTime, formatRelativeTime } from '@/utils/formatters';

type NotifFilter = 'all' | 'warning' | 'system';

function isWarningCategory(cat: NotificationCategory): boolean {
  return cat === 'water_low' || cat === 'water_high' || cat === 'water_normal';
}

function getCategoryVisual(category: NotificationCategory): {
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  bg: string;
} {
  switch (category) {
    case 'water_low':
      return {
        icon: 'warning-outline',
        color: COLORS.warning,
        bg: COLORS.warningSoft,
      };
    case 'water_high':
      return {
        icon: 'warning-outline',
        color: COLORS.danger,
        bg: COLORS.dangerSoft,
      };
    case 'water_normal':
      return {
        icon: 'checkmark-circle-outline',
        color: COLORS.primary,
        bg: COLORS.primarySoft,
      };
    case 'battery_low':
      return {
        icon: 'battery-dead-outline',
        color: COLORS.warning,
        bg: COLORS.warningSoft,
      };
    case 'connection_lost':
      return {
        icon: 'radio-outline',
        color: COLORS.danger,
        bg: COLORS.dangerSoft,
      };
  }
}

export default function NotifikasiScreen() {
  const {
    device,
    settings,
    notifications,
    unreadCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    clearNotifications,
  } = useMonitoring();

  const [filter, setFilter] = useState<NotifFilter>('all');

  const counts = useMemo(() => {
    let warning = 0;
    let system = 0;
    for (const n of notifications) {
      if (isWarningCategory(n.category)) warning += 1;
      else system += 1;
    }
    return { all: notifications.length, warning, system };
  }, [notifications]);

  const visibleNotifications = useMemo(() => {
    if (filter === 'all') return notifications;
    if (filter === 'warning') {
      return notifications.filter((n) => isWarningCategory(n.category));
    }
    return notifications.filter((n) => !isWarningCategory(n.category));
  }, [notifications, filter]);

  const handleClearAll = () => {
    if (notifications.length === 0) return;

    confirmAction(
      'Hapus Semua Notifikasi',
      'Semua catatan pemberitahuan akan dihapus dari HP ini. Lanjutkan?',
      'Hapus',
      clearNotifications,
      true
    );
  };

  const renderItem = ({ item }: { item: AlertNotification }) => {
    const visual = getCategoryVisual(item.category);

    return (
      <Pressable
        onPress={() => {
          if (!item.read) {
            void markNotificationAsRead(item.id);
          }
        }}
        style={({ pressed }) => [
          styles.itemCard,
          !item.read && styles.itemCardUnread,
          pressed && styles.itemPressed,
        ]}
      >
        <View style={[styles.iconBox, { backgroundColor: visual.bg }]}>
          <Ionicons name={visual.icon} size={20} color={visual.color} />
        </View>

        <View style={styles.itemBody}>
          <View style={styles.itemHeader}>
            <Text style={styles.itemTitle}>{item.title}</Text>
            {!item.read && <View style={styles.unreadDot} />}
          </View>
          <Text style={styles.itemMessage}>{item.message}</Text>
          <Text style={styles.itemTime}>
            {formatDateTime(item.timestamp)} ({formatRelativeTime(item.timestamp)}) • {device.locationName}
          </Text>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <AppHeader title="Notifikasi" />
      <View style={styles.container}>
        <DemoBanner visible={settings.demoMode} />

        {/* Filter Pills (Mockup Style) */}
        <View style={styles.filterRow}>
          {(
            [
              { key: 'all', label: `Semua (${counts.all})` },
              { key: 'warning', label: `Air (${counts.warning})` },
              { key: 'system', label: `Alat (${counts.system})` },
            ] as { key: NotifFilter; label: string }[]
          ).map((tab) => {
            const active = filter === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setFilter(tab.key)}
                style={[styles.filterPill, active && styles.filterPillActive]}
              >
                <Text
                  style={[
                    styles.filterText,
                    active && styles.filterTextActive,
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Quick Actions Row */}
        {notifications.length > 0 && (
          <View style={styles.actionsBar}>
            <Text style={styles.statusSummary}>
              {unreadCount > 0
                ? `${unreadCount} belum dibaca`
                : 'Semua sudah dibaca'}
            </Text>
            <View style={styles.actionsRight}>
              {unreadCount > 0 && (
                <Pressable
                  onPress={() => void markAllNotificationsAsRead()}
                  style={styles.textActionBtn}
                >
                  <Ionicons
                    name="checkmark-done-outline"
                    size={15}
                    color={COLORS.primary}
                  />
                  <Text style={styles.textActionPrimary}>Tandai Dibaca</Text>
                </Pressable>
              )}
              <Pressable onPress={handleClearAll} style={styles.textActionBtn}>
                <Ionicons
                  name="trash-outline"
                  size={15}
                  color={COLORS.textSecondary}
                />
                <Text style={styles.textActionMuted}>Hapus</Text>
              </Pressable>
            </View>
          </View>
        )}

        <FlatList
          data={visibleNotifications}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={
            visibleNotifications.length === 0
              ? styles.emptyListContent
              : styles.listContent
          }
          ListFooterComponent={
            visibleNotifications.length > 0 ? (
              <View style={styles.footerWrap}>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={18}
                  color={COLORS.textSecondary}
                />
                <Text style={styles.footerText}>
                  Semua pemberitahuan telah ditampilkan
                </Text>
              </View>
            ) : null
          }
          ListEmptyComponent={
            <EmptyState
              iconName="notifications-off-outline"
              title="Belum Ada Pemberitahuan"
              description="Peringatan akan muncul otomatis saat air sawah kurang, terlalu penuh, baterai lemah, atau sinyal alat terputus."
            />
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
  },
  filterRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  filterPill: {
    flex: 1,
    paddingVertical: SPACING.sm + 2,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  filterPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  actionsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm + 2,
  },
  statusSummary: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  actionsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  textActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  textActionPrimary: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },
  textActionMuted: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  listContent: {
    paddingBottom: SPACING.xxl,
  },
  emptyListContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: SPACING.xxl,
  },
  itemCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.md + 2,
    marginBottom: SPACING.sm + 2,
  },
  itemCardUnread: {
    borderColor: '#B8DAC6',
    backgroundColor: '#FAFDFB',
  },
  itemPressed: {
    opacity: 0.85,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  itemBody: {
    flex: 1,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    flex: 1,
    paddingRight: SPACING.sm,
  },
  unreadDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },
  itemMessage: {
    fontSize: 13,
    color: COLORS.text,
    lineHeight: 19,
  },
  itemTime: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs + 3,
    fontVariant: ['tabular-nums'],
  },
  footerWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: SPACING.lg,
  },
  footerText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
});
