import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FONTS, RADIUS, SPACING } from '../theme/colors';
import authService from '../services/authService';
import PressableScale from '../components/PressableScale';
import Icon from '../components/Icon';
import { Skeleton } from '../components/Skeleton';

const ForgotPasswordScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [focusedField, setFocusedField] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleRequestOtp = async () => {
    if (!email) {
      Alert.alert('Email Required', 'Please enter your registered email address.');
      return;
    }

    const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
    if (!emailRegex.test(email.trim())) {
      Alert.alert('Invalid Email', 'Please enter a valid email format.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await authService.forgotPassword(email.trim());
      Alert.alert(
        'Verification Code Sent',
        response.message || 'A 6-digit verification code has been sent to your email.'
      );
      setStep(2);
    } catch (error) {
      Alert.alert('Request Failed', error.toString());
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!otp || !newPassword || !confirmPassword) {
      Alert.alert('Missing Fields', 'Please fill in all verification and password fields.');
      return;
    }

    if (otp.trim().length !== 6) {
      Alert.alert('Invalid Code', 'The verification code must be exactly 6 digits.');
      return;
    }

    if (newPassword.length < 6) {
      Alert.alert('Weak Password', 'Your password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('Password Mismatch', 'Passwords do not match. Please verify.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await authService.resetPassword(
        email.trim(),
        otp.trim(),
        newPassword
      );
      Alert.alert(
        'Password Updated',
        response.message || 'Your password has been reset successfully.',
        [{ text: 'Sign In Now', onPress: () => navigation.navigate('Login') }]
      );
    } catch (error) {
      Alert.alert('Reset Failed', error.toString());
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: Math.max(insets.top, 16),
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
          {/* Back */}
          <PressableScale
            onPress={() => navigation.goBack()}
            style={styles.backBtn}
            hitSlop={8}
          >
            <Icon name="arrowLeft" size={15} color={COLORS.textMuted} />
            <Text style={styles.backBtnText}>Back to Sign In</Text>
          </PressableScale>

          {/* Step Indicator */}
          <View style={styles.stepPill}>
            <Text style={styles.stepPillText}>STEP {step} OF 2</Text>
          </View>

          <Text style={styles.title}>Account recovery</Text>
          <Text style={styles.subtitle}>
            {step === 1
              ? 'Enter your registered Refleeto email address to receive a 6-digit verification code.'
              : `Enter the 6-digit code sent to ${email.toLowerCase()} and choose a new password.`}
          </Text>

          {step === 1 ? (
            <View style={styles.form}>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Registered email</Text>
                <TextInput
                  placeholder="aarav.sharma@college.edu"
                  placeholderTextColor={COLORS.textSubtle}
                  style={[styles.input, focusedField === 'email' && styles.inputFocused]}
                  value={email}
                  onChangeText={setEmail}
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField(null)}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>

              <PressableScale
                style={styles.primaryBtn}
                onPress={handleRequestOtp}
                disabled={isLoading}
              >
                {isLoading ? (
                  <View style={styles.loadingRow}>
                    <Skeleton width={16} height={16} borderRadius={8} style={{ backgroundColor: 'rgba(9,9,11,0.35)' }} />
                    <Text style={styles.primaryBtnText}>Sending code...</Text>
                  </View>
                ) : (
                  <Text style={styles.primaryBtnText}>Send Verification Code</Text>
                )}
              </PressableScale>
            </View>
          ) : (
            <View style={styles.form}>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>6-digit verification code</Text>
                <TextInput
                  placeholder="000000"
                  placeholderTextColor={COLORS.textSubtle}
                  style={[
                    styles.input,
                    styles.otpInput,
                    focusedField === 'otp' && styles.inputFocused,
                  ]}
                  value={otp}
                  onChangeText={setOtp}
                  onFocus={() => setFocusedField('otp')}
                  onBlur={() => setFocusedField(null)}
                  keyboardType="number-pad"
                  maxLength={6}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>New password</Text>
                <TextInput
                  placeholder="Minimum 6 characters"
                  placeholderTextColor={COLORS.textSubtle}
                  secureTextEntry
                  style={[styles.input, focusedField === 'newPass' && styles.inputFocused]}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  onFocus={() => setFocusedField('newPass')}
                  onBlur={() => setFocusedField(null)}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Confirm new password</Text>
                <TextInput
                  placeholder="Re-enter new password"
                  placeholderTextColor={COLORS.textSubtle}
                  secureTextEntry
                  style={[styles.input, focusedField === 'confirmPass' && styles.inputFocused]}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  onFocus={() => setFocusedField('confirmPass')}
                  onBlur={() => setFocusedField(null)}
                />
              </View>

              <PressableScale
                style={styles.primaryBtn}
                onPress={handleResetPassword}
                disabled={isLoading}
              >
                {isLoading ? (
                  <View style={styles.loadingRow}>
                    <Skeleton width={16} height={16} borderRadius={8} style={{ backgroundColor: 'rgba(9,9,11,0.35)' }} />
                    <Text style={styles.primaryBtnText}>Updating password...</Text>
                  </View>
                ) : (
                  <Text style={styles.primaryBtnText}>Reset Password</Text>
                )}
              </PressableScale>

              <PressableScale
                onPress={() => setStep(1)}
                style={styles.resendBtn}
                disabled={isLoading}
              >
                <Text style={styles.resendText}>Wrong email? Request code again</Text>
              </PressableScale>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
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
    paddingHorizontal: SPACING.xxl,
    paddingVertical: SPACING.lg,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingVertical: SPACING.xs,
    marginBottom: SPACING.xxl,
  },
  backBtnText: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '500',
  },
  stepPill: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.xs,
    marginBottom: SPACING.md,
  },
  stepPillText: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontFamily: FONTS.mono,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  title: {
    color: COLORS.text,
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.6,
    marginBottom: 8,
  },
  subtitle: {
    color: COLORS.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: SPACING.xxl,
  },
  form: {
    width: '100%',
  },
  fieldGroup: {
    marginBottom: SPACING.lg,
  },
  label: {
    color: COLORS.textMuted,
    fontSize: 13,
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
  otpInput: {
    fontFamily: FONTS.mono,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 8,
    textAlign: 'center',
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
  },
  resendBtn: {
    marginTop: SPACING.xl,
    alignItems: 'center',
    paddingVertical: SPACING.xs,
  },
  resendText: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '500',
  },
});

export default ForgotPasswordScreen;
