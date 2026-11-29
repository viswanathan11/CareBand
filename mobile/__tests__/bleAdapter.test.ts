import {
  bleAdapter,
  BLE_CONFIG,
  parseRawPacket,
  setBleAdapterMode,
} from '../src/services/bluetooth/bleAdapter';

jest.mock('react-native-ble-plx', () => ({
  BleManager: jest.fn().mockImplementation(() => ({
    startDeviceScan: jest.fn(),
    stopDeviceScan: jest.fn(),
    connectToDevice: jest.fn(),
    cancelDeviceConnection: jest.fn(),
    onDeviceDisconnected: jest.fn(() => ({ remove: jest.fn() })),
  })),
}));

describe('bleAdapter', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setBleAdapterMode('MOCK');
  });

  afterEach(async () => {
    await bleAdapter.disconnect('CareBand_4F2A');
    jest.useRealTimers();
  });

  it('exposes BLE_CONFIG UUID placeholders for hardware developer', () => {
    expect(BLE_CONFIG.SERVICE_UUID).toBeTruthy();
    expect(BLE_CONFIG.VITALS_CHAR_UUID).toBeTruthy();
    expect(BLE_CONFIG.BATTERY_CHAR_UUID).toBeTruthy();
  });

  it('discovers mock CareBand_4F2A wearable during scan', () => {
    const onDeviceFound = jest.fn();
    const stopScan = bleAdapter.scanForDevices(onDeviceFound);

    jest.advanceTimersByTime(1000);
    expect(onDeviceFound).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'CareBand_4F2A',
        name: 'CareBand_4F2A',
      }),
    );
    stopScan();
  });

  it('emits normalized vitals packets with simulated blood pressure', async () => {
    const packets: any[] = [];
    await bleAdapter.connectAndSubscribe(
      'CareBand_4F2A',
      packet => packets.push(packet),
      jest.fn(),
    );

    expect(packets.length).toBeGreaterThanOrEqual(1);
    expect(packets[0]).toMatchObject({
      deviceIdentifier: 'CareBand_4F2A',
      heartRate: 78,
      spo2: 98,
      temperature: 36.6,
      batteryLevel: 87,
      bloodPressure: {
        systolic: 120,
        diastolic: 80,
        isSimulated: true,
      },
    });
  });

  it('parses base64 raw BLE packets into NormalizedVitalsPacket', () => {
    // Bytes: [0x00, 82 (HR), 97 (SpO2), 36, 7] -> base64 "AFJhJA=="? Let's encode [0, 82, 97, 36, 7] -> AFJhJAc=
    const packet = parseRawPacket('AFJhJAc=', 'CareBand_4F2A');
    expect(packet.deviceIdentifier).toBe('CareBand_4F2A');
    expect(packet.heartRate).toBe(82);
    expect(packet.spo2).toBe(97);
    expect(packet.temperature).toBe(36.7);
    expect(packet.source).toBe('BLE_DEVICE');
    expect(packet.bloodPressure?.isSimulated).toBe(true);
  });
});
