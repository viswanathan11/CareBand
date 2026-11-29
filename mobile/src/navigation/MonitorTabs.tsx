import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { BellRing, Clock, HeartPulse } from 'lucide-react-native';
import { MonitorDashboardScreen } from '../screens/monitoring/MonitorDashboardScreen';
import { MonitorAlertsScreen } from '../screens/monitoring/MonitorAlertsScreen';
import { HistoryScreen } from '../screens/history/HistoryScreen';
import { colors } from '../theme';
import { MonitorTabParamList } from '../types/navigation';

const Tab = createBottomTabNavigator<MonitorTabParamList>();

export const MonitorTabs: React.FC = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopColor: colors.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
      }}>
      <Tab.Screen
        name="Vitals"
        component={MonitorDashboardScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <HeartPulse size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Alerts"
        component={MonitorAlertsScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <BellRing size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="History"
        component={HistoryScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Clock size={size} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
};
