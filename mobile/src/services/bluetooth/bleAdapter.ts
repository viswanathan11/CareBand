// src/services/bluetooth/bleAdapter.ts
// HARDWARE DEVELOPER BOUNDARY:
// This is the ONLY file in the mobile app that imports `react-native-ble-plx`.
// Edit `BLE_CONFIG` UUIDs and `parseRawPacket()` to match your firmware.

import { BleManager, Device, Subscription } from 'react-native-ble-plx';

export interface NormalizedVitalsPacket {
  deviceIdentifier: string;
  heartRate: number | null;
  spo2: number | null;
  temperature: number | null;
  bloodPressure?: {
    systolic: number;
    diastolic: number;
    isSimulated: boolean;
  };
  batteryLevel: number | null;
  recordedAt: string; // ISO-8601 UTC string
  source: 'BLE_DEVICE' | 'SIMULATED';
}

export interface DiscoveredBleDevice {
  id: string;
  name: string;
  rssi: number;
}

export const BLE_CONFIG = {
  SERVICE_UUID: '0000180d-0000-1000-8000-00805f9b34fb', // Placeholder: hardware dev updates
  VITALS_CHAR_UUID: '00002a37-0000-1000-8000-00805f9b34fb', // Placeholder: hardware dev updates
  BATTERY_CHAR_UUID: '00002a19-0000-1000-8000-00805f9b34fb', // Placeholder: hardware dev updates
};

export interface BleAdapter {
  scanForDevices(
    onDeviceFound: (device: DiscoveredBleDevice) => void,
  ): () => void;
  connectAndSubscribe(
    deviceId: string,
    onData: (packet: NormalizedVitalsPacket) => void,
    onDisconnect: () => void,
  ): Promise<void>;
  disconnect(deviceId: string): Promise<void>;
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

/**
 * HARDWARE DEVELOPER: Update this parser to match the CareBand GATT payload.
 * Default example format: [flags, heartRate, spo2, tempWhole, tempDecimal]
 */
export function parseRawPacket(
  base64Payload: string,
  deviceIdentifier: string,
): NormalizedVitalsPacket {
  const bytes = decodeBase64ToBytes(base64Payload);
  const heartRate = bytes.length > 1 ? bytes[1] : null;
  const spo2 = bytes.length > 2 ? bytes[2] : null;
  const temperature =
    bytes.length > 4
      ? Number(`${bytes[3]}.${bytes[4]}`)
      : bytes.length > 3
      ? bytes[3]
      : null;

  return {
    deviceIdentifier,
    heartRate,
    spo2,
    temperature,
    // Blood Pressure stays simulated until validated hardware cuff/PPG calibration exists
    bloodPressure: {
      systolic: 120,
      diastolic: 80,
      isSimulated: true,
    },
    batteryLevel: null,
    recordedAt: new Date().toISOString(),
    source: 'BLE_DEVICE',
  };
}

export class RealBleAdapter implements BleAdapter {
  private manager: BleManager | null = null;
  private connectedDevice: Device | null = null;
  private vitalsSub: Subscription | null = null;
  private batterySub: Subscription | null = null;
  private disconnectSub: Subscription | null = null;
  private lastBatteryLevel: number | null = null;

  private getManager(): BleManager {
    if (!this.manager) {
      this.manager = new BleManager();
    }
    return this.manager;
  }

  async getState(): Promise<string> {
    return this.getManager().state();
  }

  scanForDevices(
    onDeviceFound: (device: DiscoveredBleDevice) => void,
  ): () => void {
    const manager = this.getManager();
    const seen = new Set<string>();

    manager.startDeviceScan(null, { allowDuplicates: false }, (error, device) => {
      if (error || !device) {
        return;
      }
      const name = device.name || device.localName || '';
      if (!name) {
        return;
      }
      if (!seen.has(device.id)) {
        seen.add(device.id);
        onDeviceFound({
          id: device.id,
          name,
          rssi: device.rssi ?? -65,
        });
      }
    });

    return () => {
      manager.stopDeviceScan();
    };
  }

  async connectAndSubscribe(
    deviceId: string,
    onData: (packet: NormalizedVitalsPacket) => void,
    onDisconnect: () => void,
  ): Promise<void> {
    const manager = this.getManager();
    manager.stopDeviceScan();

    const device = await manager.connectToDevice(deviceId);
    this.connectedDevice = await device.discoverAllServicesAndCharacteristics();
    const deviceIdentifier =
      this.connectedDevice.name || this.connectedDevice.id;

    this.disconnectSub = manager.onDeviceDisconnected(deviceId, () => {
      onDisconnect();
    });

    this.batterySub = this.connectedDevice.monitorCharacteristicForService(
      BLE_CONFIG.SERVICE_UUID,
      BLE_CONFIG.BATTERY_CHAR_UUID,
      (_err, characteristic) => {
        if (characteristic?.value) {
          const bytes = decodeBase64ToBytes(characteristic.value);
          if (bytes.length > 0) {
            this.lastBatteryLevel = bytes[0];
          }
        }
      },
    );

    this.vitalsSub = this.connectedDevice.monitorCharacteristicForService(
      BLE_CONFIG.SERVICE_UUID,
      BLE_CONFIG.VITALS_CHAR_UUID,
      (_err, characteristic) => {
        if (characteristic?.value) {
          const parsed = parseRawPacket(characteristic.value, deviceIdentifier);
          parsed.batteryLevel = this.lastBatteryLevel;
          onData(parsed);
        }
      },
    );
  }

  async disconnect(deviceId: string): Promise<void> {
    this.vitalsSub?.remove();
    this.batterySub?.remove();
    this.disconnectSub?.remove();
    this.vitalsSub = null;
    this.batterySub = null;
    this.disconnectSub = null;

    if (this.manager) {
      try {
        await this.manager.cancelDeviceConnection(deviceId);
      } catch {
        // Ignore already disconnected device
      }
    }
    this.connectedDevice = null;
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
      recordedAt: new Date().toISOString(),
      source: 'SIMULATED',
    });

    this.intervalHandle = setInterval(emitReading, 5000);
  }

  async disconnect(_deviceId: string): Promise<void> {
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

export const bleAdapter: BleAdapter = {
  scanForDevices(onDeviceFound) {
    return currentMode === 'HARDWARE'
      ? realBleAdapter.scanForDevices(onDeviceFound)
      : mockBleAdapter.scanForDevices(onDeviceFound);
  },
  connectAndSubscribe(deviceId, onData, onDisconnect) {
    return currentMode === 'HARDWARE'
      ? realBleAdapter.connectAndSubscribe(deviceId, onData, onDisconnect)
      : mockBleAdapter.connectAndSubscribe(deviceId, onData, onDisconnect);
  },
  disconnect(deviceId) {
    return currentMode === 'HARDWARE'
      ? realBleAdapter.disconnect(deviceId)
      : mockBleAdapter.disconnect(deviceId);
  },
};
