import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  SafeAreaView, 
  TextInput, 
  ActivityIndicator, 
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ScrollView
} from 'react-native';
import { COLORS } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import authService from '../services/authService';

const LoginScreen = ({ navigation }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
      Alert.alert('Required Fields', 'Please enter both your registered email and password to verify your identity.');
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
              const res = await authService.withdrawRequest(withdrawEmail, withdrawPassword);
              setShowWithdrawModal(false);
              setWithdrawEmail('');
              setWithdrawPassword('');
              Alert.alert('Request Withdrawn', res.message || 'Your registration request has been successfully cancelled.');
            } catch (err) {
              Alert.alert('Withdrawal Failed', err.toString());
            } finally {
              setIsWithdrawing(false);
            }
          }
        }
      ]
    );
  };

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter both email and password');
      return;
    }

    setIsLoading(true);
    setShowServerWakingUp(false);
    
    // Set a timer to show connection message after 3 seconds of loading
    const wakingUpTimer = setTimeout(() => {
      setShowServerWakingUp(true);
    }, 3000);

    try {
      const data = await authService.login(email, password);
      clearTimeout(wakingUpTimer);
      // The backend returns { _id, name, email, phone, role, token }
      const { token, ...userData } = data;
      await login(token, userData);
    } catch (error) {
      clearTimeout(wakingUpTimer);
      const errorStr = error ? error.toString() : '';
      
      // Render Free Tier cold-start/timeout detection
      if (errorStr.includes('timeout') || errorStr.includes('Network Error') || errorStr.includes('aborted') || errorStr.includes('ECONNABORTED')) {
        Alert.alert(
          'Server Waking Up',
          'The server is currently waking up from standby (typical for Render free hosting). Please wait 10-15 seconds and try again.'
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
              onPress: () => openWithdrawModal(email) 
            }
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
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Refleeto</Text>
        <Text style={styles.subtitle}>Welcome Back</Text>

        <View style={styles.inputContainer}>
          <TextInput
            placeholder="Email"
            placeholderTextColor={COLORS.textDim}
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <TextInput
            placeholder="Password"
            placeholderTextColor={COLORS.textDim}
            secureTextEntry={true}
            style={styles.input}
            value={password}
            onChangeText={setPassword}
          />
        </View>

        <TouchableOpacity 
          style={styles.loginButton} 
          onPress={handleLogin}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.buttonText}>Login</Text>
          )}
        </TouchableOpacity>

        {isLoading && showServerWakingUp && (
          <Text style={styles.wakingUpText}>
            Connecting to server... (may take up to 30s)
          </Text>
        )}

        <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')} style={{ marginBottom: 12 }}>
          <Text style={styles.forgotPasswordLink}>Forgot Password?</Text>
        </TouchableOpacity>

        {/* Withdraw Request Link for users who entered wrong details during registration */}
        <TouchableOpacity onPress={() => openWithdrawModal(email)} style={{ marginBottom: 16 }}>
          <Text style={styles.withdrawLink}>Withdraw Registration Request?</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('Register')}>
          <Text style={styles.registerLink}>Don't have an account? <Text style={{ color: COLORS.primary }}>Register</Text></Text>
        </TouchableOpacity>
      </View>

      {/* WITHDRAW REQUEST MODAL */}
      <Modal
        visible={showWithdrawModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowWithdrawModal(false)}
      >
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Withdraw Request</Text>
              <TouchableOpacity onPress={() => setShowWithdrawModal(false)} style={styles.modalCloseBtn}>
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.modalDescription}>
              Made a typo or registered for the wrong route? Enter your registered email and password below to cancel your pending submission so you can register again.
            </Text>

            <View style={styles.modalInputGroup}>
              <Text style={styles.modalLabel}>Registered Email</Text>
              <TextInput
                placeholder="example@college.com"
                placeholderTextColor={COLORS.textDim}
                style={styles.input}
                value={withdrawEmail}
                onChangeText={setWithdrawEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />

              <Text style={styles.modalLabel}>Password</Text>
              <TextInput
                placeholder="Your registration password"
                placeholderTextColor={COLORS.textDim}
                secureTextEntry
                style={styles.input}
                value={withdrawPassword}
                onChangeText={setWithdrawPassword}
              />
            </View>

            <TouchableOpacity
              style={styles.withdrawConfirmBtn}
              onPress={handleWithdrawRequest}
              disabled={isWithdrawing}
            >
              {isWithdrawing ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.withdrawConfirmText}>Cancel & Withdraw Request</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalCancelBtn}
              onPress={() => setShowWithdrawModal(false)}
            >
              <Text style={styles.modalCancelText}>Close</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    padding: 30,
    justifyContent: 'center',
  },
  title: {
    fontSize: 42,
    fontWeight: 'bold',
    color: COLORS.primary,
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 18,
    color: COLORS.textDim,
    textAlign: 'center',
    marginBottom: 40,
  },
  inputContainer: {
    marginBottom: 20,
  },
  input: {
    backgroundColor: COLORS.surface,
    padding: 15,
    borderRadius: 12,
    color: COLORS.text,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  loginButton: {
    backgroundColor: COLORS.primary,
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  wakingUpText: {
    color: COLORS.secondary,
    fontSize: 12,
    textAlign: 'center',
    marginTop: -10,
    marginBottom: 20,
    fontWeight: '600',
  },
  buttonText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 18,
  },
  registerLink: {
    textAlign: 'center',
    color: COLORS.textDim,
  },
  forgotPasswordLink: {
    textAlign: 'center',
    color: COLORS.textDim,
    fontWeight: '600',
    fontSize: 14,
  },
  withdrawLink: {
    textAlign: 'center',
    color: COLORS.accent,
    fontWeight: '600',
    fontSize: 13,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: 'bold',
  },
  modalCloseBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCloseText: {
    color: COLORS.textDim,
    fontSize: 14,
    fontWeight: 'bold',
  },
  modalDescription: {
    color: COLORS.textDim,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 16,
  },
  modalInputGroup: {
    marginBottom: 10,
  },
  modalLabel: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  withdrawConfirmBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderColor: COLORS.error,
    borderWidth: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 10,
  },
  withdrawConfirmText: {
    color: COLORS.error,
    fontWeight: 'bold',
    fontSize: 14,
  },
  modalCancelBtn: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  modalCancelText: {
    color: COLORS.textDim,
    fontSize: 13,
  },
});

export default LoginScreen;
