import Geolocation from 'react-native-geolocation-service';
import { carebandApi } from '../api/carebandApi';
import { LocationPoint } from '../../types/models';

export const locationService = {
  getCurrentPosition(): Promise<LocationPoint> {
    return new Promise((resolve, reject) => {
      Geolocation.getCurrentPosition(
        position => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            recordedAt: new Date(position.timestamp).toISOString(),
          });
        },
        error => {
          reject(error);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 10000,
          forceLocationManager: true,
        },
      );
    });
  },

  watchLocation(
    onLocation: (point: LocationPoint) => void,
    onError?: (error: { code: number; message: string }) => void,
  ): () => void {
    const watchId = Geolocation.watchPosition(
      async position => {
        const point: LocationPoint = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          recordedAt: new Date(position.timestamp).toISOString(),
        };
        onLocation(point);
        try {
          await carebandApi.uploadLocation({
            latitude: point.latitude,
            longitude: point.longitude,
            accuracy: point.accuracy ?? undefined,
            recordedAt: point.recordedAt,
          });
        } catch {
          // Offline / demo mode fallback
        }
      },
      error => {
        onError?.({ code: error.code, message: error.message });
      },
      {
        enableHighAccuracy: true,
        distanceFilter: 10,
        interval: 5000,
        fastestInterval: 3000,
        forceLocationManager: true,
      },
    );

    return () => {
      Geolocation.clearWatch(watchId);
    };
  },
};
