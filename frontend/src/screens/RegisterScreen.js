import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FONTS, RADIUS, SPACING } from '../theme/colors';
import authService from '../services/authService';
import routeService from '../services/routeService';
import PressableScale from '../components/PressableScale';
import Icon from '../components/Icon';
import { Skeleton } from '../components/Skeleton';

const RegisterScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'student',
    requestedRoute: '',
  });
  const [routes, setRoutes] = useState([]);
  const [loadingRoutes, setLoadingRoutes] = useState(true);
  const [focusedField, setFocusedField] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchRoutes();
  }, []);

  const fetchRoutes = async () => {
    setLoadingRoutes(true);
    try {
      const data = await routeService.getRoutes();
      setRoutes(data || []);
    } catch (err) {
      console.error('Error fetching routes:', err);
    } finally {
      setLoadingRoutes(false);
    }
  };

  const roles = [
    { label: 'Student', value: 'student' },
    { label: 'Driver', value: 'driver' },
    { label: 'Coordinator', value: 'coordinator' },
  ];

  const validateForm = () => {
    const { name, email, phone, password } = formData;

    if (!name.trim()) {
      Alert.alert('Invalid Name', 'Name is required.');
      return false;
    }
    if (!/^[a-zA-Z\s]+$/.test(name.trim())) {
      Alert.alert(
        'Invalid Name',
        'Name should contain only letters and spaces. No numbers or symbols are allowed.'
      );
      return false;
    }

    if (!email.trim()) {
      Alert.alert('Invalid Email', 'Email is required.');
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      Alert.alert(
        'Invalid Email',
        'Please enter a valid email address (e.g. aarav.sharma@college.edu).'
      );
      return false;
    }

    if (!phone.trim()) {
      Alert.alert('Invalid Phone', 'Phone number is required.');
      return false;
    }
    if (!/^\d{10}$/.test(phone.trim())) {
      Alert.alert(
        'Invalid Phone Number',
        'Phone number must be exactly 10 digits with no spaces, dashes, or country codes.'
      );
      return false;
    }

    if (!password) {
      Alert.alert('Invalid Password', 'Password is required.');
      return false;
    }
    if (password.length < 8) {
      Alert.alert('Weak Password', 'Password must be at least 8 characters long.');
      return false;
    }
    if (!/[A-Z]/.test(password)) {
      Alert.alert('Weak Password', 'Password must contain at least one uppercase letter (A-Z).');
      return false;
    }
    if (!/[a-z]/.test(password)) {
      Alert.alert('Weak Password', 'Password must contain at least one lowercase letter (a-z).');
      return false;
    }
    if (!/[0-9]/.test(password)) {
      Alert.alert('Weak Password', 'Password must contain at least one number (0-9).');
      return false;
    }
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(password)) {
      Alert.alert(
        'Weak Password',
        'Password must contain at least one special character (e.g. @, #, $, !, %).'
      );
      return false;
    }

    if (!formData.requestedRoute) {
      Alert.alert('Route Required', 'Please select a route to continue.');
      return false;
    }

    return true;
  };

  const handleRegister = async () => {
    if (!validateForm()) return;

    const { role } = formData;

    if (role === 'student' && formData.requestedRoute) {
      const selectedRoute = routes.find((r) => r._id === formData.requestedRoute);
      if (selectedRoute && !selectedRoute.coordinatorId) {
        Alert.alert(
          'Registration Restricted',
          'This route does not have a Coordinator assigned yet. Please select another route or contact Admin.'
        );
        return;
      }
    }

    setIsLoading(true);
    try {
      await authService.register(formData);
      Alert.alert(
        'Registration Submitted',
        'Your registration request has been sent. Please wait for approval from your Coordinator or Admin.',
        [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
      );
    } catch (error) {
      Alert.alert('Registration Failed', error.toString());
    } finally {
      setIsLoading(false);
    }
  };

  const updateField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: Math.max(insets.top, 16),
        },
      ]}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 24) + 16 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Back link */}
          <PressableScale
            style={styles.backBtn}
            onPress={() => navigation.navigate('Login')}
            hitSlop={8}
          >
            <Icon name="arrowLeft" size={15} color={COLORS.textMuted} />
            <Text style={styles.backBtnText}>Sign in</Text>
          </PressableScale>

          {/* Header */}
          <View style={styles.headerBlock}>
            <Text style={styles.title}>Join Refleeto</Text>
            <Text style={styles.subtitle}>
              Register for your campus bus route. Accounts are activated once approved.
            </Text>
          </View>

          {/* Role Selector */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Account role</Text>
            <View style={styles.segmentedBar}>
              {roles.map((r) => {
                const active = formData.role === r.value;
                return (
                  <PressableScale
                    key={r.value}
                    style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                    onPress={() => updateField('role', r.value)}
                  >
                    <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                      {r.label}
                    </Text>
                  </PressableScale>
                );
              })}
            </View>
          </View>

          {/* Inputs */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Full name</Text>
            <TextInput
              placeholder="Aarav Sharma"
              placeholderTextColor={COLORS.textSubtle}
              style={[styles.input, focusedField === 'name' && styles.inputFocused]}
              value={formData.name}
              onChangeText={(v) => updateField('name', v)}
              onFocus={() => setFocusedField('name')}
              onBlur={() => setFocusedField(null)}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Email address</Text>
            <TextInput
              placeholder="aarav.sharma@college.edu"
              placeholderTextColor={COLORS.textSubtle}
              style={[styles.input, focusedField === 'email' && styles.inputFocused]}
              value={formData.email}
              onChangeText={(v) => updateField('email', v)}
              onFocus={() => setFocusedField('email')}
              onBlur={() => setFocusedField(null)}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Phone number (10 digits)</Text>
            <TextInput
              placeholder="9876543210"
              placeholderTextColor={COLORS.textSubtle}
              style={[styles.input, focusedField === 'phone' && styles.inputFocused]}
              value={formData.phone}
              onChangeText={(v) => updateField('phone', v)}
              onFocus={() => setFocusedField('phone')}
              onBlur={() => setFocusedField(null)}
              keyboardType="phone-pad"
              maxLength={10}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              placeholder="Min. 8 chars, upper, lower, number & symbol"
              placeholderTextColor={COLORS.textSubtle}
              secureTextEntry
              style={[styles.input, focusedField === 'password' && styles.inputFocused]}
              value={formData.password}
              onChangeText={(v) => updateField('password', v)}
              onFocus={() => setFocusedField('password')}
              onBlur={() => setFocusedField(null)}
            />
          </View>

          {/* Route Picker */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Select route</Text>
            {loadingRoutes ? (
              <View style={{ gap: SPACING.sm }}>
                <Skeleton height={48} borderRadius={RADIUS.md} />
                <Skeleton height={48} borderRadius={RADIUS.md} />
              </View>
            ) : routes.length === 0 ? (
              <View style={styles.emptyRoutesBox}>
                <Text style={styles.emptyRoutesText}>
                  No routes available right now. Please contact your Administrator.
                </Text>
              </View>
            ) : (
              <View style={styles.routeList}>
                {routes.map((route) => {
                  const selected = formData.requestedRoute === route._id;
                  const occupiedDriver = formData.role === 'driver' && route.isDriverAssigned;
                  const occupiedCoord =
                    formData.role === 'coordinator' && route.isCoordinatorAssigned;

                  return (
                    <PressableScale
                      key={route._id}
                      style={[styles.routeRow, selected && styles.routeRowSelected]}
                      onPress={() => updateField('requestedRoute', route._id)}
                    >
                      <View style={[styles.radioOuter, selected && styles.radioOuterSelected]}>
                        {selected && <View style={styles.radioInner} />}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[styles.routeTitle, selected && { color: COLORS.text }]}
                          numberOfLines={1}
                        >
                          {route.name}
                        </Text>
                        {route.registrationNo ? (
                          <Text style={styles.routeRegMeta}>{route.registrationNo}</Text>
                        ) : null}
                      </View>
                      {(occupiedDriver || occupiedCoord) && (
                        <View style={styles.occupiedTag}>
                          <Text style={styles.occupiedTagText}>
                            {occupiedDriver ? 'Driver Assigned' : 'Coord Assigned'}
                          </Text>
                        </View>
                      )}
                    </PressableScale>
                  );
                })}
              </View>
            )}
          </View>

          {/* Submit */}
          <PressableScale
            style={styles.primaryBtn}
            onPress={handleRegister}
            disabled={isLoading}
          >
            {isLoading ? (
              <View style={styles.loadingRow}>
                <Skeleton width={16} height={16} borderRadius={8} style={{ backgroundColor: 'rgba(9,9,11,0.35)' }} />
                <Text style={styles.primaryBtnText}>Submitting request...</Text>
              </View>
            ) : (
              <Text style={styles.primaryBtnText}>Create Account</Text>
            )}
          </PressableScale>

          <PressableScale
            style={styles.loginFooterBtn}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.loginFooterText}>
              Already have an account?{' '}
              <Text style={styles.loginFooterAccent}>Sign in</Text>
            </Text>
          </PressableScale>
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
    paddingHorizontal: SPACING.xxl,
    paddingTop: SPACING.sm,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingVertical: SPACING.xs,
    marginBottom: SPACING.lg,
  },
  backBtnText: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '500',
  },
  headerBlock: {
    marginBottom: SPACING.xxl,
  },
  title: {
    color: COLORS.text,
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.6,
    marginBottom: 6,
  },
  subtitle: {
    color: COLORS.textMuted,
    fontSize: 14,
    lineHeight: 20,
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
  segmentedBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 3,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  segmentText: {
    color: COLORS.textDim,
    fontSize: 13,
    fontWeight: '500',
  },
  segmentTextActive: {
    color: COLORS.text,
    fontWeight: '600',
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
  routeList: {
    gap: SPACING.sm,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.md,
  },
  routeRowSelected: {
    borderColor: COLORS.secondaryBorder,
    backgroundColor: COLORS.secondaryMuted,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioOuterSelected: {
    borderColor: COLORS.secondary,
  },
  radioInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.secondary,
  },
  routeTitle: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  routeRegMeta: {
    color: COLORS.textDim,
    fontSize: 11,
    fontFamily: FONTS.mono,
    marginTop: 2,
  },
  occupiedTag: {
    backgroundColor: COLORS.errorMuted,
    borderWidth: 1,
    borderColor: COLORS.errorBorder,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.xs,
  },
  occupiedTagText: {
    color: COLORS.error,
    fontSize: 10,
    fontWeight: '600',
  },
  emptyRoutesBox: {
    padding: SPACING.lg,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyRoutesText: {
    color: COLORS.textDim,
    fontSize: 13,
    lineHeight: 18,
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
  loginFooterBtn: {
    alignItems: 'center',
    paddingVertical: SPACING.lg,
  },
  loginFooterText: {
    color: COLORS.textMuted,
    fontSize: 14,
  },
  loginFooterAccent: {
    color: COLORS.text,
    fontWeight: '600',
  },
});

export default RegisterScreen;
