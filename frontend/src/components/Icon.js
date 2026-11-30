import React from 'react';
import { View, StyleSheet } from 'react-native';
import { COLORS } from '../theme/colors';

/**
 * Pure React Native Geometric Icons
 * Zero external libraries, zero font loading, zero emojis.
 * Crisp 1.6px surgical strokes rendered natively via RN Views.
 */
export const Icon = ({ name, size = 18, color = COLORS.text, style }) => {
  const box = { width: size, height: size };

  switch (name) {
    case 'check':
      return (
        <View style={[styles.center, box, style]}>
          <View
            style={{
              width: size * 0.56,
              height: size * 0.32,
              borderLeftWidth: 1.8,
              borderBottomWidth: 1.8,
              borderColor: color,
              transform: [{ rotate: '-45deg' }, { translateY: -size * 0.06 }],
            }}
          />
        </View>
      );

    case 'close':
      return (
        <View style={[styles.center, box, style]}>
          <View
            style={{
              position: 'absolute',
              width: size * 0.72,
              height: 1.7,
              backgroundColor: color,
              borderRadius: 1,
              transform: [{ rotate: '45deg' }],
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: size * 0.72,
              height: 1.7,
              backgroundColor: color,
              borderRadius: 1,
              transform: [{ rotate: '-45deg' }],
            }}
          />
        </View>
      );

    case 'chevronRight':
      return (
        <View style={[styles.center, box, style]}>
          <View
            style={{
              width: size * 0.42,
              height: size * 0.42,
              borderTopWidth: 1.7,
              borderRightWidth: 1.7,
              borderColor: color,
              transform: [{ rotate: '45deg' }, { translateX: -1 }],
            }}
          />
        </View>
      );

    case 'arrowLeft':
      return (
        <View style={[styles.center, box, style]}>
          <View
            style={{
              width: size * 0.68,
              height: 1.7,
              backgroundColor: color,
              borderRadius: 1,
            }}
          />
          <View
            style={{
              position: 'absolute',
              left: size * 0.18,
              width: size * 0.38,
              height: size * 0.38,
              borderLeftWidth: 1.7,
              borderBottomWidth: 1.7,
              borderColor: color,
              transform: [{ rotate: '45deg' }],
            }}
          />
        </View>
      );

    case 'plus':
      return (
        <View style={[styles.center, box, style]}>
          <View style={{ position: 'absolute', width: size * 0.68, height: 1.7, backgroundColor: color, borderRadius: 1 }} />
          <View style={{ position: 'absolute', width: 1.7, height: size * 0.68, backgroundColor: color, borderRadius: 1 }} />
        </View>
      );

    case 'pin':
      return (
        <View style={[styles.center, box, style]}>
          <View
            style={{
              width: size * 0.72,
              height: size * 0.72,
              borderRadius: size * 0.36,
              borderWidth: 1.7,
              borderColor: color,
              borderBottomRightRadius: 2,
              transform: [{ rotate: '45deg' }, { translateY: -1 }],
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <View
              style={{
                width: size * 0.24,
                height: size * 0.24,
                borderRadius: size * 0.12,
                backgroundColor: color,
              }}
            />
          </View>
        </View>
      );

    case 'bus':
      return (
        <View style={[styles.center, box, style]}>
          <View
            style={{
              width: size * 0.78,
              height: size * 0.74,
              borderRadius: 3.5,
              borderWidth: 1.6,
              borderColor: color,
              justifyContent: 'space-between',
              paddingVertical: 2,
              paddingHorizontal: 2,
            }}
          >
            <View style={{ height: size * 0.24, borderBottomWidth: 1.4, borderBottomColor: color }} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 1 }}>
              <View style={{ width: 2.5, height: 2.5, borderRadius: 1.5, backgroundColor: color }} />
              <View style={{ width: 2.5, height: 2.5, borderRadius: 1.5, backgroundColor: color }} />
            </View>
          </View>
        </View>
      );

    case 'compass':
      return (
        <View style={[styles.center, box, style]}>
          <View
            style={{
              width: size * 0.82,
              height: size * 0.82,
              borderRadius: size * 0.41,
              borderWidth: 1.6,
              borderColor: color,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <View
              style={{
                width: size * 0.28,
                height: size * 0.28,
                borderRadius: size * 0.14,
                backgroundColor: color,
              }}
            />
          </View>
        </View>
      );

    case 'layers':
      return (
        <View style={[styles.center, box, { gap: 3 }, style]}>
          <View style={{ width: size * 0.76, height: 1.7, backgroundColor: color, borderRadius: 1 }} />
          <View style={{ width: size * 0.56, height: 1.7, backgroundColor: color, borderRadius: 1, alignSelf: 'flex-start', marginLeft: size * 0.12 }} />
          <View style={{ width: size * 0.76, height: 1.7, backgroundColor: color, borderRadius: 1 }} />
        </View>
      );

    case 'sliders':
      return (
        <View style={[styles.center, box, { gap: 4 }, style]}>
          <View style={{ width: size * 0.78, height: 1.6, backgroundColor: color, borderRadius: 1, justifyContent: 'center' }}>
            <View style={{ width: 4.5, height: 4.5, borderRadius: 2.5, backgroundColor: color, marginLeft: size * 0.16 }} />
          </View>
          <View style={{ width: size * 0.78, height: 1.6, backgroundColor: color, borderRadius: 1, justifyContent: 'center' }}>
            <View style={{ width: 4.5, height: 4.5, borderRadius: 2.5, backgroundColor: color, marginLeft: size * 0.46 }} />
          </View>
        </View>
      );

    case 'user':
      return (
        <View style={[styles.center, box, style]}>
          <View
            style={{
              width: size * 0.36,
              height: size * 0.36,
              borderRadius: size * 0.18,
              borderWidth: 1.6,
              borderColor: color,
              marginBottom: 2,
            }}
          />
          <View
            style={{
              width: size * 0.68,
              height: size * 0.3,
              borderTopLeftRadius: size * 0.34,
              borderTopRightRadius: size * 0.34,
              borderWidth: 1.6,
              borderBottomWidth: 0,
              borderColor: color,
            }}
          />
        </View>
      );

    case 'bell':
      return (
        <View style={[styles.center, box, style]}>
          <View
            style={{
              width: size * 0.64,
              height: size * 0.56,
              borderTopLeftRadius: size * 0.32,
              borderTopRightRadius: size * 0.32,
              borderWidth: 1.6,
              borderColor: color,
            }}
          />
          <View style={{ width: size * 0.78, height: 1.6, backgroundColor: color, borderRadius: 1 }} />
          <View style={{ width: size * 0.22, height: 2, backgroundColor: color, borderRadius: 1, marginTop: 1.5 }} />
        </View>
      );

    case 'phone':
      return (
        <View style={[styles.center, box, style]}>
          <View
            style={{
              width: size * 0.54,
              height: size * 0.78,
              borderRadius: 3,
              borderWidth: 1.6,
              borderColor: color,
              justifyContent: 'flex-end',
              alignItems: 'center',
              paddingBottom: 2,
            }}
          >
            <View style={{ width: 3, height: 1.5, borderRadius: 1, backgroundColor: color }} />
          </View>
        </View>
      );

    case 'logout':
      return (
        <View style={[styles.center, box, { flexDirection: 'row' }, style]}>
          <View
            style={{
              width: size * 0.38,
              height: size * 0.72,
              borderLeftWidth: 1.7,
              borderTopWidth: 1.7,
              borderBottomWidth: 1.7,
              borderTopLeftRadius: 3,
              borderBottomLeftRadius: 3,
              borderColor: color,
            }}
          />
          <View style={{ width: size * 0.44, height: 1.7, backgroundColor: color, marginLeft: -2 }} />
          <View
            style={{
              width: size * 0.28,
              height: size * 0.28,
              borderTopWidth: 1.7,
              borderRightWidth: 1.7,
              borderColor: color,
              transform: [{ rotate: '45deg' }],
              marginLeft: -size * 0.22,
            }}
          />
        </View>
      );

    default:
      return <View style={[box, style]} />;
  }
};

const styles = StyleSheet.create({
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default Icon;
