// src/services/bluetooth/bleAdapter.ts
// HARDWARE DEVELOPER BOUNDARY:
// This is the ONLY file in the mobile app that imports `react-native-ble-plx`.
// Edit `BLE_CONFIG` UUIDs and `parseRawPacket()` to match your firmware.

import { Platform } from 'react-native';
import { BleManager, Device, Subscription } from 'react-native-ble-plx';

export interface NormalizedVitalsPacket {
  deviceIdentifier: string;
  heartRate: number | null;
  spo2: number | null;
  temperature: number | null;
  accelerometer?: {
    ax: number;
    ay: number;
    az: number;
  } | null;
  bloodPressure?: {
    systolic: number;
    diastolic: number;
    isSimulated: boolean;
  };
  batteryLevel: number | null;
  event?: 'TELEMETRY' | 'SOS';
  recordedAt: string; // ISO-8601 UTC string
  source: 'BLE_DEVICE' | 'SIMULATED';
}

export interface DiscoveredBleDevice {
  id: string;
  name: string;
  rssi: number;
  isCareBand?: boolean;
}

export const BLE_CONFIG = {
  DEVICE_NAME: 'VitalLink',
  SERVICE_UUID: '6e400001-b5a3-f393-e0a9-e50e24dcca9e',
  VITALS_CHAR_UUID: '6e400003-b5a3-f393-e0a9-e50e24dcca9e', // ESP32 TX (Notify)
  RX_CHAR_UUID: '6e400002-b5a3-f393-e0a9-e50e24dcca9e', // ESP32 RX (Write)
  MTU_SIZE: 185,
};

export interface BleAdapter {
  scanForDevices(
    onDeviceFound: (device: DiscoveredBleDevice) => void,
    onError?: (error: Error) => void,
  ): () => void;
  connectAndSubscribe(
    deviceId: string,
    onData: (packet: NormalizedVitalsPacket) => void,
    onDisconnect: () => void,
    onError?: (error: Error) => void,
  ): Promise<void>;
  sendCommand(command: string): Promise<void>;
  disconnect(deviceId?: string): Promise<void>;
}

const BASE64_CHARS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';

function decodeBase64ToBytes(base64: string): number[] {
  const clean = base64.replace(/[^A-Za-z0-9+/=]/g, '');
  const bytes: number[] = [];
  for (let i = 0; i < clean.length; i += 4) {
    const enc1 = BASE64_CHARS.indexOf(clean[i]);
    const enc2 = BASE64_CHARS.indexOf(clean[i + 1]);
    const enc3 = BASE64_CHARS.indexOf(clean[i + 2]);
    const enc4 = BASE64_CHARS.indexOf(clean[i + 3]);

    if (enc1 < 0 || enc2 < 0) {
      break;
    }

    const chr1 = (enc1 << 2) | (enc2 >> 4);
    const chr2 = ((enc2 & 15) << 4) | (enc3 >> 2);
    const chr3 = ((enc3 & 3) << 6) | enc4;

    bytes.push(chr1);
    if (enc3 !== 64 && enc3 !== -1) {
      bytes.push(chr2);
    }
    if (enc4 !== 64 && enc4 !== -1) {
      bytes.push(chr3);
    }
  }
  return bytes;
}

function decodeBase64ToUtf8(base64: string): string {
  const bytes = decodeBase64ToBytes(base64);
  let out = '';
  let i = 0;
  while (i < bytes.length) {
    const b1 = bytes[i++];
    if (b1 < 0x80) {
      out += String.fromCharCode(b1);
    } else if (b1 >= 0xc0 && b1 < 0xe0 && i < bytes.length) {
      const b2 = bytes[i++];
      out += String.fromCharCode(((b1 & 0x1f) << 6) | (b2 & 0x3f));
    } else if (b1 >= 0xe0 && b1 < 0xf0 && i + 1 < bytes.length) {
      const b2 = bytes[i++];
      const b3 = bytes[i++];
      out += String.fromCharCode(
        ((b1 & 0x0f) << 12) | ((b2 & 0x3f) << 6) | (b3 & 0x3f),
      );
    } else if (b1 >= 0xf0 && i + 2 < bytes.length) {
      const b2 = bytes[i++];
      const b3 = bytes[i++];
      const b4 = bytes[i++];
      const cp =
        ((b1 & 0x07) << 18) |
        ((b2 & 0x3f) << 12) |
        ((b3 & 0x3f) << 6) |
        (b4 & 0x3f);
      const offset = cp - 0x10000;
      out += String.fromCharCode(
        0xd800 + (offset >> 10),
        0xdc00 + (offset & 0x3ff),
      );
    }
  }
  return out;
}

