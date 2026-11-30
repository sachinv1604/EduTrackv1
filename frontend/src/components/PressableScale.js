import React from 'react';
import { Pressable, StyleSheet } from 'react-native';

/**
 * PressableScale
 * Pure React Native tactile button wrapper with micro-scale & opacity feedback.
 * Zero external libraries.
 */
export const PressableScale = ({
  children,
  onPress,
  style,
  disabled = false,
  scaleTo = 0.98,
  activeOpacity = 0.76,
  hitSlop,
  ...rest
}) => {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={hitSlop}
      style={({ pressed }) => [
        typeof style === 'function' ? style({ pressed }) : style,
        pressed && !disabled && {
          opacity: activeOpacity,
          transform: [{ scale: scaleTo }],
        },
        disabled && styles.disabled,
      ]}
      {...rest}
    >
      {children}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  disabled: {
    opacity: 0.45,
  },
});

export default PressableScale;
