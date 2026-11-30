import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { COLORS, RADIUS } from '../theme/colors';

/**
 * Skeleton Loader Component
 * Smooth pulsing placeholder to replace generic spinners.
 */
export const Skeleton = ({ width, height, borderRadius = RADIUS.sm, style }) => {
  const opacityAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacityAnim, {
          toValue: 0.75,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();

    return () => pulse.stop();
  }, [opacityAnim]);

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          width: width,
          height: height,
          borderRadius: borderRadius,
          opacity: opacityAnim,
        },
        style,
      ]}
    />
  );
};

export const SkeletonDashboard = () => (
  <View style={styles.container}>
    <View style={styles.row}>
      <Skeleton width={44} height={44} borderRadius={22} />
      <View style={{ marginLeft: 12, flex: 1 }}>
        <Skeleton width="45%" height={16} borderRadius={4} style={{ marginBottom: 6 }} />
        <Skeleton width="70%" height={12} borderRadius={4} />
      </View>
      <Skeleton width={70} height={26} borderRadius={13} />
    </View>

    <Skeleton width="100%" height={140} borderRadius={RADIUS.lg} style={{ marginTop: 24 }} />
    <Skeleton width="100%" height={80} borderRadius={RADIUS.md} style={{ marginTop: 16 }} />
    <Skeleton width="100%" height={80} borderRadius={RADIUS.md} style={{ marginTop: 12 }} />
  </View>
);

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  container: {
    padding: 20,
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default Skeleton;
