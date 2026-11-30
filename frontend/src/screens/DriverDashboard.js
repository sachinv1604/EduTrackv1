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
import CheckpointProgressBar from '../components/CheckpointProgressBar';
import ProfileModal from '../components/ProfileModal';
import PressableScale from '../components/PressableScale';
import Icon from '../components/Icon';
import { Skeleton, SkeletonDashboard } from '../components/Skeleton';
import { COLORS, FONTS, RADIUS, SPACING } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import busService from '../services/busService';
import locationService from '../services/locationService';
import trackingService from '../services/trackingService';

const DriverDashboard = () => {
  const insets = useSafeAreaInsets();
  const { logout, user } = useAuth();

  const [isProfileModalVisible, setIsProfileModalVisible] = useState(false);
  const [bus, setBus] = useState(null);
  const [status, setStatus] = useState(null);
  const [location, setLocation] = useState(null);
  const [isTripActive, setIsTripActive] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isMarking, setIsMarking] = useState(false);
  const [newCheckpointName, setNewCheckpointName] = useState('');
  const [dailyStartTime, setDailyStartTime] = useState('');

  const handleAuthError = (error) => {
    const errorStr = error.toString();
    if (errorStr.includes('401') || errorStr.includes('Not authorized')) {
      stopIntervals();
      Alert.alert('Session Expired', 'Please sign in again.', [
        { text: 'OK', onPress: logout },
      ]);
    } else {
      Alert.alert('Error', errorStr);
    }
  };

  const stopIntervals = () => {
    trackingService.stopTracking();
  };

  const startIntervals = (busObj) => {
    const routeId = busObj?._id;
    if (!routeId) return;

    trackingService.startTracking(
      routeId,
      (newStatus) => {
        if (newStatus) {
          setStatus(newStatus);
          if (newStatus.isActive === false) {
            setIsTripActive(false);
            stopIntervals();
            Alert.alert(
              'Trip Complete',
              'You have reached the final checkpoint. The trip has ended automatically.'
            );
          }
        } else {
          setStatus(null);
          setIsTripActive(false);
        }
      },
      (error) => {
        handleAuthError(error);
      },
      (newLoc) => {
        if (newLoc) setLocation(newLoc);
      }
    );
  };

  const toggleTrip = async () => {
    if (!bus) {
      console.warn('[DRIVE] Toggle attempted without bus data.');
      return;
    }
    const newStatus = !isTripActive;

    if (newStatus) {
      const { fgGranted, bgGranted } = await locationService.requestPermissions();
      if (!fgGranted) {
        Alert.alert('Permission Denied', 'GPS is required to track the bus.');
        return;
      }
      if (!bgGranted) {
        Alert.alert(
          'Background Location Required',
          'To track the bus when the screen is locked, in a call, or minimized, please set Location Access to "Allow all the time" in your device settings.'
        );
        return;
      }
    }

    setIsLoading(true);
    try {
      const response = await busService.toggleTrip(bus._id, newStatus);
      setBus(response);
      setIsTripActive(newStatus);

      if (newStatus) {
        startIntervals(bus);
      } else {
        stopIntervals();
        setStatus(null);
      }
    } catch (error) {
      handleAuthError(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddCheckpoint = async () => {
    if (!bus) return;

    if (!newCheckpointName.trim()) {
      Alert.alert('Stop Name Required', 'Please enter a name for the stop before marking it.');
      return;
    }

    const currentLoc = location || (await locationService.getCurrentLocation());
    if (currentLoc) setLocation(currentLoc);

    if (!currentLoc || (currentLoc.latitude === 0 && currentLoc.longitude === 0)) {
      Alert.alert(
        'GPS Not Ready',
        'Wait for your coordinates to appear at the top (e.g. 15.36, 75.12) before marking stops.'
      );
      return;
    }

    if (currentLoc.accuracy && currentLoc.accuracy > 50) {
      if (currentLoc.accuracy > 100) {
        Alert.alert(
          'Weak GPS Signal',
          `Signal accuracy is too poor (${currentLoc.accuracy.toFixed(0)}m). Please wait for a better lock.`
        );
        return;
      }

      const proceed = await new Promise((resolve) => {
        Alert.alert(
          'Weak Signal',
          `Signal accuracy is ${currentLoc.accuracy.toFixed(0)}m. This might cause tracking issues. Mark anyway?`,
          [
            { text: 'Wait', onPress: () => resolve(false), style: 'cancel' },
            { text: 'Mark Anyway', onPress: () => resolve(true) },
          ]
        );
      });
      if (!proceed) return;
    }

    setIsMarking(true);
    try {
      const response = await busService.addCheckpoint(
        bus._id,
        newCheckpointName.trim(),
        currentLoc.latitude,
        currentLoc.longitude
      );

      if (response.route) {
        setBus(response.route);
        setStatus((prev) => ({ ...prev, checkpoints: response.route.checkpoints }));
      }
      Alert.alert('Stop Saved', `"${newCheckpointName}" added to route.`);
      setNewCheckpointName('');
    } catch (error) {
      handleAuthError(error);
    } finally {
      setIsMarking(false);
    }
  };

  const handleMarkExistingCheckpoint = async (index, name) => {
    if (!bus) return;

    Alert.alert(
      'Update Stop Location',
      `Set current GPS as the location for "${name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Update Location',
          onPress: async () => {
            try {
              setIsMarking(true);
              const currentLoc = await locationService.getCurrentLocation();
              if (currentLoc) setLocation(currentLoc);

              const response = await busService.markCheckpoint(
                bus._id,
                index,
                currentLoc.latitude,
                currentLoc.longitude
              );

              if (response.route) {
                setBus(response.route);
                setStatus((prev) => ({ ...prev, checkpoints: response.route.checkpoints }));
              }
              Alert.alert('Updated', `Location for "${name}" updated.`);
            } catch (error) {
              handleAuthError(error);
            } finally {
              setIsMarking(false);
            }
          },
        },
      ]
    );
  };

  const handleManualArrival = async () => {
    if (!bus || !isTripActive) return;

    Alert.alert('Manual Arrival', 'Force arrival at the next stop?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Arrive Now',
        onPress: async () => {
          try {
            setIsLoading(true);
            await locationService.getCurrentLocation().catch(() => null);
            await busService.manualArrival(bus._id);
            const newStatus = await trackingService.getBusStatus(bus._id);
            if (newStatus) setStatus(newStatus);
            Alert.alert('Recorded', 'Manual arrival recorded.');
          } catch (err) {
            Alert.alert('Error', err.message || 'Failed to record manual arrival');
          } finally {
            setIsLoading(false);
          }
        },
      },
    ]);
  };

  const handleDeleteCheckpoint = async (index) => {
    Alert.alert('Delete Stop?', 'Are you sure you want to remove this stop?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            setIsLoading(true);
            await busService.deleteCheckpoint(bus._id, index);
            const updatedBus = await busService.getMyBus();
            setBus(updatedBus);
          } catch (err) {
            Alert.alert('Error', err.message || 'Failed to delete stop');
          } finally {
            setIsLoading(false);
          }
        },
      },
    ]);
  };

  const handleClearCheckpoints = async () => {
    Alert.alert(
      'Clear All Stops?',
      'This will wipe all existing stops and reset the route. Proceed?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsLoading(true);
              await busService.clearCheckpoints(bus._id);
              const updatedBus = await busService.getMyBus();
              setBus(updatedBus);
              setNewCheckpointName('');
            } catch (err) {
              Alert.alert('Error', err.message || 'Failed to clear stops');
            } finally {
              setIsLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleFinishSetup = async () => {
    if (!bus) return;
    Alert.alert('Finish Setup?', 'This will enable automated stop detection.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Finish',
        onPress: async () => {
          setIsLoading(true);
          try {
            const response = await busService.finishSetup(bus._id);
            if (response.route) setBus(response.route);
            Alert.alert('Setup Complete', 'Route is now automated.');
          } catch (error) {
            handleAuthError(error);
          } finally {
            setIsLoading(false);
          }
        },
      },
    ]);
  };

  const handleSaveStartTime = async () => {
    if (!bus) return;

    const formattedTime = dailyStartTime ? dailyStartTime.trim() : '';

    if (formattedTime !== '') {
      const timeRegex = /^(0[0-9]|1[0-9]|2[0-3]):[0-5][0-9]$/;
      if (!timeRegex.test(formattedTime)) {
        Alert.alert(
          'Invalid Format',
          'Please enter time in HH:MM format (24-hour clock, e.g. 08:30 or 15:45).'
        );
        return;
      }
    }

    setIsLoading(true);
    try {
      const response = await busService.updateStartTime(bus._id, formattedTime || null);
      setBus(response);
      Alert.alert('Schedule Saved', 'Daily trip start time updated successfully.');
    } catch (error) {
      Alert.alert('Error', error.toString() || 'Failed to update schedule time');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const init = async () => {
      stopIntervals();
      try {
        const { fgGranted, bgGranted } = await locationService.requestPermissions();
        const gpsEnabled = await locationService.checkLocationEnabled();

        if (!fgGranted) {
          Alert.alert('Permission Denied', 'Foreground GPS permission is required to track the bus.');
        } else if (!bgGranted) {
          Alert.alert(
            'Background Location Required',
            'To track the bus when the screen is locked, in a call, or minimized, please set Location Access to "Allow all the time" in your device settings.'
          );
        }

        if (!gpsEnabled) {
          Alert.alert('GPS Disabled', 'Please turn on location services in your phone settings.');
        }

        const myBus = await busService.getMyBus();
        setBus(myBus);
        if (myBus.dailyStartTime) {
          setDailyStartTime(myBus.dailyStartTime);
        }

        setIsTripActive(myBus.isActive);

        const loc = await locationService.getCurrentLocation();
        if (loc) setLocation(loc);
      } catch (error) {
        handleAuthError(error);
      } finally {
        setIsLoading(false);
      }
    };
    init();

    return () => stopIntervals();
  }, []);

  const canMarkStop =
    !!location &&
    location.latitude !== 0 &&
    (!location.accuracy || location.accuracy <= 100);

  return (
    <View style={styles.container}>
      {/* SAFE-AREA HEADER WITH TOP-LEFT AVATAR */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <View style={styles.headerLeft}>
          <PressableScale
            style={styles.avatarBtn}
            onPress={() => setIsProfileModalVisible(true)}
            hitSlop={6}
          >
            <Text style={styles.avatarInitial}>
              {user?.name ? user.name.charAt(0).toUpperCase() : 'D'}
            </Text>
            <View style={styles.onlineDot} />
          </PressableScale>

          <View style={styles.headerMeta}>
            <Text style={styles.userName} numberOfLines={1}>
              {user?.name || 'Driver'}
            </Text>
            <View style={styles.roleMetaRow}>
              <Text style={styles.roleLabel}>DRIVER</Text>
              <Text style={styles.dotSep}>·</Text>
              <Text style={styles.regText} numberOfLines={1}>
                {bus?.registrationNo || 'No Bus Assigned'}
              </Text>
            </View>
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

      {/* GPS TELEMETRY STRIP */}
      <View style={styles.gpsBar}>
        <View style={styles.gpsCoordGroup}>
          <View
            style={[
              styles.gpsDot,
              {
                backgroundColor: location?.latitude
                  ? location?.accuracy > 50
                    ? COLORS.accent
                    : COLORS.secondary
                  : COLORS.textDim,
              },
            ]}
          />
          <Text style={styles.gpsText}>
            {location?.latitude
              ? `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`
              : 'Acquiring GPS signal...'}
          </Text>
        </View>
        {location?.accuracy ? (
          <Text
            style={[
              styles.gpsAccText,
              { color: location.accuracy > 50 ? COLORS.accent : COLORS.secondary },
            ]}
          >
            ±{location.accuracy.toFixed(0)}m
          </Text>
        ) : null}
      </View>

      {isLoading && !bus ? (
        <SkeletonDashboard />
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 16) + 24 },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* TRIP CONTROL SECTION */}
          <View style={styles.tripPanel}>
            <View style={styles.rowBetween}>
              <Text style={styles.eyebrow}>ASSIGNED ROUTE</Text>
              <View
                style={[
                  styles.tripStateBadge,
                  isTripActive ? styles.tripBadgeActive : styles.tripBadgeIdle,
                ]}
              >
                <Text
                  style={[
                    styles.tripStateBadgeText,
                    { color: isTripActive ? COLORS.secondary : COLORS.textDim },
                  ]}
                >
                  {isTripActive ? 'BROADCASTING' : 'STANDBY'}
                </Text>
              </View>
            </View>

            <Text style={styles.routeHeadline}>{bus?.name || 'Route Unassigned'}</Text>
            <Text style={styles.busMeta}>
              Vehicle {bus?.registrationNo || 'N/A'}
            </Text>

            <PressableScale
              style={[
                styles.tripCta,
                isTripActive ? styles.endTripCta : styles.startTripCta,
              ]}
              onPress={toggleTrip}
              disabled={isLoading || !bus}
            >
              {isLoading ? (
                <View style={styles.loadingRow}>
                  <Skeleton width={16} height={16} borderRadius={8} style={{ backgroundColor: 'rgba(255,255,255,0.28)' }} />
                  <Text
                    style={[
                      styles.tripCtaText,
                      !isTripActive && { color: COLORS.ctaText },
                    ]}
                  >
                    Updating trip...
                  </Text>
                </View>
              ) : (
                <Text
                  style={[
                    styles.tripCtaText,
                    !isTripActive && { color: COLORS.ctaText },
                  ]}
                >
                  {isTripActive ? 'End Trip' : 'Start Trip'}
                </Text>
              )}
            </PressableScale>

            {isTripActive && !bus?.setupMode && (
              <PressableScale
                style={styles.manualBtn}
                onPress={handleManualArrival}
                disabled={isLoading}
              >
                <Text style={styles.manualBtnText}>Mark Arrival at Stop (Manual)</Text>
              </PressableScale>
            )}
          </View>

          {/* ROUTE PROGRESS */}
          <View style={styles.sectionBlock}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionLabel}>ROUTE PROGRESS</Text>
              {bus?.setupMode && (
                <View style={styles.setupTag}>
                  <Text style={styles.setupTagText}>SETUP MODE</Text>
                </View>
              )}
            </View>

            {isTripActive && status?.nextCheckpointDistance !== undefined && (
              <View style={styles.proximityBox}>
                <View style={styles.rowBetween}>
                  <Text style={styles.proximityTitle}>
                    {status?.arrivedAtCheckpoint ? 'Arrived at stop' : 'Distance to next stop'}
                  </Text>
                  <Text style={styles.proximityMeters}>{status.nextCheckpointDistance}m</Text>
                </View>
                <Text style={styles.proximityHint}>
                  {status?.arrivedAtCheckpoint
                    ? 'Drive 50m away to trigger departure'
                    : 'Approach within 50m to trigger arrival'}
                </Text>
              </View>
            )}

            {!isTripActive && (
              <View style={styles.idleNotice}>
                <Text style={styles.idleNoticeText}>
                  Trip not started. Start the trip above to begin live GPS broadcast.
                </Text>
              </View>
            )}

            <View style={{ marginTop: SPACING.md }}>
              <CheckpointProgressBar
                checkpoints={
                  bus?.checkpoints && bus.checkpoints.length > 0
                    ? bus.checkpoints
                    : status?.checkpoints || []
                }
                currentCheckpointIndex={(status?.lastDepartedCheckpointIndex ?? -1) + 1}
                arrivedAtCheckpoint={status?.arrivedAtCheckpoint}
                nextCheckpointETA={status?.nextCheckpointETA}
                isActive={isTripActive}
              />
            </View>
          </View>

          {/* SETUP MODE CALIBRATION */}
          {isTripActive && bus?.setupMode && (
            <View style={styles.setupCard}>
              <Text style={styles.setupCardTitle}>Route Stop Calibration</Text>
              <Text style={styles.setupCardDesc}>
                Stop the bus at each pickup point, enter its name, and tap Mark Current Stop.
              </Text>

              <TextInput
                style={styles.input}
                placeholder="Stop name (e.g. Vidyanagar Cross)"
                placeholderTextColor={COLORS.textSubtle}
                value={newCheckpointName}
                onChangeText={setNewCheckpointName}
              />

              <PressableScale
                style={styles.markStopBtn}
                onPress={handleAddCheckpoint}
                disabled={isMarking || !canMarkStop}
              >
                <Text style={styles.markStopBtnText}>
                  {isMarking ? 'Recording GPS...' : 'Mark Current Stop'}
                </Text>
              </PressableScale>

              <View style={styles.setupActionRow}>
                <PressableScale style={styles.finalizeBtn} onPress={handleFinishSetup}>
                  <Text style={styles.finalizeBtnText}>Finalize Route Stops</Text>
                </PressableScale>

                <PressableScale style={styles.clearStopsBtn} onPress={handleClearCheckpoints}>
                  <Text style={styles.clearStopsBtnText}>Clear All</Text>
                </PressableScale>
              </View>

              {bus?.checkpoints && bus.checkpoints.length > 0 && (
                <View style={styles.savedStopsWrap}>
                  <Text style={styles.savedStopsHeader}>
                    SAVED STOPS ({bus.checkpoints.length})
                  </Text>
                  {bus.checkpoints.map((cp, idx) => (
                    <View key={idx} style={styles.savedStopRow}>
                      <View style={{ flex: 1, marginRight: SPACING.sm }}>
                        <Text style={styles.savedStopName}>
                          {idx + 1}. {cp.name}
                        </Text>
                        {cp.location?.coordinates?.[0] !== 0 && (
                          <Text style={styles.savedStopCoord}>GPS recorded</Text>
                        )}
                      </View>
                      <View style={styles.savedStopActions}>
                        <PressableScale
                          style={styles.smallActionChip}
                          onPress={() => handleMarkExistingCheckpoint(idx, cp.name)}
                        >
                          <Text style={styles.smallActionText}>Mark</Text>
                        </PressableScale>
                        <PressableScale
                          style={styles.smallDeleteChip}
                          onPress={() => handleDeleteCheckpoint(idx)}
                        >
                          <Text style={styles.smallDeleteText}>Remove</Text>
                        </PressableScale>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}

          {/* DAILY SCHEDULE */}
          <View style={styles.scheduleSection}>
            <Text style={styles.sectionLabel}>DAILY SCHEDULE</Text>
            <Text style={styles.scheduleDesc}>
              Set your scheduled departure time (24-hour format). Automated reminders run 15m, 10m, and 5m prior.
            </Text>
            <View style={styles.scheduleInputRow}>
              <TextInput
                style={[styles.input, styles.timeInput]}
                placeholder="08:30"
                placeholderTextColor={COLORS.textSubtle}
                value={dailyStartTime}
                onChangeText={setDailyStartTime}
                maxLength={5}
              />
              <PressableScale
                style={styles.saveTimeBtn}
                onPress={handleSaveStartTime}
                disabled={isLoading}
              >
                <Text style={styles.saveTimeBtnText}>Save Time</Text>
              </PressableScale>
            </View>
          </View>
        </ScrollView>
      )}

      <ProfileModal
        visible={isProfileModalVisible}
        onClose={() => setIsProfileModalVisible(false)}
        user={user}
        routeName={bus?.name || bus?.registrationNo}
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
    borderColor: COLORS.secondaryBorder,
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
  userName: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  roleMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  roleLabel: {
    color: COLORS.secondary,
    fontSize: 10,
    fontFamily: FONTS.mono,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  dotSep: {
    color: COLORS.textDim,
    marginHorizontal: 6,
  },
  regText: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontFamily: FONTS.mono,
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
  gpsBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  gpsCoordGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  gpsDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  gpsText: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontFamily: FONTS.mono,
  },
  gpsAccText: {
    fontSize: 11,
    fontFamily: FONTS.mono,
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.xl,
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
  tripPanel: {
    paddingBottom: SPACING.xl,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    marginBottom: SPACING.xl,
  },
  tripStateBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.xs,
    borderWidth: 1,
  },
  tripBadgeActive: {
    backgroundColor: COLORS.secondaryMuted,
    borderColor: COLORS.secondaryBorder,
  },
  tripBadgeIdle: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
  },
  tripStateBadgeText: {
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
  busMeta: {
    color: COLORS.textMuted,
    fontSize: 13,
    marginTop: 3,
    marginBottom: SPACING.lg,
  },
  tripCta: {
    height: 48,
    borderRadius: RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  startTripCta: {
    backgroundColor: COLORS.ctaBg,
  },
  endTripCta: {
    backgroundColor: COLORS.errorMuted,
    borderWidth: 1,
    borderColor: COLORS.errorBorder,
  },
  tripCtaText: {
    color: COLORS.error,
    fontSize: 15,
    fontWeight: '600',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  manualBtn: {
    marginTop: SPACING.sm,
    height: 42,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.secondaryMuted,
    borderWidth: 1,
    borderColor: COLORS.secondaryBorder,
    justifyContent: 'center',
    alignItems: 'center',
  },
  manualBtnText: {
    color: COLORS.secondary,
    fontSize: 13,
    fontWeight: '600',
  },
  sectionBlock: {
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
  },
  setupTag: {
    backgroundColor: COLORS.accentMuted,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.xs,
  },
  setupTagText: {
    color: COLORS.accent,
    fontSize: 10,
    fontFamily: FONTS.mono,
    fontWeight: '700',
  },
  proximityBox: {
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.secondaryMuted,
    borderWidth: 1,
    borderColor: COLORS.secondaryBorder,
  },
  proximityTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '600',
  },
  proximityMeters: {
    color: COLORS.secondary,
    fontSize: 14,
    fontFamily: FONTS.mono,
    fontWeight: '700',
  },
  proximityHint: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 4,
  },
  idleNotice: {
    marginTop: SPACING.md,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  idleNoticeText: {
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 17,
  },
  setupCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  setupCardTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  setupCardDesc: {
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 18,
    marginBottom: SPACING.lg,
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
  markStopBtn: {
    marginTop: SPACING.md,
    height: 44,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.ctaBg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  markStopBtnText: {
    color: COLORS.ctaText,
    fontSize: 14,
    fontWeight: '600',
  },
  setupActionRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  finalizeBtn: {
    flex: 1,
    height: 40,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.secondaryMuted,
    borderWidth: 1,
    borderColor: COLORS.secondaryBorder,
    justifyContent: 'center',
    alignItems: 'center',
  },
  finalizeBtnText: {
    color: COLORS.secondary,
    fontSize: 13,
    fontWeight: '600',
  },
  clearStopsBtn: {
    paddingHorizontal: SPACING.lg,
    height: 40,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.errorMuted,
    borderWidth: 1,
    borderColor: COLORS.errorBorder,
    justifyContent: 'center',
    alignItems: 'center',
  },
  clearStopsBtnText: {
    color: COLORS.error,
    fontSize: 13,
    fontWeight: '600',
  },
  savedStopsWrap: {
    marginTop: SPACING.xl,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.md,
  },
  savedStopsHeader: {
    color: COLORS.textDim,
    fontSize: 10,
    fontFamily: FONTS.mono,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: SPACING.sm,
  },
  savedStopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  savedStopName: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '500',
  },
  savedStopCoord: {
    color: COLORS.secondary,
    fontSize: 11,
    marginTop: 2,
  },
  savedStopActions: {
    flexDirection: 'row',
    gap: SPACING.xs,
  },
  smallActionChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADIUS.xs,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  smallActionText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '600',
  },
  smallDeleteChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADIUS.xs,
    backgroundColor: COLORS.errorMuted,
    borderWidth: 1,
    borderColor: COLORS.errorBorder,
  },
  smallDeleteText: {
    color: COLORS.error,
    fontSize: 11,
    fontWeight: '600',
  },
  scheduleSection: {
    marginBottom: SPACING.md,
  },
  scheduleDesc: {
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: SPACING.sm,
    marginBottom: SPACING.md,
  },
  scheduleInputRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  timeInput: {
    flex: 1,
    fontFamily: FONTS.mono,
  },
  saveTimeBtn: {
    paddingHorizontal: SPACING.xl,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveTimeBtnText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '600',
  },
});

export default DriverDashboard;
