import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  Linking,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import CheckpointProgressBar from '../components/CheckpointProgressBar';
import ProfileModal from '../components/ProfileModal';
import PressableScale from '../components/PressableScale';
import Icon from '../components/Icon';
import { Skeleton, SkeletonDashboard } from '../components/Skeleton';
import { COLORS, FONTS, RADIUS, SPACING } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import trackingService from '../services/trackingService';
import userService from '../services/userService';
import noticeService from '../services/noticeService';

const isWithinRequestWindow = (startTimeStr) => {
  if (!startTimeStr) return false;

  const now = new Date();
  const curHour = now.getHours();
  const curMin = now.getMinutes();
  const curTimeInMins = curHour * 60 + curMin;

  const [startHour, startMin] = startTimeStr.split(':').map(Number);
  const startTimeInMins = startHour * 60 + startMin;

  const startWindow = startTimeInMins - 15;
  const endWindow = startTimeInMins + 120;

  if (startWindow >= 0 && endWindow < 1440) {
    return curTimeInMins >= startWindow && curTimeInMins <= endWindow;
  }
  if (startWindow < 0) {
    const adjustedStartWindow = 1440 + startWindow;
    return curTimeInMins >= adjustedStartWindow || curTimeInMins <= endWindow;
  }
  if (endWindow >= 1440) {
    const adjustedEndWindow = endWindow - 1440;
    return curTimeInMins >= startWindow || curTimeInMins <= adjustedEndWindow;
  }
  return false;
};

