import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Dimensions
} from 'react-native';
import { COLORS } from '../theme/colors';

const { width } = Dimensions.get('window');

const ProfileModal = ({ visible, onClose, user, routeName, onLogout }) => {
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
          }
        }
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

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'driver':
        return COLORS.secondary;
      case 'coordinator':
        return COLORS.accent;
      case 'admin':
        return COLORS.error;
      default:
        return COLORS.primary;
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

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          {/* Header */}
          <View style={styles.headerRow}>
            <Text style={styles.modalTitle}>User Profile</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeIcon}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {/* Avatar & Main Info */}
            <View style={styles.avatarSection}>
              <View style={[styles.avatarCircle, { borderColor: getRoleBadgeColor(user?.role) }]}>
                <Text style={styles.avatarInitials}>{initials}</Text>
              </View>
              <Text style={styles.userName}>{user?.name}</Text>
              <View style={[styles.roleBadge, { backgroundColor: `${getRoleBadgeColor(user?.role)}22` }]}>
                <Text style={[styles.roleText, { color: getRoleBadgeColor(user?.role) }]}>
                  {getRoleLabel(user?.role)}
                </Text>
              </View>
            </View>

            {/* Profile Fields */}
            <View style={styles.detailsCard}>
              <View style={styles.fieldRow}>
                <Text style={styles.fieldLabel}>Email Address</Text>
                <Text style={styles.fieldValue}>{user?.email || 'N/A'}</Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.fieldRow}>
                <Text style={styles.fieldLabel}>Phone Number</Text>
                <Text style={styles.fieldValue}>{user?.phone || 'N/A'}</Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.fieldRow}>
                <Text style={styles.fieldLabel}>Assigned Route</Text>
                <Text style={styles.fieldValueHighlight}>
                  {routeName || user?.assignedRoute?.name || 'Assigned to institution route'}
                </Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.fieldRow}>
                <Text style={styles.fieldLabel}>Approval Status</Text>
                <View style={styles.statusBadge}>
                  <Text style={styles.statusText}>✅ Approved & Verified</Text>
                </View>
              </View>
            </View>

            {/* Sign Out Button */}
            <TouchableOpacity
              style={styles.signOutButton}
              onPress={handleSignOutPress}
              activeOpacity={0.85}
            >
              <Text style={styles.signOutIcon}>🚪</Text>
              <Text style={styles.signOutButtonText}>Sign Out of Refleeto</Text>
            </TouchableOpacity>

            <Text style={styles.footerNotice}>
              Refleeto v1.0 • Connected to Live Shuttle Dispatch
            </Text>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '85%',
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    overflow: 'hidden',
    padding: 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  modalTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: 'bold',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeIcon: {
    color: COLORS.textDim,
    fontSize: 16,
    fontWeight: 'bold',
  },
  scrollContent: {
    paddingBottom: 10,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  avatarCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    marginBottom: 10,
  },
  avatarInitials: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: 'bold',
  },
  userName: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 6,
    textAlign: 'center',
  },
  roleBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  roleText: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  detailsCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  fieldRow: {
    marginVertical: 4,
  },
  fieldLabel: {
    color: COLORS.textDim,
    fontSize: 12,
    marginBottom: 3,
    fontWeight: '600',
  },
  fieldValue: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '500',
  },
  fieldValueHighlight: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    marginVertical: 10,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusText: {
    color: COLORS.success,
    fontSize: 12,
    fontWeight: '700',
  },
  signOutButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderColor: COLORS.error,
    borderWidth: 1,
    paddingVertical: 14,
    borderRadius: 14,
    marginBottom: 12,
  },
  signOutIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  signOutButtonText: {
    color: COLORS.error,
    fontWeight: 'bold',
    fontSize: 15,
  },
  footerNotice: {
    textAlign: 'center',
    color: COLORS.textDim,
    fontSize: 11,
    marginTop: 6,
  },
});

export default ProfileModal;

