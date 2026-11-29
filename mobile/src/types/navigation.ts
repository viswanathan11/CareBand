import type { NavigatorScreenParams } from '@react-navigation/native';

export type OwnerTabParamList = {
  Home: undefined;
  History: undefined;
  Settings: undefined;
};

export type MonitorTabParamList = {
  Vitals: undefined;
  Alerts: undefined;
  History: undefined;
};

export type RootStackParamList = {
  GoogleLogin: undefined;
  Welcome: undefined;
  Permissions: undefined;
  BluetoothScan: undefined;
  PersonalInfo: undefined;
  MedicalInfo: undefined;
  EmergencySetup: undefined;
  OwnerTabs: NavigatorScreenParams<OwnerTabParamList> | undefined;
  MonitorCode: undefined;
  MonitorTabs: NavigatorScreenParams<MonitorTabParamList> | undefined;
  EmergencyAlert: { alertId?: string } | undefined;
  HospitalManagement: undefined;
  ContactManagement: undefined;
  Profile: undefined;
};
