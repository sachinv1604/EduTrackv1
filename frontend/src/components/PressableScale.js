import React from 'react';
import { Pressable, StyleSheet } from 'react-native';

/**
 * PressableScale
 * Micro-scale and opacity transition for modern tactile feedback.
 * Conforms to Linear / Apple HIG guidelines.
 */
export const PressableScale = ({
  children,
  onPress,
  style,
  disabled = false,
  activeScale = 0.97,
  activeOpacity = 0.82,
  ...props
}) => {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        typeof style === 'function' ? style({ pressed }) : style,
        pressed && !disabled && {
          transform: [{ scale: activeScale }],
          opacity: activeOpacity,
        },
        disabled && styles.disabled,
      ]}
      {...props}
    >
      {typeof children === 'function' ? children : children}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    // smooth layout default
  },
  disabled: {
    opacity: 0.45,
  },
});

export default PressableScale;
