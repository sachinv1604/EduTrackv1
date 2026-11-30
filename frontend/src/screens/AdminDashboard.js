import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ProfileModal from '../components/ProfileModal';
import PressableScale from '../components/PressableScale';
import Icon from '../components/Icon';
import { SkeletonList } from '../components/Skeleton';
import { COLORS, FONTS, RADIUS, SPACING } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import userService from '../services/userService';
import routeService from '../services/routeService';

const AdminDashboard = () => {
  const insets = useSafeAreaInsets();
  const { logout, user } = useAuth();

  const [isProfileModalVisible, setIsProfileModalVisible] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(false);
  const [approving, setApproving] = useState(null);

  // Data Collections
  const [users, setUsers] = useState([]);
  const [pendingUsers, setPendingUsers] = useState([]);
  const [routes, setRoutes] = useState([]);

  // New Route Form State
  const [routeName, setRouteName] = useState('');
  const [routeReg, setRouteReg] = useState('');
  const [routeTime, setRouteTime] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'users') {
        const driverList = await userService.getUsersByRole('driver');
        const coordList = await userService.getUsersByRole('coordinator');
        setUsers([...(driverList || []), ...(coordList || [])]);
      } else if (activeTab === 'approvals') {
        const pending = await userService.getPendingApprovals();
        setPendingUsers(pending || []);
      } else if (activeTab === 'buses') {
        const routeList = await routeService.getRoutes();
        setRoutes(routeList || []);
      } else if (activeTab === 'dashboard') {
        const pending = await userService.getPendingApprovals().catch(() => []);
        setPendingUsers(pending || []);
      }
    } catch (err) {
      Alert.alert('System Error', err.toString());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const handleApprove = async (userId) => {
    setApproving(userId);
    try {
      await userService.approveUser(userId);
      Alert.alert('Approved', 'This staff member can now access their dashboard.');
      fetchData();
    } catch (err) {
      Alert.alert('Error', err.toString());
    } finally {
      setApproving(null);
    }
  };

  const handleCreateRoute = async () => {
    if (!routeName.trim() || !routeReg.trim()) {
      Alert.alert('Missing Info', 'Please provide a route name and bus registration number.');
      return;
    }

    setLoading(true);
    try {
      await routeService.createRoute({
        name: routeName.trim(),
        registrationNo: routeReg.trim().toUpperCase(),
        estimatedTime: parseInt(routeTime, 10) || 60,
        checkpoints: [],
      });
      Alert.alert('Route Created', 'New route created. An assigned driver can now mark stops.');
      setRouteName('');
      setRouteReg('');
      setRouteTime('');
      setShowCreateForm(false);
      fetchData();
    } catch (err) {
      Alert.alert('Error', err.toString());
    } finally {
      setLoading(false);
    }
  };

  const bottomSpace = Math.max(insets.bottom, 16) + 24;

  const renderDashboard = () => (
    <ScrollView
      contentContainerStyle={[styles.scrollBody, { paddingBottom: bottomSpace }]}
      showsVerticalScrollIndicator={false}
    >
      {/* System Health Strip */}
      <View style={styles.healthSection}>
        <Text style={styles.sectionLabel}>SYSTEM STATUS</Text>
        <View style={styles.healthBox}>
          <View style={styles.healthRow}>
            <Text style={styles.healthKey}>API Server</Text>
            <View style={styles.healthStatus}>
              <View style={styles.greenDot} />
              <Text style={styles.healthValue}>Operational</Text>
            </View>
          </View>
          <View style={[styles.healthRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.healthKey}>Database</Text>
            <View style={styles.healthStatus}>
              <View style={styles.greenDot} />
              <Text style={styles.healthValue}>Connected</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Modules */}
      <View>
        <Text style={styles.sectionLabel}>MANAGEMENT</Text>
        <View style={styles.moduleList}>
          <PressableScale style={styles.moduleRow} onPress={() => setActiveTab('users')}>
            <View style={styles.moduleIconBox}>
              <Icon name="user" size={16} color={COLORS.text} />
            </View>
            <View style={styles.moduleTextCol}>
              <Text style={styles.moduleTitle}>Users</Text>
              <Text style={styles.moduleSub}>Drivers and route coordinators</Text>
            </View>
            <Icon name="chevronRight" size={15} color={COLORS.textDim} />
          </PressableScale>

          <PressableScale style={styles.moduleRow} onPress={() => setActiveTab('buses')}>
            <View style={styles.moduleIconBox}>
              <Icon name="bus" size={16} color={COLORS.text} />
            </View>
            <View style={styles.moduleTextCol}>
              <Text style={styles.moduleTitle}>Fleets & Routes</Text>
              <Text style={styles.moduleSub}>Create routes and review assignments</Text>
            </View>
            <Icon name="chevronRight" size={15} color={COLORS.textDim} />
          </PressableScale>

          <PressableScale
            style={[styles.moduleRow, { borderBottomWidth: 0 }]}
            onPress={() => setActiveTab('approvals')}
          >
            <View style={styles.moduleIconBox}>
              <Icon name="check" size={16} color={COLORS.text} />
            </View>
            <View style={styles.moduleTextCol}>
              <Text style={styles.moduleTitle}>Approvals</Text>
              <Text style={styles.moduleSub}>Pending driver and coordinator requests</Text>
            </View>
            {pendingUsers.length > 0 ? (
              <View style={styles.pendingPill}>
                <Text style={styles.pendingPillText}>{pendingUsers.length}</Text>
              </View>
            ) : (
              <Icon name="chevronRight" size={15} color={COLORS.textDim} />
            )}
          </PressableScale>
        </View>
      </View>
    </ScrollView>
  );

  const renderApprovals = () => (
    <View style={styles.flexOne}>
      <View style={styles.subHeader}>
        <PressableScale
          style={styles.backBtn}
          onPress={() => setActiveTab('dashboard')}
          hitSlop={8}
        >
          <Icon name="arrowLeft" size={15} color={COLORS.textMuted} />
          <Text style={styles.backBtnText}>Overview</Text>
        </PressableScale>
        <Text style={styles.subTitle}>Pending Staff</Text>
      </View>

      {loading ? (
        <View style={styles.listPad}>
          <SkeletonList rows={4} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.scrollBody, { paddingBottom: bottomSpace, paddingTop: SPACING.sm }]}
          showsVerticalScrollIndicator={false}
        >
          {pendingUsers.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>Queue is empty</Text>
              <Text style={styles.emptySubtitle}>
                No pending staff registrations awaiting approval.
              </Text>
            </View>
          ) : (
            pendingUsers.map((u) => (
              <View key={u._id} style={styles.itemRow}>
                <View style={{ flex: 1, marginRight: SPACING.md }}>
                  <View style={styles.roleTagSmall}>
                    <Text style={styles.roleTagSmallText}>{u.role}</Text>
                  </View>
                  <Text style={styles.itemName}>{u.name}</Text>
                  <Text style={styles.itemMeta}>{u.phone || u.email}</Text>
                </View>

                <PressableScale
                  style={styles.approveBtn}
                  onPress={() => handleApprove(u._id)}
                  disabled={approving === u._id}
                >
                  <Text style={styles.approveBtnText}>
                    {approving === u._id ? 'Approving...' : 'Approve'}
                  </Text>
                </PressableScale>
              </View>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );

  const renderUsers = () => (
    <View style={styles.flexOne}>
      <View style={styles.subHeader}>
        <PressableScale
          style={styles.backBtn}
          onPress={() => setActiveTab('dashboard')}
          hitSlop={8}
        >
          <Icon name="arrowLeft" size={15} color={COLORS.textMuted} />
          <Text style={styles.backBtnText}>Overview</Text>
        </PressableScale>
        <Text style={styles.subTitle}>User Management</Text>
      </View>

      {loading ? (
        <View style={styles.listPad}>
          <SkeletonList rows={5} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.scrollBody, { paddingBottom: bottomSpace, paddingTop: SPACING.sm }]}
          showsVerticalScrollIndicator={false}
        >
          {users.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>No staff registered</Text>
              <Text style={styles.emptySubtitle}>
                Approved drivers and coordinators will be listed here.
              </Text>
            </View>
          ) : (
            users.map((u) => (
              <View key={u._id} style={styles.itemRow}>
                <View style={styles.smallAvatar}>
                  <Text style={styles.smallAvatarText}>
                    {u.name ? u.name[0].toUpperCase() : 'U'}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.nameWithTag}>
                    <Text style={styles.itemName} numberOfLines={1}>{u.name}</Text>
                    <View style={styles.roleTagSmall}>
                      <Text style={styles.roleTagSmallText}>{u.role}</Text>
                    </View>
                  </View>
                  <Text style={styles.itemMeta} numberOfLines={1}>
                    {u.email || u.phone}
                  </Text>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );

  const renderBuses = () => (
    <View style={styles.flexOne}>
      <View style={styles.subHeader}>
        <PressableScale
          style={styles.backBtn}
          onPress={() => setActiveTab('dashboard')}
          hitSlop={8}
        >
          <Icon name="arrowLeft" size={15} color={COLORS.textMuted} />
          <Text style={styles.backBtnText}>Overview</Text>
        </PressableScale>
        <View style={styles.rowBetween}>
          <Text style={styles.subTitle}>Fleets & Routes</Text>
          {!showCreateForm && (
            <PressableScale
              style={styles.newRouteBtn}
              onPress={() => setShowCreateForm(true)}
            >
              <Icon name="plus" size={13} color={COLORS.ctaText} />
              <Text style={styles.newRouteBtnText}>New Route</Text>
            </PressableScale>
          )}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollBody, { paddingBottom: bottomSpace, paddingTop: SPACING.md }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {showCreateForm && (
          <View style={styles.createFormBox}>
            <View style={styles.rowBetween}>
              <Text style={styles.formTitle}>Define New Route</Text>
              <PressableScale onPress={() => setShowCreateForm(false)} hitSlop={8}>
                <Icon name="close" size={14} color={COLORS.textMuted} />
              </PressableScale>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.inputLabel}>Route name</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Mundgod - Varur"
                placeholderTextColor={COLORS.textSubtle}
                value={routeName}
                onChangeText={setRouteName}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.inputLabel}>Bus registration</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. KA-25-F-001"
                placeholderTextColor={COLORS.textSubtle}
                value={routeReg}
                onChangeText={setRouteReg}
                autoCapitalize="characters"
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.inputLabel}>Estimated duration (minutes)</Text>
              <TextInput
                style={styles.input}
                placeholder="60"
                placeholderTextColor={COLORS.textSubtle}
                value={routeTime}
                onChangeText={setRouteTime}
                keyboardType="numeric"
              />
            </View>

            <View style={styles.formActions}>
              <PressableScale
                style={styles.saveRouteBtn}
                onPress={handleCreateRoute}
                disabled={loading}
              >
                <Text style={styles.saveRouteBtnText}>
                  {loading ? 'Saving...' : 'Save Route'}
                </Text>
              </PressableScale>
              <PressableScale
                style={styles.cancelFormBtn}
                onPress={() => setShowCreateForm(false)}
              >
                <Text style={styles.cancelFormBtnText}>Cancel</Text>
              </PressableScale>
            </View>
          </View>
        )}

        {loading && routes.length === 0 ? (
          <SkeletonList rows={3} />
        ) : routes.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No routes defined yet</Text>
            <Text style={styles.emptySubtitle}>
              Tap New Route above to initialize your first campus route.
            </Text>
          </View>
        ) : (
          routes.map((r) => (
            <View key={r._id} style={styles.routeBlock}>
              <View style={styles.rowBetween}>
                <Text style={styles.routeNameText}>{r.name}</Text>
                <Text style={styles.regPlate}>{r.registrationNo || 'NO REG'}</Text>
              </View>

              <View style={styles.assignRows}>
                <View style={styles.assignLine}>
                  <Text style={styles.assignKey}>Driver</Text>
                  <Text style={styles.assignVal}>
                    {r.driverId?.name || 'Unassigned'}
                  </Text>
                </View>
                <View style={styles.assignLine}>
                  <Text style={styles.assignKey}>Coordinator</Text>
                  <Text style={styles.assignVal}>
                    {r.coordinatorId?.name || 'Unassigned'}
                  </Text>
                </View>
              </View>

              <PressableScale
                style={styles.manageLink}
                onPress={() =>
                  Alert.alert('Notice', 'Staff assignments are managed in User Management.')
                }
              >
                <Text style={styles.manageLinkText}>Manage Stakeholders</Text>
                <Icon name="chevronRight" size={13} color={COLORS.textDim} />
              </PressableScale>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* GLOBAL SAFE-AREA ADMIN HEADER */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <View style={styles.headerLeft}>
          <PressableScale
            style={styles.avatarBtn}
            onPress={() => setIsProfileModalVisible(true)}
            hitSlop={6}
          >
            <Text style={styles.avatarInitial}>
              {user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
            </Text>
            <View style={styles.onlineDot} />
          </PressableScale>

          <View style={styles.headerMeta}>
            <View style={styles.adminTitleRow}>
              <Text style={styles.adminRoleBadge}>ADMIN</Text>
              <Text style={styles.dotSep}>·</Text>
              <Text style={styles.consoleTitle}>Refleeto Console</Text>
            </View>
            <Text style={styles.userSub} numberOfLines={1}>
              {user?.name || 'System Admin'}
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

      {activeTab === 'dashboard' && renderDashboard()}
      {activeTab === 'users' && renderUsers()}
      {activeTab === 'buses' && renderBuses()}
      {activeTab === 'approvals' && renderApprovals()}

      <ProfileModal
        visible={isProfileModalVisible}
        onClose={() => setIsProfileModalVisible(false)}
        user={user}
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
    borderColor: COLORS.primaryBorder,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
    position: 'relative',
  },
  avatarInitial: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  onlineDot: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.secondary,
    borderWidth: 2,
    borderColor: COLORS.background,
  },
  headerMeta: {
    flex: 1,
  },
  adminTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  adminRoleBadge: {
    color: COLORS.primary,
    fontSize: 10,
    fontFamily: FONTS.mono,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  dotSep: {
    color: COLORS.textDim,
    marginHorizontal: 6,
  },
  consoleTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  userSub: {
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
  sectionLabel: {
    color: COLORS.textDim,
    fontSize: 11,
    fontFamily: FONTS.mono,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: SPACING.md,
  },
  healthSection: {
    marginBottom: SPACING.xxl,
  },
  healthBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.lg,
  },
  healthRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  healthKey: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '500',
  },
  healthStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  greenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.secondary,
  },
  healthValue: {
    color: COLORS.text,
    fontSize: 13,
    fontFamily: FONTS.mono,
    fontWeight: '600',
  },
  moduleList: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  moduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  moduleIconBox: {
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
  moduleTextCol: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  moduleTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '600',
  },
  moduleSub: {
    color: COLORS.textDim,
    fontSize: 12,
    marginTop: 2,
  },
  pendingPill: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  pendingPillText: {
    color: COLORS.black,
    fontSize: 11,
    fontFamily: FONTS.mono,
    fontWeight: '800',
  },
  subHeader: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingVertical: 4,
    marginBottom: 4,
  },
  backBtnText: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '500',
  },
  subTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  smallAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  smallAvatarText: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
  },
  nameWithTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  itemName: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '600',
  },
  itemMeta: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  roleTagSmall: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: RADIUS.xs,
    marginBottom: 2,
  },
  roleTagSmallText: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontFamily: FONTS.mono,
    fontWeight: '600',
    textTransform: 'uppercase',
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
  newRouteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.ctaBg,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.sm,
  },
  newRouteBtnText: {
    color: COLORS.ctaText,
    fontSize: 12,
    fontWeight: '600',
  },
  createFormBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    padding: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  formTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: SPACING.md,
  },
  fieldGroup: {
    marginBottom: SPACING.md,
  },
  inputLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.surfaceInput,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 12,
    color: COLORS.text,
    fontSize: 14,
  },
  formActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  saveRouteBtn: {
    flex: 1,
    height: 42,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.ctaBg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveRouteBtnText: {
    color: COLORS.ctaText,
    fontSize: 13,
    fontWeight: '600',
  },
  cancelFormBtn: {
    flex: 1,
    height: 42,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelFormBtnText: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '500',
  },
  routeBlock: {
    paddingVertical: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  routeNameText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
    marginRight: SPACING.sm,
  },
  regPlate: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontFamily: FONTS.mono,
    fontWeight: '700',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.xs,
  },
  assignRows: {
    marginTop: SPACING.md,
    gap: 6,
  },
  assignLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  assignKey: {
    color: COLORS.textDim,
    fontSize: 13,
  },
  assignVal: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '500',
  },
  manageLink: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.md,
    paddingTop: SPACING.sm,
  },
  manageLinkText: {
    color: COLORS.textMuted,
    fontSize: 12,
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

export default AdminDashboard;