const StudentDashboard = () => {
  const insets = useSafeAreaInsets();
  const { logout, user } = useAuth();

  const [status, setStatus] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [route, setRoute] = useState(null);
  const [isRequestingLocation, setIsRequestingLocation] = useState(false);
  const [isProfileModalVisible, setIsProfileModalVisible] = useState(false);

  const statusInterval = useRef(null);

  const fetchLiveStatus = async (id) => {
    try {
      const liveStatus = await trackingService.getBusStatus(id);
      setStatus(liveStatus);
    } catch (err) {
      console.log('[Student] Status update skipped');
    }
  };

  const fetchInitialData = async () => {
    setIsLoading(true);
    try {
      const profile = await userService.getMe();
      const routeId = profile?.assignedRoute || profile?.requestedRoute;

      if (routeId) {
        setRoute({ _id: routeId });
        await fetchLiveStatus(routeId);

        if (statusInterval.current) clearInterval(statusInterval.current);
        statusInterval.current = setInterval(() => {
          fetchLiveStatus(routeId);
        }, 6000);
      }
    } catch (err) {
      console.log('[Student] Fetch error:', err);
      if (user?.assignedRoute) {
        const rId = user.assignedRoute;
        setRoute({ _id: rId });
        fetchLiveStatus(rId);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    try {
      const profile = await userService.getMe();
      const routeId = profile?.assignedRoute || profile?.requestedRoute;

      if (routeId) {
        setRoute({ _id: routeId });
        await fetchLiveStatus(routeId);

        if (statusInterval.current) clearInterval(statusInterval.current);
        statusInterval.current = setInterval(() => {
          fetchLiveStatus(routeId);
        }, 6000);
      }
    } catch (err) {
      console.log('[Student] Refresh error:', err);
    } finally {
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    fetchInitialData();
    return () => {
      if (statusInterval.current) clearInterval(statusInterval.current);
    };
  }, []);

  const handleRequestLiveLocation = async () => {
    const routeId = route?._id || status?.busId;
    if (!routeId) {
      Alert.alert('Error', 'Route details not found.');
      return;
    }

    setIsRequestingLocation(true);
    try {
      const response = await trackingService.requestLiveLocation(routeId);
      Alert.alert(
        'Location Requested',
        response.message || 'The driver has been notified to start the trip.'
      );
    } catch (error) {
      Alert.alert('Request Failed', error.toString());
    } finally {
      setIsRequestingLocation(false);
    }
  };

  const handleShowNotices = async () => {
    try {
      const notices = await noticeService.getNotices();
      if (notices && notices.length > 0) {
        const noticesText = notices.map((n) => `${n.title}\n${n.content}`).join('\n\n');
        Alert.alert('Route Updates', noticesText);
      } else {
        Alert.alert('Route Updates', 'No new notices posted for your route.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to fetch notices.');
    }
  };

  const handleCallCoordinator = async () => {
    const phoneNumber = status?.coordinatorPhone;
    if (phoneNumber) {
      const url = `tel:${phoneNumber}`;
      try {
        await Linking.openURL(url);
      } catch (err) {
        Alert.alert(
          'Unable to Call',
          `Could not open the dialer automatically. Coordinator phone: ${phoneNumber}`
        );
      }
    } else {
      Alert.alert('Unavailable', 'Coordinator phone number is not available yet.');
    }
  };

  const isBusActive = !!status?.isActive;

  return (
    <View style={styles.container}>
      {/* SAFE-AREA TOP HEADER WITH TOP-LEFT PROFILE AVATAR */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <View style={styles.headerLeft}>
          <PressableScale
            style={styles.avatarBtn}
            onPress={() => setIsProfileModalVisible(true)}
            hitSlop={6}
          >
            <Text style={styles.avatarInitial}>
              {user?.name ? user.name[0].toUpperCase() : 'S'}
            </Text>
          </PressableScale>

          <View style={styles.headerMeta}>
            <Text style={styles.userName} numberOfLines={1}>
              {user?.name || 'Student'}
            </Text>
            <Text style={styles.designation} numberOfLines={1}>
              Student · {status?.routeName || 'Assigned Route'}
            </Text>
          </View>
        </View>

        <PressableScale
          style={[
            styles.statusPill,
            isBusActive ? styles.statusPillLive : styles.statusPillOffline,
          ]}
          onPress={() => setIsProfileModalVisible(true)}
        >
          <View
            style={[
              styles.statusDot,
              { backgroundColor: isBusActive ? COLORS.secondary : COLORS.textDim },
            ]}
          />
          <Text
            style={[
              styles.statusPillText,
              { color: isBusActive ? COLORS.secondary : COLORS.textMuted },
            ]}
          >
            {isBusActive ? 'LIVE' : 'OFFLINE'}
          </Text>
        </PressableScale>
      </View>

      {isLoading ? (
        <SkeletonDashboard />
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 16) + 24 },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={COLORS.textMuted}
              colors={[COLORS.primary]}
            />
          }
        >
          {/* ROUTE SUMMARY STRIP */}
          <View style={styles.summarySection}>
            <View style={styles.summaryTopRow}>
              <Text style={styles.eyebrow}>LIVE STATUS</Text>
              {status?.registrationNo ? (
                <Text style={styles.regPlate}>{status.registrationNo}</Text>
              ) : null}
            </View>

            <Text style={styles.routeHeadline}>
              {status?.routeName || 'Assigned Campus Route'}
            </Text>

            {isBusActive && status?.nextCheckpointDistance !== undefined && (
              <View style={styles.proximityStrip}>
                <Icon
                  name={status?.arrivedAtCheckpoint ? 'check' : 'pin'}
                  size={14}
                  color={COLORS.secondary}
                />
                <Text style={styles.proximityLabel}>
                  {status?.arrivedAtCheckpoint ? 'Arrived at stop' : 'Distance to next stop'}
                </Text>
                <Text style={styles.proximityValue}>{status.nextCheckpointDistance}m</Text>
              </View>
            )}

            {!isBusActive && (
              <View style={styles.offlineBanner}>
                <Text style={styles.offlineDesc}>
                  {status?.setupMode
                    ? 'Route is currently being calibrated by the driver.'
                    : 'Bus is currently offline. Live stop progress begins automatically when the driver starts the trip.'}
                </Text>

                {status?.dailyStartTime ? (
                  <View style={styles.scheduleRow}>
                    <Text style={styles.scheduleLabel}>Scheduled departure</Text>
                    <Text style={styles.scheduleValue}>{status.dailyStartTime}</Text>
                  </View>
                ) : null}

                {status?.dailyStartTime && isWithinRequestWindow(status.dailyStartTime) && (
                  <PressableScale
                    style={styles.requestBtn}
                    onPress={handleRequestLiveLocation}
                    disabled={isRequestingLocation}
                  >
                    {isRequestingLocation ? (
                      <View style={styles.loadingRow}>
                        <Skeleton width={14} height={14} borderRadius={7} style={{ backgroundColor: 'rgba(9,9,11,0.35)' }} />
                        <Text style={styles.requestBtnText}>Notifying driver...</Text>
                      </View>
                    ) : (
                      <Text style={styles.requestBtnText}>Request Live Location</Text>
                    )}
                  </PressableScale>
                )}
              </View>
            )}
          </View>

          {/* TIMELINE SECTION */}
          <View style={styles.timelineSection}>
            <Text style={styles.sectionLabel}>ROUTE CHECKPOINTS</Text>
            <CheckpointProgressBar
              checkpoints={status?.checkpoints || route?.checkpoints || []}
              currentCheckpointIndex={(status?.lastDepartedCheckpointIndex ?? -1) + 1}
              arrivedAtCheckpoint={status?.arrivedAtCheckpoint}
              nextCheckpointETA={status?.nextCheckpointETA}
              isActive={isBusActive}
            />
          </View>

          {/* QUICK ACTIONS */}
          <View style={styles.actionsSection}>
            <Text style={styles.sectionLabel}>QUICK ACTIONS</Text>
            <View style={styles.actionRows}>
              <PressableScale style={styles.actionRow} onPress={handleShowNotices}>
                <View style={styles.actionIconBox}>
                  <Icon name="bell" size={16} color={COLORS.text} />
                </View>
                <View style={styles.actionTextCol}>
                  <Text style={styles.actionTitle}>Updates & Notices</Text>
                  <Text style={styles.actionSub}>View announcements from your coordinator</Text>
                </View>
                <Icon name="chevronRight" size={15} color={COLORS.textDim} />
              </PressableScale>

              <PressableScale
                style={[styles.actionRow, { borderBottomWidth: 0 }]}
                onPress={handleCallCoordinator}
              >
                <View style={styles.actionIconBox}>
                  <Icon name="phone" size={16} color={COLORS.text} />
                </View>
                <View style={styles.actionTextCol}>
                  <Text style={styles.actionTitle}>Call Coordinator</Text>
                  <Text style={styles.actionSub}>
                    {status?.coordinatorPhone
                      ? `Direct dial · ${status.coordinatorPhone}`
                      : 'Contact route coordinator'}
                  </Text>
                </View>
                <Icon name="chevronRight" size={15} color={COLORS.textDim} />
              </PressableScale>
            </View>
          </View>
        </ScrollView>
      )}

      <ProfileModal
        visible={isProfileModalVisible}
        onClose={() => setIsProfileModalVisible(false)}
        user={user}
        routeName={status?.routeName}
        onLogout={logout}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: SPACING.md,
  },
  avatarBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  avatarInitial: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  headerMeta: {
    flex: 1,
  },
  userName: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  designation: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 1,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  statusPillLive: {
    backgroundColor: COLORS.secondaryMuted,
    borderColor: COLORS.secondaryBorder,
  },
  statusPillOffline: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  statusPillText: {
    fontSize: 10,
    fontFamily: FONTS.mono,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  scrollContent: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.xl,
  },
  summarySection: {
    paddingBottom: SPACING.xl,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    marginBottom: SPACING.xl,
  },
  summaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  eyebrow: {
    color: COLORS.textDim,
    fontSize: 11,
    fontFamily: FONTS.mono,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  regPlate: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontFamily: FONTS.mono,
    fontWeight: '600',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.xs,
  },
  routeHeadline: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  proximityStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.lg,
    backgroundColor: COLORS.secondaryMuted,
    borderWidth: 1,
    borderColor: COLORS.secondaryBorder,
    borderRadius: RADIUS.md,
    paddingVertical: 10,
    paddingHorizontal: SPACING.md,
    gap: SPACING.sm,
  },
  proximityLabel: {
    flex: 1,
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '500',
  },
  proximityValue: {
    color: COLORS.secondary,
    fontSize: 13,
    fontFamily: FONTS.mono,
    fontWeight: '700',
  },
  offlineBanner: {
    marginTop: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: SPACING.lg,
  },
  offlineDesc: {
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  scheduleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  scheduleLabel: {
    color: COLORS.textDim,
    fontSize: 12,
  },
  scheduleValue: {
    color: COLORS.accent,
    fontSize: 13,
    fontFamily: FONTS.mono,
    fontWeight: '700',
  },
  requestBtn: {
    backgroundColor: COLORS.ctaBg,
    height: 42,
    borderRadius: RADIUS.sm,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SPACING.lg,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  requestBtnText: {
    color: COLORS.ctaText,
    fontSize: 13,
    fontWeight: '600',
  },
  timelineSection: {
    paddingBottom: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    marginBottom: SPACING.xl,
  },
  sectionLabel: {
    color: COLORS.textDim,
    fontSize: 11,
    fontFamily: FONTS.mono,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: SPACING.lg,
  },
  actionsSection: {
    marginBottom: SPACING.md,
  },
  actionRows: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  actionIconBox: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  actionTextCol: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  actionTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
  },
  actionSub: {
    color: COLORS.textDim,
    fontSize: 12,
    marginTop: 2,
  },
});

export default StudentDashboard;