export function encodeUtf8ToBase64(text: string): string {
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    let code = text.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code < 0xd800 || code >= 0xe000) {
      bytes.push(
        0xe0 | (code >> 12),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    } else {
      i++;
      const low = text.charCodeAt(i);
      code = 0x10000 + (((code & 0x3ff) << 10) | (low & 0x3ff));
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    }
  }

  let base64 = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b1 = bytes[i];
    const hasB2 = i + 1 < bytes.length;
    const hasB3 = i + 2 < bytes.length;
    const b2 = hasB2 ? bytes[i + 1] : 0;
    const b3 = hasB3 ? bytes[i + 2] : 0;

    const enc1 = b1 >> 2;
    const enc2 = ((b1 & 3) << 4) | (b2 >> 4);
    const enc3 = hasB2 ? ((b2 & 15) << 2) | (b3 >> 6) : 64;
    const enc4 = hasB3 ? b3 & 63 : 64;

    base64 +=
      BASE64_CHARS[enc1] +
      BASE64_CHARS[enc2] +
      BASE64_CHARS[enc3] +
      BASE64_CHARS[enc4];
  }
  return base64;
}

function asFinitePositive(val: unknown): number | null {
  return typeof val === 'number' && Number.isFinite(val) && val > 0
    ? Number(val.toFixed(1))
    : null;
}

function asFiniteNumber(val: unknown): number | null {
  return typeof val === 'number' && Number.isFinite(val) ? val : null;
}

/**
 * Parses VitalLink ESP32 JSON payloads from Nordic UART TX notifications:
 * - Telemetry: {"hr":75.2,"spo2":98.0,"temp":36.5,"ax":0.01,"ay":-0.02,"az":0.99}
 * - SOS event: {"event":"SOS"}
 */
export function parseRawPacket(
  base64Payload: string,
  deviceIdentifier: string,
): NormalizedVitalsPacket | null {
  const rawText = decodeBase64ToUtf8(base64Payload).trim();
  if (!rawText.startsWith('{') || !rawText.endsWith('}')) {
    return null;
  }

  let data: Record<string, unknown>;
  try {
    data = JSON.parse(rawText);
  } catch {
    return null;
  }

  if (!data || typeof data !== 'object') {
    return null;
  }

  const recordedAt = new Date().toISOString();

  if (data.event === 'SOS') {
    return {
      deviceIdentifier,
      heartRate: null,
      spo2: null,
      temperature: null,
      accelerometer: null,
      batteryLevel: null,
      event: 'SOS',
      recordedAt,
      source: 'BLE_DEVICE',
    };
  }

  const heartRate = asFinitePositive(data.hr);
  const spo2 = asFinitePositive(data.spo2);
  const tempVal = asFiniteNumber(data.temp);
  const temperature =
    tempVal !== null && tempVal >= -20 && tempVal <= 80
      ? Number(tempVal.toFixed(1))
      : null;

  const ax = asFiniteNumber(data.ax);
  const ay = asFiniteNumber(data.ay);
  const az = asFiniteNumber(data.az);
  const accelerometer =
    ax !== null && ay !== null && az !== null ? { ax, ay, az } : null;

  const batVal = asFiniteNumber(data.bat);
  const batteryLevel =
    batVal !== null && batVal >= 0 && batVal <= 100 ? Math.round(batVal) : null;

  return {
    deviceIdentifier,
    heartRate,
    spo2,
    temperature,
    accelerometer,
    batteryLevel,
    event: 'TELEMETRY',
    recordedAt,
    source: 'BLE_DEVICE',
  };
}

export class RealBleAdapter implements BleAdapter {
  private manager: BleManager | null = null;
  private connectedDevice: Device | null = null;
  private vitalsSub: Subscription | null = null;
  private disconnectSub: Subscription | null = null;
  private intentionalDisconnect = false;

  private getManager(): BleManager {
    if (!this.manager) {
      this.manager = new BleManager();
    }
    return this.manager;
  }

  async getState(): Promise<string> {
    return this.getManager().state();
  }

  onStateChange(
    listener: (state: string) => void,
    emitCurrentState = true,
  ): Subscription {
    return this.getManager().onStateChange(listener, emitCurrentState);
  }

