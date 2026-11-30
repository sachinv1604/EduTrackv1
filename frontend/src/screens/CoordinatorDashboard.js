import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TextInput,
  Alert,
  Linking,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import CheckpointProgressBar from '../components/CheckpointProgressBar';
import ProfileModal from '../components/ProfileModal';
import PressableScale from '../components/PressableScale';
import Icon from '../components/Icon';
import { Skeleton, SkeletonDashboard, SkeletonList } from '../components/Skeleton';
import { COLORS, FONTS, RADIUS, SPACING } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import busService from '../services/busService';
import userService from '../services/userService';
import trackingService from '../services/trackingService';
import noticeService from '../services/noticeService';

const CoordinatorDashboard = () => {
  const insets = useSafeAreaInsets();
  const { logout, user } = useAuth();

  const [activeTab, setActiveTab] = useState('bus');
  const [bus, setBus] = useState(null);
  const busRef = useRef(null);
  const [students, setStudents] = useState([]);
  const [pendingStudents, setPendingStudents] = useState([]);
  const [status, setStatus] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [approving, setApproving] = useState(null);
  const [updatingFeesId, setUpdatingFeesId] = useState(null);
  const [isProfileModalVisible, setIsProfileModalVisible] = useState(false);

  // Notice Form State
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeContent, setNoticeContent] = useState('');
  const [targetRoles] = useState(['student']);
  const [sendingNotice, setSendingNotice] = useState(false);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const buses = await busService.getCoordinatorBuses();
      const myBus = Array.isArray(buses) ? buses[0] : buses;
      setBus(myBus);
      busRef.current = myBus;

      const studentsData = await userService.getRouteStudents();
      setStudents(studentsData || []);

      const pendingData = await userService.getPendingApprovals();
      setPendingStudents(pendingData || []);

      if (myBus) {
        try {
          const routeId = myBus.routeId?._id || myBus.routeId || myBus._id;
          const busStatus = await trackingService.getBusStatus(routeId);
          setStatus(busStatus);
        } catch (sErr) {
          console.log('[Coordinator] Status fetch skip:', sErr);
        }
      }
    } catch (err) {
      console.log('[Coordinator] Fetch info error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    try {
      const buses = await busService.getCoordinatorBuses();
      const myBus = Array.isArray(buses) ? buses[0] : buses;
      setBus(myBus);
      busRef.current = myBus;

      const studentsData = await userService.getRouteStudents();
      setStudents(studentsData || []);

      const pendingData = await userService.getPendingApprovals();
      setPendingStudents(pendingData || []);

      if (myBus) {
        try {
          const routeId = myBus.routeId?._id || myBus.routeId || myBus._id;
          const busStatus = await trackingService.getBusStatus(routeId);
          setStatus(busStatus);
        } catch (sErr) {
          console.log('[Coordinator] Status fetch skip:', sErr);
        }
      }
    } catch (err) {
      console.log('[Coordinator] Refresh error:', err);
    } finally {
      setRefreshing(false);
    }
  }, []);

  const fetchBusStatus = async () => {
    const currentBus = busRef.current;
    if (!currentBus) return;
    try {
      const routeId = currentBus.routeId?._id || currentBus.routeId || currentBus._id;
      const busStatus = await trackingService.getBusStatus(routeId);
      setStatus(busStatus);
    } catch (error) {
      console.error('[Coordinator] Tracking update error:', error);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchBusStatus, 6000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (activeTab === 'approvals') {
      userService
        .getPendingApprovals()
        .then((res) => setPendingStudents(res || []))
        .catch((err) => console.log('[Coordinator] Approvals tab fetch error:', err));
    }
  }, [activeTab]);

  const handleSendNotice = async () => {
    if (!noticeTitle.trim() || !noticeContent.trim()) {
      Alert.alert('Missing Details', 'Please provide both a notice title and content.');
      return;
    }

    setSendingNotice(true);
    try {
      await noticeService.createNotice({
        title: noticeTitle.trim(),
        content: noticeContent.trim(),
        targetRoles: JSON.stringify(targetRoles),
        targetRoutes: JSON.stringify([bus?._id]),
      });
      Alert.alert('Notice Sent', 'Announcement broadcasted via push notification.');
      setNoticeTitle('');
      setNoticeContent('');
    } catch (error) {
      Alert.alert('Notice Failed', error.toString());
    } finally {
      setSendingNotice(false);
    }
  };

  const handleApprove = async (userId) => {
    setApproving(userId);
    try {
      await userService.approveUser(userId);
      Alert.alert('Approved', 'Student has been added to the route.');
      fetchData();
    } catch (err) {
      Alert.alert('Error', err.toString());
    } finally {
      setApproving(null);
    }
  };

  const handleToggleFees = (student) => {
    const isCurrentlyPaid = !!student.feesPaid;
    const actionText = isCurrentlyPaid ? 'Mark as Unpaid' : 'Mark as Paid';
    const message = isCurrentlyPaid
      ? `Are you sure you want to mark ${student.name}'s fee status back to UNPAID?`
      : `Confirm that ${student.name} has paid their bus fees?`;

    Alert.alert('Fees Payment Status', message, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: actionText,
        style: isCurrentlyPaid ? 'destructive' : 'default',
        onPress: async () => {
          setUpdatingFeesId(student._id);
          try {
            await userService.updateFeesStatus(student._id, !isCurrentlyPaid);
            setStudents((prev) =>
              prev.map((s) =>
                s._id === student._id ? { ...s, feesPaid: !isCurrentlyPaid } : s
              )
            );
          } catch (err) {
            Alert.alert('Update Failed', err.toString());
          } finally {
            setUpdatingFeesId(null);
          }
        },
      },
    ]);
  };

  const bottomSpace = Math.max(insets.bottom, 16) + 24;

  const renderBusTab = () => {
    if (isLoading && !bus) {
      return <SkeletonDashboard />;
    }

    return (
      <ScrollView
        contentContainerStyle={[styles.scrollBody, { paddingBottom: bottomSpace }]}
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
        {!bus ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No bus assigned yet</Text>
            <Text style={styles.emptySubtitle}>
              Contact your System Administrator to link your account to an active route.
            </Text>
          </View>
        ) : (
          <>
            {/* Route & Driver Summary */}
            <View style={styles.summarySection}>
              <View style={styles.rowBetween}>
                <Text style={styles.eyebrow}>LIVE TRACKING</Text>
                <View
                  style={[
                    styles.statusTag,
                    status?.isActive ? styles.statusTagLive : styles.statusTagIdle,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusTagText,
                      { color: status?.isActive ? COLORS.secondary : COLORS.textDim },
                    ]}
                  >
                    {status?.isActive ? 'ACTIVE' : 'OFFLINE'}
                  </Text>
                </View>
              </View>

              <Text style={styles.routeHeadline}>
                {bus?.routeId?.name || bus?.name || 'Assigned Route'}
              </Text>
              <Text style={styles.regMeta}>
                Vehicle {bus?.registrationNo || 'N/A'}
              </Text>

              {!status?.isActive && (
                <View style={styles.offlineBanner}>
                  <Text style={styles.offlineBannerText}>
                    {status?.setupMode
                      ? 'Route is currently in setup mode.'
                      : 'Bus is currently offline.'}
                  </Text>
                </View>
              )}
            </View>

            {/* Timeline */}
            <View style={styles.timelineSection}>
              <Text style={styles.sectionLabel}>STOP TIMELINE</Text>
              <CheckpointProgressBar
                checkpoints={
                  status?.checkpoints || bus?.routeId?.checkpoints || bus?.checkpoints || []
                }
                currentCheckpointIndex={(status?.lastDepartedCheckpointIndex ?? -1) + 1}
                arrivedAtCheckpoint={status?.arrivedAtCheckpoint}
                nextCheckpointETA={status?.nextCheckpointETA}
                isActive={!!status?.isActive}
              />
            </View>

            {/* Driver Contact */}
            <View style={styles.driverSection}>
              <Text style={styles.sectionLabel}>ASSIGNED DRIVER</Text>
              <View style={styles.driverCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.driverName}>
                    {bus?.driverId?.name || 'Unassigned'}
                  </Text>
                  <Text style={styles.driverPhoneMeta}>
                    {bus?.driverId?.phone || 'No phone number listed'}
                  </Text>
                </View>
                {bus?.driverId?.phone ? (
                  <PressableScale
                    style={styles.callDriverBtn}
                    onPress={() => Linking.openURL(`tel:${bus.driverId.phone}`)}
                  >
                    <Icon name="phone" size={14} color={COLORS.text} />
                    <Text style={styles.callDriverText}>Call</Text>
                  </PressableScale>
                ) : null}
              </View>
            </View>
          </>
        )}
      </ScrollView>
    );
  };

  const renderStudentsTab = () => {
    const paidCount = students.filter((s) => s.feesPaid).length;
    const unpaidCount = students.length - paidCount;

    if (isLoading && students.length === 0) {
      return (
        <View style={styles.listPad}>
          <SkeletonList rows={5} />
        </View>
      );
    }

    return (
      <View style={styles.flexOne}>
        <View style={styles.listHeader}>
          <Text style={styles.listHeaderTitle}>
            Approved Students ({students.length})
          </Text>
          {students.length > 0 && (
            <View style={styles.statsRow}>
              <View style={styles.statPaidPill}>
                <Text style={styles.statPaidText}>{paidCount} Paid</Text>
              </View>
              <View style={styles.statPendingPill}>
                <Text style={styles.statPendingText}>{unpaidCount} Pending</Text>
              </View>
            </View>
          )}
        </View>

        <FlatList
          data={students}
          keyExtractor={(item) => item._id}
          contentContainerStyle={[styles.flatListBody, { paddingBottom: bottomSpace }]}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const paid = !!item.feesPaid;
            const busy = updatingFeesId === item._id;

            return (
              <View style={styles.personRow}>
                <View style={styles.personMeta}>
                  <Text style={styles.personName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.personSub} numberOfLines={1}>
                    {item.phone || item.email || 'Registered Student'}
                  </Text>
                  <View
                    style={[
                      styles.feeTag,
                      paid ? styles.feeTagPaid : styles.feeTagPending,
                    ]}
                  >
                    <Text
                      style={[
                        styles.feeTagText,
                        { color: paid ? COLORS.secondary : COLORS.accent },
                      ]}
                    >
                      {paid ? 'Fees Paid' : 'Fees Pending'}
                    </Text>
                  </View>
                </View>

                <View style={styles.personActions}>
                  {/* Fees Paid Check Button */}
                  <PressableScale
                    style={[
                      styles.feesCheckBtn,
                      paid && styles.feesCheckBtnActive,
                    ]}
                    onPress={() => handleToggleFees(item)}
                    disabled={busy}
                  >
                    <View
                      style={[
                        styles.checkBox,
                        paid && styles.checkBoxActive,
                      ]}
                    >
                      {paid && <Icon name="check" size={10} color={COLORS.background} />}
                    </View>
                    <Text
                      style={[
                        styles.feesCheckLabel,
                        paid && styles.feesCheckLabelActive,
                      ]}
                    >
                      {busy ? 'Saving...' : 'Fees Paid'}
                    </Text>
                  </PressableScale>

                  {/* Call Button */}
                  {item.phone ? (
                    <PressableScale
                      style={styles.callIconBtn}
                      onPress={() => Linking.openURL(`tel:${item.phone}`)}
                    >
                      <Icon name="phone" size={15} color={COLORS.text} />
                    </PressableScale>
                  ) : null}
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>No students registered yet</Text>
              <Text style={styles.emptySubtitle}>
                Approved students on your route will appear here.
              </Text>
            </View>
          }
        />
      </View>
    );
  };

  const renderNoticeTab = () => (
    <ScrollView
      contentContainerStyle={[styles.scrollBody, { paddingBottom: bottomSpace }]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.formHeadline}>Broadcast Notice</Text>
      <Text style={styles.formSub}>
        Send an instant push notification to all students assigned to your route.
      </Text>

      <View style={styles.fieldGroup}>
        <Text style={styles.inputLabel}>Notice title</Text>
        <TextInput
          style={styles.input}
          value={noticeTitle}
          onChangeText={setNoticeTitle}
          placeholder="e.g. Morning Departure Delayed by 10m"
          placeholderTextColor={COLORS.textSubtle}
        />
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.inputLabel}>Message details</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={noticeContent}
          onChangeText={setNoticeContent}
          placeholder="Write clear instructions for students on this route..."
          placeholderTextColor={COLORS.textSubtle}
          multiline
          textAlignVertical="top"
        />
      </View>

      <PressableScale
        style={styles.primaryBtn}
        onPress={handleSendNotice}
        disabled={sendingNotice}
      >
        {sendingNotice ? (
          <View style={styles.loadingRow}>
            <Skeleton width={16} height={16} borderRadius={8} style={{ backgroundColor: 'rgba(9,9,11,0.35)' }} />
            <Text style={styles.primaryBtnText}>Sending broadcast...</Text>
          </View>
        ) : (
          <Text style={styles.primaryBtnText}>Send Notice</Text>
        )}
      </PressableScale>
    </ScrollView>
  );

  const renderApprovalsTab = () => (
    <View style={styles.flexOne}>
      <View style={styles.listHeader}>
        <Text style={styles.listHeaderTitle}>
          Pending Requests ({pendingStudents.length})
        </Text>
      </View>

      <FlatList
        data={pendingStudents}
        keyExtractor={(item) => item._id}
        contentContainerStyle={[styles.flatListBody, { paddingBottom: bottomSpace }]}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <View style={styles.personRow}>
            <View style={styles.personMeta}>
              <Text style={styles.personName}>{item.name}</Text>
              <Text style={styles.personSub}>
                {item.phone || item.email || (item.collegeId ? `ID: ${item.collegeId}` : 'Pending Student')}
              </Text>
            </View>
            <PressableScale
              style={styles.approveBtn}
              onPress={() => handleApprove(item._id)}
              disabled={approving === item._id}
            >
              <Text style={styles.approveBtnText}>
                {approving === item._id ? 'Approving...' : 'Approve'}
              </Text>
            </PressableScale>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No pending requests</Text>
            <Text style={styles.emptySubtitle}>
              New student registration requests for your route will appear here.
            </Text>
          </View>
        }
      />
    </View>
  );

  const tabs = [
    { key: 'bus', label: 'Tracking' },
    { key: 'students', label: 'Students' },
    { key: 'notice', label: 'Broadcast' },
    { key: 'approvals', label: 'Approvals', count: pendingStudents.length },
  ];

  return (
    <View style={styles.container}>
      {/* SAFE-AREA HEADER WITH TOP-LEFT PROFILE BUTTON */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <View style={styles.headerLeft}>
          <PressableScale
            style={styles.avatarBtn}
            onPress={() => setIsProfileModalVisible(true)}
            hitSlop={6}
          >
            <Text style={styles.avatarInitial}>
              {user?.name ? user.name[0].toUpperCase() : 'C'}
            </Text>
          </PressableScale>

          <View style={styles.headerMeta}>
            <Text style={styles.userName} numberOfLines={1}>
              {user?.name || 'Coordinator'}
            </Text>
            <Text style={styles.designation} numberOfLines={1}>
              Coordinator · {bus?.routeId?.name || bus?.name || 'Assigned Route'}
            </Text>
          </View>
        </View>

        <PressableScale
          style={styles.profileTrigger}
          onPress={() => setIsProfileModalVisible(true)}
          hitSlop={6}
        >
          <Icon name="user" size={16} color={COLORS.textMuted} />
        </PressableScale>
      </View>

      {/* SEGMENTED CONTROL BAR */}
      <View style={styles.tabBarWrap}>
        <View style={styles.segmentedBar}>
          {tabs.map((t) => {
            const active = activeTab === t.key;
            return (
              <PressableScale
                key={t.key}
                style={[styles.segmentItem, active && styles.segmentItemActive]}
                onPress={() => setActiveTab(t.key)}
              >
                <Text style={[styles.segmentLabel, active && styles.segmentLabelActive]}>
                  {t.label}
                </Text>
                {t.count > 0 && (
                  <View style={styles.countDot}>
                    <Text style={styles.countDotText}>{t.count}</Text>
                  </View>
                )}
              </PressableScale>
            );
          })}
        </View>
      </View>

      <View style={styles.flexOne}>
        {activeTab === 'bus' && renderBusTab()}
        {activeTab === 'students' && renderStudentsTab()}
        {activeTab === 'notice' && renderNoticeTab()}
        {activeTab === 'approvals' && renderApprovalsTab()}
      </View>

      <ProfileModal
        visible={isProfileModalVisible}
        onClose={() => setIsProfileModalVisible(false)}
        user={user}
        routeName={bus?.routeId?.name || bus?.name}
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
  flexOne: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.background,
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
    borderColor: COLORS.accentBorder,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  avatarInitial: {
    color: COLORS.accent,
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
  profileTrigger: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabBarWrap: {
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  segmentedBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 3,
  },
  segmentItem: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    gap: 4,
  },
  segmentItemActive: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  segmentLabel: {
    color: COLORS.textDim,
    fontSize: 12,
    fontWeight: '500',
  },
  segmentLabelActive: {
    color: COLORS.text,
    fontWeight: '600',
  },
  countDot: {
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  countDotText: {
    color: COLORS.black,
    fontSize: 10,
    fontFamily: FONTS.mono,
    fontWeight: '800',
  },
  scrollBody: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.xl,
  },
  listPad: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  eyebrow: {
    color: COLORS.textDim,
    fontSize: 11,
    fontFamily: FONTS.mono,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  summarySection: {
    paddingBottom: SPACING.xl,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    marginBottom: SPACING.xl,
  },
  statusTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.xs,
    borderWidth: 1,
  },
  statusTagLive: {
    backgroundColor: COLORS.secondaryMuted,
    borderColor: COLORS.secondaryBorder,
  },
  statusTagIdle: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
  },
  statusTagText: {
    fontSize: 10,
    fontFamily: FONTS.mono,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  routeHeadline: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.5,
    marginTop: 6,
  },
  regMeta: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontFamily: FONTS.mono,
    marginTop: 3,
  },
  offlineBanner: {
    marginTop: SPACING.md,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  offlineBannerText: {
    color: COLORS.textMuted,
    fontSize: 12,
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
    marginBottom: SPACING.md,
  },
  driverSection: {
    marginBottom: SPACING.md,
  },
  driverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
  },
  driverName: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '600',
  },
  driverPhoneMeta: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontFamily: FONTS.mono,
    marginTop: 3,
  },
  callDriverBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
  },
  callDriverText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '600',
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.md,
  },
  listHeaderTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  statPaidPill: {
    backgroundColor: COLORS.secondaryMuted,
    borderWidth: 1,
    borderColor: COLORS.secondaryBorder,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.xs,
  },
  statPaidText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontFamily: FONTS.mono,
    fontWeight: '700',
  },
  statPendingPill: {
    backgroundColor: COLORS.accentMuted,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.xs,
  },
  statPendingText: {
    color: COLORS.accent,
    fontSize: 11,
    fontFamily: FONTS.mono,
    fontWeight: '700',
  },
  flatListBody: {
    paddingHorizontal: SPACING.xl,
  },
  personRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: SPACING.md,
  },
  personMeta: {
    flex: 1,
  },
  personName: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '600',
  },
  personSub: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  feeTag: {
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.xs,
    borderWidth: 1,
  },
  feeTagPaid: {
    backgroundColor: COLORS.secondaryMuted,
    borderColor: COLORS.secondaryBorder,
  },
  feeTagPending: {
    backgroundColor: COLORS.accentMuted,
    borderColor: COLORS.accentBorder,
  },
  feeTagText: {
    fontSize: 10,
    fontWeight: '600',
  },
  personActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  feesCheckBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  feesCheckBtnActive: {
    backgroundColor: COLORS.secondaryMuted,
    borderColor: COLORS.secondaryBorder,
  },
  checkBox: {
    width: 15,
    height: 15,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: COLORS.textDim,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkBoxActive: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  feesCheckLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  feesCheckLabelActive: {
    color: COLORS.secondary,
  },
  callIconBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  approveBtn: {
    backgroundColor: COLORS.ctaBg,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 9,
    borderRadius: RADIUS.sm,
  },
  approveBtnText: {
    color: COLORS.ctaText,
    fontSize: 12,
    fontWeight: '600',
  },
  formHeadline: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  formSub: {
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: SPACING.xl,
  },
  fieldGroup: {
    marginBottom: SPACING.lg,
  },
  inputLabel: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '500',
    marginBottom: SPACING.sm,
  },
  input: {
    backgroundColor: COLORS.surfaceInput,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 13,
    color: COLORS.text,
    fontSize: 15,
  },
  textArea: {
    minHeight: 110,
    paddingTop: 13,
  },
  primaryBtn: {
    backgroundColor: COLORS.ctaBg,
    height: 48,
    borderRadius: RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SPACING.xs,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  primaryBtnText: {
    color: COLORS.ctaText,
    fontSize: 15,
    fontWeight: '600',
  },
  emptyState: {
    paddingVertical: 48,
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  emptySubtitle: {
    color: COLORS.textDim,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
});

export default CoordinatorDashboard;
