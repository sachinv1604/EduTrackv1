import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, RADIUS, SPACING } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import authService from '../services/authService';
import PressableScale from '../components/PressableScale';
import Icon from '../components/Icon';
import { Skeleton } from '../components/Skeleton';

const LoginScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [focusedField, setFocusedField] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showServerWakingUp, setShowServerWakingUp] = useState(false);

  // Withdraw Request Modal State
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawEmail, setWithdrawEmail] = useState('');
  const [withdrawPassword, setWithdrawPassword] = useState('');
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  const openWithdrawModal = (prefillEmail = '') => {
    setWithdrawEmail(prefillEmail || email || '');
    setWithdrawPassword('');
    setShowWithdrawModal(true);
  };

  const handleWithdrawRequest = async () => {
    if (!withdrawEmail || !withdrawPassword) {
      Alert.alert(
        'Required Fields',
        'Please enter both your registered email and password to verify your identity.'
      );
      return;
    }

    Alert.alert(
      'Withdraw Request',
      'Are you sure you want to cancel and withdraw your pending registration request? Your pending submission will be deleted, allowing you to register again with corrected details.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Withdraw',
          style: 'destructive',
          onPress: async () => {
            setIsWithdrawing(true);
            try {
              const res = await authService.withdrawRequest(withdrawEmail.trim(), withdrawPassword);
              setShowWithdrawModal(false);
              setWithdrawEmail('');
              setWithdrawPassword('');
              Alert.alert(
                'Request Withdrawn',
                res.message || 'Your registration request has been successfully cancelled.'
              );
            } catch (err) {
              Alert.alert('Withdrawal Failed', err.toString());
            } finally {
              setIsWithdrawing(false);
            }
          },
        },
      ]
    );
  };

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Missing Details', 'Please enter both your email address and password.');
      return;
    }

    setIsLoading(true);
    setShowServerWakingUp(false);

    const wakingUpTimer = setTimeout(() => {
      setShowServerWakingUp(true);
    }, 3000);

    try {
      const data = await authService.login(email.trim(), password);
      clearTimeout(wakingUpTimer);
      const { token, ...userData } = data;
      await login(token, userData);
    } catch (error) {
      clearTimeout(wakingUpTimer);
      const errorStr = error ? error.toString() : '';

      if (
        errorStr.includes('timeout') ||
        errorStr.includes('Network Error') ||
        errorStr.includes('aborted') ||
        errorStr.includes('ECONNABORTED')
      ) {
        Alert.alert(
          'Server Waking Up',
          'The server is waking up from standby. Please wait 10-15 seconds and try again.'
        );
      } else if (errorStr.includes('approval')) {
        Alert.alert(
          'Access Pending',
          'Your registration is awaiting approval from your Coordinator or Admin.',
          [
            { text: 'OK' },
            {
              text: 'Withdraw Request',
              style: 'destructive',
              onPress: () => openWithdrawModal(email),
            },
          ]
        );
      } else {
        Alert.alert('Login Failed', errorStr || 'An unexpected error occurred.');
      }
    } finally {
      clearTimeout(wakingUpTimer);
      setIsLoading(false);
      setShowServerWakingUp(false);
    }
  };

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: Math.max(insets.top, 20),
          paddingBottom: Math.max(insets.bottom, 20),
        },
      ]}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Brand Header */}
          <View style={styles.brandBlock}>
            <View style={styles.brandMarkRow}>
              <View style={styles.brandPinBadge}>
                <Icon name="pin" size={16} color={COLORS.accent} />
              </View>
              <Text style={styles.brandName}>Refleeto</Text>
            </View>
            <Text style={styles.headline}>Sign in to continue</Text>
            <Text style={styles.subheadline}>
              Real-time campus bus tracking and route coordination.
            </Text>
          </View>

          {/* Form */}
          <View style={styles.formBlock}>
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Email address</Text>
              <TextInput
                placeholder="aarav.sharma@college.edu"
                placeholderTextColor={COLORS.textSubtle}
                style={[
                  styles.input,
                  focusedField === 'email' && styles.inputFocused,
                ]}
                value={email}
                onChangeText={setEmail}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>

            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>Password</Text>
                <PressableScale
                  onPress={() => navigation.navigate('ForgotPassword')}
                  hitSlop={8}
                >
                  <Text style={styles.forgotLink}>Forgot password?</Text>
                </PressableScale>
              </View>
              <TextInput
                placeholder="Enter your password"
                placeholderTextColor={COLORS.textSubtle}
                secureTextEntry
                style={[
                  styles.input,
                  focusedField === 'password' && styles.inputFocused,
                ]}
                value={password}
                onChangeText={setPassword}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
              />
            </View>

            <PressableScale
              style={styles.primaryBtn}
              onPress={handleLogin}
              disabled={isLoading}
            >
              {isLoading ? (
                <View style={styles.loadingRow}>
                  <Skeleton width={16} height={16} borderRadius={8} style={{ backgroundColor: 'rgba(9,9,11,0.35)' }} />
                  <Text style={styles.primaryBtnText}>Signing in...</Text>
                </View>
              ) : (
                <Text style={styles.primaryBtnText}>Sign In</Text>
              )}
            </PressableScale>

            {isLoading && showServerWakingUp && (
              <Text style={styles.wakingText}>
                Connecting to server — waking from standby (may take up to 30s)
              </Text>
            )}
          </View>

          {/* Footer Links */}
          <View style={styles.footerBlock}>
            <PressableScale
              style={styles.secondaryAction}
              onPress={() => navigation.navigate('Register')}
            >
              <Text style={styles.registerPrompt}>
                New to Refleeto?{' '}
                <Text style={styles.registerAccent}>Create an account</Text>
              </Text>
            </PressableScale>

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
            </View>

            <PressableScale
              style={styles.withdrawTrigger}
              onPress={() => openWithdrawModal(email)}
            >
              <Text style={styles.withdrawTriggerText}>
                Withdraw a pending registration request
              </Text>
              <Icon name="chevronRight" size={14} color={COLORS.accent} />
            </PressableScale>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* WITHDRAW REQUEST MODAL */}
      <Modal
        visible={showWithdrawModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowWithdrawModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={[
            styles.modalOverlay,
            {
              paddingTop: Math.max(insets.top, 20),
              paddingBottom: Math.max(insets.bottom, 20),
            },
          ]}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Withdraw Registration</Text>
              <PressableScale
                onPress={() => setShowWithdrawModal(false)}
                style={styles.modalCloseBtn}
                hitSlop={8}
              >
                <Icon name="close" size={14} color={COLORS.textMuted} />
              </PressableScale>
            </View>

            <Text style={styles.modalDesc}>
              Entered incorrect details or picked the wrong route? Verify your credentials below to cancel your pending request so you can register again.
            </Text>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Registered Email</Text>
              <TextInput
                placeholder="aarav.sharma@college.edu"
                placeholderTextColor={COLORS.textSubtle}
                style={styles.input}
                value={withdrawEmail}
                onChangeText={setWithdrawEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                placeholder="Your registration password"
                placeholderTextColor={COLORS.textSubtle}
                secureTextEntry
                style={styles.input}
                value={withdrawPassword}
                onChangeText={setWithdrawPassword}
              />
            </View>

            <PressableScale
              style={styles.withdrawConfirmBtn}
              onPress={handleWithdrawRequest}
              disabled={isWithdrawing}
            >
              <Text style={styles.withdrawConfirmText}>
                {isWithdrawing ? 'Withdrawing request...' : 'Cancel & Withdraw Request'}
              </Text>
            </PressableScale>

            <PressableScale
              style={styles.modalCancelBtn}
              onPress={() => setShowWithdrawModal(false)}
            >
              <Text style={styles.modalCancelText}>Keep Request</Text>
            </PressableScale>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: SPACING.xxl,
    paddingVertical: SPACING.xl,
  },
  brandBlock: {
    marginBottom: SPACING.xxxl,
  },
  brandMarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  brandPinBadge: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.accentMuted,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  brandName: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  headline: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.7,
    marginBottom: 6,
  },
  subheadline: {
    color: COLORS.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  formBlock: {
    marginBottom: SPACING.xxl,
  },
  fieldGroup: {
    marginBottom: SPACING.lg,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  label: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '500',
    marginBottom: SPACING.sm,
  },
  forgotLink: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '500',
    marginBottom: SPACING.sm,
  },
  input: {
    backgroundColor: COLORS.surfaceInput,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 13,
    color: COLORS.text,
    fontSize: 15,
  },
  inputFocused: {
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surfaceElevated,
  },
  primaryBtn: {
    backgroundColor: COLORS.ctaBg,
    height: 48,
    borderRadius: RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  primaryBtnText: {
    color: COLORS.ctaText,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  wakingText: {
    color: COLORS.secondary,
    fontSize: 12,
    textAlign: 'center',
    marginTop: SPACING.md,
    lineHeight: 17,
  },
  footerBlock: {
    marginTop: SPACING.xs,
  },
  secondaryAction: {
    paddingVertical: SPACING.sm,
    alignItems: 'center',
  },
  registerPrompt: {
    color: COLORS.textMuted,
    fontSize: 14,
  },
  registerAccent: {
    color: COLORS.text,
    fontWeight: '600',
  },
  dividerRow: {
    marginVertical: SPACING.lg,
  },
  dividerLine: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  withdrawTrigger: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  withdrawTriggerText: {
    color: COLORS.accent,
    fontSize: 13,
    fontWeight: '500',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    padding: SPACING.xl,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  modalTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  modalCloseBtn: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalDesc: {
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: SPACING.lg,
  },
  withdrawConfirmBtn: {
    backgroundColor: COLORS.errorMuted,
    borderWidth: 1,
    borderColor: COLORS.errorBorder,
    paddingVertical: 13,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    marginTop: SPACING.xs,
    marginBottom: SPACING.sm,
  },
  withdrawConfirmText: {
    color: COLORS.error,
    fontSize: 14,
    fontWeight: '600',
  },
  modalCancelBtn: {
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  modalCancelText: {
    color: COLORS.textDim,
    fontSize: 13,
    fontWeight: '500',
  },
});

export default LoginScreen;