  scanForDevices(
    onDeviceFound: (device: DiscoveredBleDevice) => void,
    onError?: (error: Error) => void,
  ): () => void {
    const manager = this.getManager();
    const discovered = new Map<string, DiscoveredBleDevice>();

    manager.startDeviceScan(
      null,
      { allowDuplicates: true },
      (error, device) => {
        if (error) {
          onError?.(new Error(error.message || 'BLE scan failed'));
          return;
        }
        if (!device) {
          return;
        }

        const name = (device.name || device.localName || '').trim();
        const hasTargetService = Boolean(
          device.serviceUUIDs?.some(
            uuid => uuid.toLowerCase() === BLE_CONFIG.SERVICE_UUID,
          ),
        );
        const isCareBand =
          hasTargetService ||
          name.toLowerCase().includes(BLE_CONFIG.DEVICE_NAME.toLowerCase()) ||
          name.toLowerCase().includes('careband');

        if (!name && !hasTargetService) {
          return;
        }

        const displayName = name || 'VitalLink';
        const nextEntry: DiscoveredBleDevice = {
          id: device.id,
          name: displayName,
          rssi: device.rssi ?? -65,
          isCareBand,
        };

        const prev = discovered.get(device.id);
        if (
          !prev ||
          prev.name !== nextEntry.name ||
          prev.isCareBand !== nextEntry.isCareBand ||
          Math.abs(prev.rssi - nextEntry.rssi) >= 5
        ) {
          discovered.set(device.id, nextEntry);
          onDeviceFound(nextEntry);
        }
      },
    );

    return () => {
      manager.stopDeviceScan();
    };
  }

  async connectAndSubscribe(
    deviceId: string,
    onData: (packet: NormalizedVitalsPacket) => void,
    onDisconnect: () => void,
    onError?: (error: Error) => void,
  ): Promise<void> {
    const manager = this.getManager();
    manager.stopDeviceScan();

    await this.disconnect(this.connectedDevice?.id || deviceId);
    this.intentionalDisconnect = false;

    let device = await manager.connectToDevice(deviceId, { timeout: 10000 });
    if (Platform.OS === 'android') {
      try {
        device = await device.requestMTU(BLE_CONFIG.MTU_SIZE);
      } catch {
        // Proceed even if phone rejects explicit MTU request
      }
    }

    this.connectedDevice = await device.discoverAllServicesAndCharacteristics();
    const deviceIdentifier =
      this.connectedDevice.name || this.connectedDevice.id;

    this.disconnectSub = manager.onDeviceDisconnected(
      this.connectedDevice.id,
      () => {
        const wasIntentional = this.intentionalDisconnect;
        this.vitalsSub?.remove();
        this.vitalsSub = null;
        this.disconnectSub?.remove();
        this.disconnectSub = null;
        this.connectedDevice = null;
        if (!wasIntentional) {
          onDisconnect();
        }
      },
    );

    this.vitalsSub = this.connectedDevice.monitorCharacteristicForService(
      BLE_CONFIG.SERVICE_UUID,
      BLE_CONFIG.VITALS_CHAR_UUID,
      (err, characteristic) => {
        if (err) {
          if (!this.intentionalDisconnect) {
            console.warn('[BLE] Notification error:', err.message);
            onError?.(new Error(err.message || 'BLE notification error'));
          }
          return;
        }
        if (characteristic?.value) {
          const parsed = parseRawPacket(characteristic.value, deviceIdentifier);
          if (parsed) {
            onData(parsed);
          }
        }
      },
    );
  }

  async sendCommand(command: string): Promise<void> {
    if (!this.connectedDevice) {
      throw new Error('No BLE device connected');
    }
    const base64Command = encodeUtf8ToBase64(command);
    try {
      await this.connectedDevice.writeCharacteristicWithResponseForService(
        BLE_CONFIG.SERVICE_UUID,
        BLE_CONFIG.RX_CHAR_UUID,
        base64Command,
      );
    } catch {
      await this.connectedDevice.writeCharacteristicWithoutResponseForService(
        BLE_CONFIG.SERVICE_UUID,
        BLE_CONFIG.RX_CHAR_UUID,
        base64Command,
      );
    }
  }

  async disconnect(deviceId?: string): Promise<void> {
    this.intentionalDisconnect = true;
    this.vitalsSub?.remove();
    this.disconnectSub?.remove();
    this.vitalsSub = null;
    this.disconnectSub = null;

    const targetId = this.connectedDevice?.id || deviceId;
    this.connectedDevice = null;

    if (this.manager && targetId) {
      try {
        await this.manager.cancelDeviceConnection(targetId);
      } catch {
        // Ignore already disconnected device
      }
    }
  }
}

