import React from 'react';
import { Platform, View, StyleSheet } from 'react-native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { COLORS, RADIUS } from '../theme/colors';
import Icon from '../components/Icon';
import { SkeletonDashboard } from '../components/Skeleton';

// Screens
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';
import StudentDashboard from '../screens/StudentDashboard';
import DriverDashboard from '../screens/DriverDashboard';
import CoordinatorDashboard from '../screens/CoordinatorDashboard';
import AdminDashboard from '../screens/AdminDashboard';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

const AuthStack = () => (
  <Stack.Navigator
    screenOptions={{
      headerShown: false,
      cardStyle: { backgroundColor: COLORS.background },
    }}
  >
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="Register" component={RegisterScreen} />
    <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
  </Stack.Navigator>
);

const useTabScreenOptions = (activeColor, iconName) => {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 16 : 10);

  return {
    headerShown: false,
    tabBarActiveTintColor: COLORS.text,
    tabBarInactiveTintColor: COLORS.textDim,
    tabBarStyle: {
      backgroundColor: COLORS.background,
      borderTopWidth: 1,
      borderTopColor: COLORS.border,
      height: 54 + bottomInset,
      paddingBottom: bottomInset,
      paddingTop: 6,
      elevation: 0,
      shadowOpacity: 0,
    },
    tabBarLabelStyle: {
      fontSize: 11,
      fontWeight: '600',
      letterSpacing: 0.2,
      marginTop: 2,
    },
    tabBarIcon: ({ focused }) => (
      <View
        style={[
          styles.iconPill,
          focused && { backgroundColor: 'rgba(255, 255, 255, 0.07)' },
        ]}
      >
        <Icon
          name={iconName}
          size={17}
          color={focused ? activeColor : COLORS.textDim}
        />
      </View>
    ),
  };
};

const StudentTabs = () => {
  const options = useTabScreenOptions(COLORS.secondary, 'bus');
  return (
    <Tab.Navigator screenOptions={options}>
      <Tab.Screen
        name="Home"
        component={StudentDashboard}
        options={{ tabBarLabel: 'Bus Tracking' }}
      />
    </Tab.Navigator>
  );
};

const DriverTabs = () => {
  const options = useTabScreenOptions(COLORS.secondary, 'compass');
  return (
    <Tab.Navigator screenOptions={options}>
      <Tab.Screen
        name="Drive"
        component={DriverDashboard}
        options={{ tabBarLabel: 'Driver Console' }}
      />
    </Tab.Navigator>
  );
};

const CoordinatorTabs = () => {
  const options = useTabScreenOptions(COLORS.accent, 'layers');
  return (
    <Tab.Navigator screenOptions={options}>
      <Tab.Screen
        name="Manage"
        component={CoordinatorDashboard}
        options={{ tabBarLabel: 'Coordination' }}
      />
    </Tab.Navigator>
  );
};

const AdminTabs = () => {
  const options = useTabScreenOptions(COLORS.primary, 'sliders');
  return (
    <Tab.Navigator screenOptions={options}>
      <Tab.Screen
        name="Admin"
        component={AdminDashboard}
        options={{ tabBarLabel: 'Admin Console' }}
      />
    </Tab.Navigator>
  );
};

const AppNavigator = () => {
  const insets = useSafeAreaInsets();
  const { userToken, user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View
        style={[
          styles.bootScreen,
          { paddingTop: Math.max(insets.top, 16), paddingBottom: insets.bottom },
        ]}
      >
        <SkeletonDashboard />
      </View>
    );
  }

  if (!userToken) {
    return <AuthStack />;
  }

  const role = user?.role || 'student';

  switch (role) {
    case 'student':
      return <StudentTabs />;
    case 'driver':
      return <DriverTabs />;
    case 'coordinator':
      return <CoordinatorTabs />;
    case 'admin':
      return <AdminTabs />;
    default:
      return <StudentTabs />;
  }
};

const styles = StyleSheet.create({
  bootScreen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  iconPill: {
    width: 34,
    height: 24,
    borderRadius: RADIUS.xs,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default AppNavigator;
