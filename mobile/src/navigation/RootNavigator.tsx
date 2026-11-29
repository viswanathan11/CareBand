import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { GoogleLoginScreen } from '../screens/auth/GoogleLoginScreen';
import { WelcomeScreen } from '../screens/onboarding/WelcomeScreen';
import { PermissionScreen } from '../screens/onboarding/PermissionScreen';
import { BluetoothScanScreen } from '../screens/device/BluetoothScanScreen';
import { PersonalInfoScreen } from '../screens/profile/PersonalInfoScreen';
import { MedicalInfoScreen } from '../screens/profile/MedicalInfoScreen';
import { EmergencySetupScreen } from '../screens/profile/EmergencySetupScreen';
import { MonitorCodeScreen } from '../screens/monitoring/MonitorCodeScreen';
import { EmergencyAlertScreen } from '../screens/monitoring/EmergencyAlertScreen';
import { HospitalManagementScreen } from '../screens/profile/HospitalManagementScreen';
import { ContactManagementScreen } from '../screens/profile/ContactManagementScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { OwnerTabs } from './OwnerTabs';
import { MonitorTabs } from './MonitorTabs';
import { RootStackParamList } from '../types/navigation';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const RootNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      initialRouteName="GoogleLogin"
      screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="GoogleLogin" component={GoogleLoginScreen} />
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="Permissions" component={PermissionScreen} />
      <Stack.Screen name="BluetoothScan" component={BluetoothScanScreen} />
      <Stack.Screen name="PersonalInfo" component={PersonalInfoScreen} />
      <Stack.Screen name="MedicalInfo" component={MedicalInfoScreen} />
      <Stack.Screen name="EmergencySetup" component={EmergencySetupScreen} />
      <Stack.Screen name="OwnerTabs" component={OwnerTabs} />
      <Stack.Screen name="MonitorCode" component={MonitorCodeScreen} />
      <Stack.Screen name="MonitorTabs" component={MonitorTabs} />
      <Stack.Screen name="EmergencyAlert" component={EmergencyAlertScreen} />
      <Stack.Screen
        name="HospitalManagement"
        component={HospitalManagementScreen}
      />
      <Stack.Screen
        name="ContactManagement"
        component={ContactManagementScreen}
      />
      <Stack.Screen name="Profile" component={ProfileScreen} />
    </Stack.Navigator>
  );
};
