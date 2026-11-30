import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { COLORS, RADIUS, SPACING } from '../theme/colors';

/**
 * Skeleton Loader
 * Pure React Native Animated pulsing placeholders for loading states.
 */
export const Skeleton = ({ width = '100%', height = 14, borderRadius = RADIUS.sm, style }) => {
  const opacity = useRef(new Animated.Value(0.32)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.72,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.32,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        styles.bone,
        { width, height, borderRadius, opacity },
        style,
      ]}
    />
  );
};

export const SkeletonDashboard = () => (
  <View style={styles.dashboardWrap}>
    <View style={styles.sectionBlock}>
      <View style={styles.rowBetween}>
        <Skeleton width={96} height={11} borderRadius={4} />
        <Skeleton width={68} height={20} borderRadius={RADIUS.full} />
      </View>
      <Skeleton width="62%" height={22} borderRadius={6} style={{ marginTop: 14 }} />
      <Skeleton width="42%" height={13} borderRadius={4} style={{ marginTop: 8 }} />

      <View style={styles.timelineStub}>
        {[0, 1, 2].map((item) => (
          <View key={item} style={styles.stopRow}>
            <Skeleton width={12} height={12} borderRadius={6} />
            <View style={{ marginLeft: 14, flex: 1 }}>
              <Skeleton width={item === 0 ? '55%' : '45%'} height={14} borderRadius={4} />
              <Skeleton width="30%" height={11} borderRadius={4} style={{ marginTop: 6 }} />
            </View>
          </View>
        ))}
      </View>
    </View>

    <View style={styles.twoCol}>
      <Skeleton width="48.5%" height={68} borderRadius={RADIUS.lg} />
      <Skeleton width="48.5%" height={68} borderRadius={RADIUS.lg} />
    </View>
  </View>
);

export const SkeletonList = ({ rows = 4 }) => (
  <View style={styles.listWrap}>
    {Array.from({ length: rows }).map((_, idx) => (
      <View key={idx} style={styles.listRow}>
        <Skeleton width={36} height={36} borderRadius={18} />
        <View style={{ marginLeft: 12, flex: 1 }}>
          <Skeleton width="48%" height={14} borderRadius={4} />
          <Skeleton width="68%" height={11} borderRadius={4} style={{ marginTop: 6 }} />
        </View>
        <Skeleton width={64} height={28} borderRadius={RADIUS.sm} />
      </View>
    ))}
  </View>
);

const styles = StyleSheet.create({
  bone: {
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
  },
  dashboardWrap: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.lg,
  },
  sectionBlock: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.xl,
    marginBottom: SPACING.lg,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timelineStub: {
    marginTop: SPACING.xxl,
    gap: SPACING.lg,
  },
  stopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  twoCol: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  listWrap: {
    gap: SPACING.sm,
    paddingVertical: SPACING.sm,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
});

export default Skeleton;
