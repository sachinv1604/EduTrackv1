import React from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FONTS, RADIUS, SPACING } from '../theme/colors';
import PressableScale from './PressableScale';
import Icon from './Icon';

const ProfileModal = ({ visible, onClose, user, routeName, onLogout }) => {
  const insets = useSafeAreaInsets();

  if (!user) return null;

  const handleSignOutPress = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out? This will disconnect your active session and unsubscribe your device from live route tracking notifications until you log in again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Allow',
          style: 'destructive',
          onPress: async () => {
            onClose();
            if (onLogout) {
              await onLogout();
            }
          },
        },
      ]
    );
  };

  const getRoleLabel = (role) => {
    switch (role) {
      case 'student':
        return 'Student Passenger';
      case 'driver':
        return 'Assigned Driver';
      case 'coordinator':
        return 'Route Coordinator';
      case 'admin':
        return 'System Administrator';
      default:
        return 'User';
    }
  };

  const getRoleAccent = (role) => {
    switch (role) {
      case 'driver':
        return { color: COLORS.secondary, bg: COLORS.secondaryMuted, border: COLORS.secondaryBorder };
      case 'coordinator':
        return { color: COLORS.accent, bg: COLORS.accentMuted, border: COLORS.accentBorder };
      case 'admin':
        return { color: COLORS.primary, bg: COLORS.primaryMuted, border: COLORS.primaryBorder };
      default:
        return { color: COLORS.secondary, bg: COLORS.secondaryMuted, border: COLORS.secondaryBorder };
    }
  };

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'U';

  const roleAccent = getRoleAccent(user?.role);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.overlay,
          {
            paddingTop: Math.max(insets?.top || 0, 20),
            paddingBottom: Math.max(insets?.bottom || 0, 20),
          },
        ]}
      >
        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.headerRow}>
            <Text style={styles.headerTitle}>Account Profile</Text>
            <PressableScale onPress={onClose} style={styles.closeBtn} hitSlop={8}>
              <Icon name="close" size={14} color={COLORS.textMuted} />
            </PressableScale>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollBody}>
            {/* Identity Row */}
            <View style={styles.identitySection}>
              <View style={[styles.avatar, { borderColor: roleAccent.border }]}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>
              <View style={styles.identityText}>
                <Text style={styles.userName} numberOfLines={1}>{user?.name}</Text>
                <View
                  style={[
                    styles.rolePill,
                    { backgroundColor: roleAccent.bg, borderColor: roleAccent.border },
                  ]}
                >
                  <Text style={[styles.rolePillText, { color: roleAccent.color }]}>
                    {getRoleLabel(user?.role)}
                  </Text>
                </View>
              </View>
            </View>

            {/* Hairline Detail Rows */}
            <View style={styles.fieldList}>
              <View style={styles.fieldRow}>
                <Text style={styles.fieldLabel}>Email</Text>
                <Text style={styles.fieldValue} numberOfLines={1}>
                  {user?.email || 'Not provided'}
                </Text>
              </View>

              <View style={styles.fieldRow}>
                <Text style={styles.fieldLabel}>Phone</Text>
                <Text style={[styles.fieldValue, styles.monoText]}>
                  {user?.phone || 'Not provided'}
                </Text>
              </View>

              <View style={styles.fieldRow}>
                <Text style={styles.fieldLabel}>Route</Text>
                <Text style={styles.fieldValueHighlight} numberOfLines={1}>
                  {routeName || user?.assignedRoute?.name || 'Institution Route'}
                </Text>
              </View>

              <View style={[styles.fieldRow, { borderBottomWidth: 0 }]}>
                <Text style={styles.fieldLabel}>Status</Text>
                <View style={styles.verifiedTag}>
                  <Icon name="check" size={11} color={COLORS.secondary} />
                  <Text style={styles.verifiedTagText}>Approved & Verified</Text>
                </View>
              </View>
            </View>

            {/* Sign Out */}
            <PressableScale style={styles.signOutBtn} onPress={handleSignOutPress}>
              <Icon name="logout" size={15} color={COLORS.error} />
              <Text style={styles.signOutText}>Sign Out of Refleeto</Text>
            </PressableScale>

            <Text style={styles.footerText}>Refleeto v1.0 · Live Transit Platform</Text>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  sheet: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '88%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    padding: SPACING.xl,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollBody: {
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.xs,
  },
  identitySection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  avatarText: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '700',
  },
  identityText: {
    flex: 1,
  },
  userName: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  rolePill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.xs,
    borderWidth: 1,
  },
  rolePillText: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  fieldList: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.xl,
  },
  fieldRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
    gap: SPACING.md,
  },
  fieldLabel: {
    color: COLORS.textDim,
    fontSize: 13,
    fontWeight: '500',
  },
  fieldValue: {
    flex: 1,
    textAlign: 'right',
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '500',
  },
  monoText: {
    fontFamily: FONTS.mono,
    fontSize: 12,
  },
  fieldValueHighlight: {
    flex: 1,
    textAlign: 'right',
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '600',
  },
  verifiedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.secondaryMuted,
    borderWidth: 1,
    borderColor: COLORS.secondaryBorder,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.xs,
  },
  verifiedTagText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '600',
  },
  signOutBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.errorMuted,
    borderWidth: 1,
    borderColor: COLORS.errorBorder,
    paddingVertical: 13,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.md,
  },
  signOutText: {
    color: COLORS.error,
    fontSize: 14,
    fontWeight: '600',
  },
  footerText: {
    textAlign: 'center',
    color: COLORS.textDim,
    fontSize: 11,
  },
});

export default ProfileModal;
