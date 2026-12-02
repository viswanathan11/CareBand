import AsyncStorage from '@react-native-async-storage/async-storage';
import { EmergencyAlert, LatestVitals } from '../../types/models';

const KEYS = {
  ACCESS_TOKEN: 'careband_access_token',
  REFRESH_TOKEN: 'careband_refresh_token',
  OFFLINE_ALERTS: 'careband_offline_alerts',
  CACHED_VITALS: 'careband_cached_vitals',
  WATCH_OWNER_USER_ID: 'careband_watch_owner_user_id',
  BAND_CODE: 'careband_active_band_code',
};

export const tokenStorage = {
  async setTokens(accessToken: string, refreshToken?: string): Promise<void> {
    await AsyncStorage.setItem(KEYS.ACCESS_TOKEN, accessToken);
    if (refreshToken) {
      await AsyncStorage.setItem(KEYS.REFRESH_TOKEN, refreshToken);
    }
  },

  async getAccessToken(): Promise<string | null> {
    return AsyncStorage.getItem(KEYS.ACCESS_TOKEN);
  },

  async getRefreshToken(): Promise<string | null> {
    return AsyncStorage.getItem(KEYS.REFRESH_TOKEN);
  },

  async clearTokens(): Promise<void> {
    await Promise.all([
      AsyncStorage.removeItem(KEYS.ACCESS_TOKEN),
      AsyncStorage.removeItem(KEYS.REFRESH_TOKEN),
    ]);
  },

  async setWatchOwnerSetupDone(userId: string): Promise<void> {
    await AsyncStorage.setItem(KEYS.WATCH_OWNER_USER_ID, userId);
  },

  async isWatchOwnerSetupDone(userId: string): Promise<boolean> {
    const savedId = await AsyncStorage.getItem(KEYS.WATCH_OWNER_USER_ID);
    return savedId === userId;
  },

  async setBandCode(code: string): Promise<void> {
    await AsyncStorage.setItem(KEYS.BAND_CODE, code);
  },

  async getBandCode(): Promise<string | null> {
    return AsyncStorage.getItem(KEYS.BAND_CODE);
  },

  async cacheVitals(vitals: LatestVitals): Promise<void> {
    await AsyncStorage.setItem(KEYS.CACHED_VITALS, JSON.stringify(vitals));
  },

  async getCachedVitals(): Promise<LatestVitals | null> {
    const raw = await AsyncStorage.getItem(KEYS.CACHED_VITALS);
    return raw ? (JSON.parse(raw) as LatestVitals) : null;
  },

  async queueOfflineAlert(alert: EmergencyAlert): Promise<void> {
    const raw = await AsyncStorage.getItem(KEYS.OFFLINE_ALERTS);
    const list: EmergencyAlert[] = raw ? JSON.parse(raw) : [];
    list.unshift(alert);
    await AsyncStorage.setItem(
      KEYS.OFFLINE_ALERTS,
      JSON.stringify(list.slice(0, 20)),
    );
  },

  async getOfflineAlerts(): Promise<EmergencyAlert[]> {
    const raw = await AsyncStorage.getItem(KEYS.OFFLINE_ALERTS);
    return raw ? (JSON.parse(raw) as EmergencyAlert[]) : [];
  },
};
