import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { COLORS, FONTS, RADIUS, SPACING } from '../theme/colors';
import Icon from './Icon';

const CheckpointProgressBar = ({
  checkpoints,
  currentCheckpointIndex,
  arrivedAtCheckpoint,
  nextCheckpointETA,
  isActive,
}) => {
  const pulseAnim = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    if (!isActive) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.35,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isActive, pulseAnim]);

  if (!checkpoints || checkpoints.length === 0) {
    return (
      <View style={styles.emptyWrap}>
        <Text style={styles.emptyTitle}>No route stops configured</Text>
        <Text style={styles.emptySub}>Stops will appear here once calibrated by the driver.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {checkpoints.map((checkpoint, index) => {
        const isPassed = index < currentCheckpointIndex;
        const isCurrent = index === currentCheckpointIndex;

        let status = 'upcoming';
        if (isPassed) status = 'passed';
        else if (isCurrent) status = arrivedAtCheckpoint ? 'at' : 'heading';

        const isLastStop = index === checkpoints.length - 1;
        const isTripDone = isLastStop && (status === 'at' || (isPassed && !isActive));

        const statusLabel = isTripDone
          ? 'Destination reached'
          : status === 'passed'
          ? 'Departed'
          : status === 'at'
          ? 'Bus is at this stop'
          : status === 'heading'
          ? nextCheckpointETA
            ? `Approaching · ${nextCheckpointETA} min away`
            : 'Next stop on route'
          : 'Upcoming stop';

        return (
          <View key={index} style={styles.row}>
            {/* Transit Rail & Node */}
            <View style={styles.railCol}>
              <View style={styles.nodeBox}>
                {(status === 'at' || (status === 'heading' && isActive)) && (
                  <Animated.View
                    style={[
                      styles.halo,
                      status === 'heading' && styles.haloHeading,
                      { opacity: pulseAnim },
                    ]}
                  />
                )}
                <View
                  style={[
                    styles.dot,
                    status === 'passed' && styles.dotPassed,
                    status === 'at' && styles.dotAt,
                    status === 'heading' && styles.dotHeading,
                  ]}
                >
                  {status === 'passed' && <Icon name="check" size={9} color={COLORS.background} />}
                </View>
              </View>

              {!isLastStop && (
                <View style={[styles.line, status === 'passed' && styles.linePassed]} />
              )}
            </View>

            {/* Stop Details */}
            <View style={[styles.labelCol, isLastStop && { paddingBottom: 4 }]}>
              <View style={styles.titleRow}>
                <Text
                  style={[
                    styles.stopName,
                    (status === 'at' || status === 'heading') && styles.stopNameActive,
                    status === 'passed' && styles.stopNamePassed,
                  ]}
                  numberOfLines={1}
                >
                  {checkpoint.name}
                </Text>

                {status === 'at' && (
                  <View style={styles.hereTag}>
                    <Text style={styles.hereTagText}>AT STOP</Text>
                  </View>
                )}
                {status === 'heading' && nextCheckpointETA ? (
                  <View style={styles.etaTag}>
                    <Text style={styles.etaTagText}>{nextCheckpointETA} MIN</Text>
                  </View>
                ) : null}
              </View>

              <Text
                style={[
                  styles.statusSub,
                  status === 'at' && { color: COLORS.secondary },
                  status === 'heading' && { color: COLORS.textMuted },
                ]}
              >
                {statusLabel}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: SPACING.xs,
  },
  emptyWrap: {
    paddingVertical: SPACING.xl,
  },
  emptyTitle: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  emptySub: {
    color: COLORS.textDim,
    fontSize: 12,
    marginTop: 4,
    lineHeight: 18,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  railCol: {
    width: 26,
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  nodeBox: {
    width: 22,
    height: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  halo: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.secondaryMuted,
    borderWidth: 1,
    borderColor: COLORS.secondaryBorder,
  },
  haloHeading: {
    backgroundColor: COLORS.accentMuted,
    borderColor: COLORS.accentBorder,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dotPassed: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  dotAt: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.white,
    borderWidth: 2,
  },
  dotHeading: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.background,
    borderColor: COLORS.accent,
    borderWidth: 2,
  },
  line: {
    flex: 1,
    minHeight: 28,
    width: 1.5,
    backgroundColor: COLORS.border,
    marginVertical: 2,
  },
  linePassed: {
    backgroundColor: COLORS.secondary,
  },
  labelCol: {
    flex: 1,
    paddingBottom: SPACING.xl,
    justifyContent: 'flex-start',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  stopName: {
    flex: 1,
    color: COLORS.textMuted,
    fontSize: 15,
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  stopNameActive: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
  },
  stopNamePassed: {
    color: COLORS.textDim,
  },
  statusSub: {
    color: COLORS.textDim,
    fontSize: 12,
    marginTop: 2,
  },
  hereTag: {
    backgroundColor: COLORS.secondaryMuted,
    borderWidth: 1,
    borderColor: COLORS.secondaryBorder,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.xs,
  },
  hereTagText: {
    color: COLORS.secondary,
    fontSize: 10,
    fontFamily: FONTS.mono,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  etaTag: {
    backgroundColor: COLORS.accentMuted,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.xs,
  },
  etaTagText: {
    color: COLORS.accent,
    fontSize: 10,
    fontFamily: FONTS.mono,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
});

export default CheckpointProgressBar;