export class MockBleAdapter implements BleAdapter {
  private intervalHandle: ReturnType<typeof setInterval> | null = null;
  private scanTimer: ReturnType<typeof setTimeout> | null = null;
  private batteryLevel = 87;

  scanForDevices(
    onDeviceFound: (device: DiscoveredBleDevice) => void,
  ): () => void {
    this.scanTimer = setTimeout(() => {
      onDeviceFound({
        id: 'CareBand_4F2A',
        name: 'CareBand_4F2A',
        rssi: -52,
        isCareBand: true,
      });
    }, 900);

    return () => {
      if (this.scanTimer) {
        clearTimeout(this.scanTimer);
        this.scanTimer = null;
      }
    };
  }

  async connectAndSubscribe(
    deviceId: string,
    onData: (packet: NormalizedVitalsPacket) => void,
    _onDisconnect: () => void,
  ): Promise<void> {
    await this.disconnect(deviceId);

    const emitReading = () => {
      const hr = Math.round(74 + Math.random() * 8);
      const spo2 = Math.round(97 + Math.random() * 2);
      const temp = Number((36.4 + Math.random() * 0.4).toFixed(1));
      const sys = Math.round(118 + Math.random() * 5);
      const dia = Math.round(78 + Math.random() * 4);

      onData({
        deviceIdentifier: deviceId || 'CareBand_4F2A',
        heartRate: hr,
        spo2,
        temperature: temp,
        bloodPressure: {
          systolic: sys,
          diastolic: dia,
          isSimulated: true,
        },
        batteryLevel: this.batteryLevel,
        event: 'TELEMETRY',
        recordedAt: new Date().toISOString(),
        source: 'SIMULATED',
      });
    };

    // Emit initial packet immediately matching Screen 8 reference values
    onData({
      deviceIdentifier: deviceId || 'CareBand_4F2A',
      heartRate: 78,
      spo2: 98,
      temperature: 36.6,
      bloodPressure: {
        systolic: 120,
        diastolic: 80,
        isSimulated: true,
      },
      batteryLevel: 87,
      event: 'TELEMETRY',
      recordedAt: new Date().toISOString(),
      source: 'SIMULATED',
    });

    this.intervalHandle = setInterval(emitReading, 5000);
  }

  async sendCommand(_command: string): Promise<void> {
    // No-op in demo simulator mode
  }

  async disconnect(_deviceId?: string): Promise<void> {
    if (this.intervalHandle) {
      clearInterval(this.intervalHandle);
      this.intervalHandle = null;
    }
  }
}

export type BleAdapterMode = 'MOCK' | 'HARDWARE';

const mockBleAdapter = new MockBleAdapter();
const realBleAdapter = new RealBleAdapter();
let currentMode: BleAdapterMode = 'MOCK';

export function setBleAdapterMode(mode: BleAdapterMode): void {
  currentMode = mode;
}

export function getBleAdapterMode(): BleAdapterMode {
  return currentMode;
}

export async function checkBluetoothPoweredOn(): Promise<boolean> {
  try {
    const state = await realBleAdapter.getState();
    return state === 'PoweredOn';
  } catch {
    return false;
  }
}

export function onBluetoothStateChange(
  listener: (poweredOn: boolean) => void,
): () => void {
  const sub = realBleAdapter.onStateChange(state => {
    listener(state === 'PoweredOn');
  }, true);
  return () => sub.remove();
}

export const bleAdapter: BleAdapter = {
  scanForDevices(onDeviceFound, onError) {
    return currentMode === 'HARDWARE'
      ? realBleAdapter.scanForDevices(onDeviceFound, onError)
      : mockBleAdapter.scanForDevices(onDeviceFound);
  },
  connectAndSubscribe(deviceId, onData, onDisconnect, onError) {
    return currentMode === 'HARDWARE'
      ? realBleAdapter.connectAndSubscribe(deviceId, onData, onDisconnect, onError)
      : mockBleAdapter.connectAndSubscribe(deviceId, onData, onDisconnect);
  },
  sendCommand(command) {
    return currentMode === 'HARDWARE'
      ? realBleAdapter.sendCommand(command)
      : mockBleAdapter.sendCommand(command);
  },
  disconnect(deviceId) {
    return currentMode === 'HARDWARE'
      ? realBleAdapter.disconnect(deviceId)
      : mockBleAdapter.disconnect(deviceId);
  },
};
