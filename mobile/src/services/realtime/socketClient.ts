import { io, Socket } from 'socket.io-client';
import { getActiveSocketBaseUrl } from '../api/client';
import { tokenStorage } from '../api/tokenStorage';
import {
  DeviceStatusEvent,
  EmergencyAlert,
  LocationUpdateEvent,
  SmsStatusEvent,
  VitalsUpdateEvent,
} from '../../types/models';

export interface SocketListeners {
  onConnect?: () => void;
  onDisconnect?: () => void;
  onVitalsUpdate?: (payload: VitalsUpdateEvent) => void;
  onLocationUpdate?: (payload: LocationUpdateEvent) => void;
  onDeviceStatus?: (payload: DeviceStatusEvent) => void;
  onAlertCreated?: (payload: EmergencyAlert) => void;
  onSmsStatus?: (payload: SmsStatusEvent) => void;
}

class SocketClient {
  private socket: Socket | null = null;

  async connect(patientUserId: string, listeners: SocketListeners): Promise<void> {
    this.disconnect();
    const token = await tokenStorage.getAccessToken();

    this.socket = io(getActiveSocketBaseUrl(), {
      auth: { token },
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 5,
    });

    this.socket.on('connect', () => {
      this.socket?.emit('join:patient', { patientUserId });
      listeners.onConnect?.();
    });

    this.socket.on('disconnect', () => {
      listeners.onDisconnect?.();
    });

    if (listeners.onVitalsUpdate) {
      this.socket.on('vitals:update', listeners.onVitalsUpdate);
    }
    if (listeners.onLocationUpdate) {
      this.socket.on('location:update', listeners.onLocationUpdate);
    }
    if (listeners.onDeviceStatus) {
      this.socket.on('device:status', listeners.onDeviceStatus);
    }
    if (listeners.onAlertCreated) {
      this.socket.on('alert:created', listeners.onAlertCreated);
    }
    if (listeners.onSmsStatus) {
      this.socket.on('sms:status', listeners.onSmsStatus);
    }
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
  }
}

export const socketClient = new SocketClient();
