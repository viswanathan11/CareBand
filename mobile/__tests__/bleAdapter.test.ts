import {
  bleAdapter,
  BLE_CONFIG,
  encodeUtf8ToBase64,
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

  it('exposes VitalLink Nordic UART BLE_CONFIG UUIDs', () => {
    expect(BLE_CONFIG.SERVICE_UUID).toBe(
      '6e400001-b5a3-f393-e0a9-e50e24dcca9e',
    );
    expect(BLE_CONFIG.VITALS_CHAR_UUID).toBe(
      '6e400003-b5a3-f393-e0a9-e50e24dcca9e',
    );
    expect(BLE_CONFIG.RX_CHAR_UUID).toBe(
      '6e400002-b5a3-f393-e0a9-e50e24dcca9e',
    );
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

  it('parses base64 VitalLink JSON packets into NormalizedVitalsPacket', () => {
    const json =
      '{"hr":82.4,"spo2":97.5,"temp":36.7,"ax":0.01,"ay":-0.02,"az":0.99}';
    const base64 = encodeUtf8ToBase64(json);
    const packet = parseRawPacket(base64, 'VitalLink');

    expect(packet).not.toBeNull();
    expect(packet?.deviceIdentifier).toBe('VitalLink');
    expect(packet?.heartRate).toBe(82.4);
    expect(packet?.spo2).toBe(97.5);
    expect(packet?.temperature).toBe(36.7);
    expect(packet?.accelerometer).toEqual({ ax: 0.01, ay: -0.02, az: 0.99 });
    expect(packet?.event).toBe('TELEMETRY');
    expect(packet?.source).toBe('BLE_DEVICE');
    expect(packet?.bloodPressure).toBeUndefined();
  });

  it('treats missing or zero HR/SpO2 as null and parses SOS events', () => {
    const emptySensorsBase64 = encodeUtf8ToBase64(
      '{"hr":0.0,"spo2":null,"temp":null,"ax":null,"ay":null,"az":null}',
    );
    const emptyPacket = parseRawPacket(emptySensorsBase64, 'VitalLink');
    expect(emptyPacket?.heartRate).toBeNull();
    expect(emptyPacket?.spo2).toBeNull();
    expect(emptyPacket?.temperature).toBeNull();
    expect(emptyPacket?.accelerometer).toBeNull();

    const sosBase64 = encodeUtf8ToBase64('{"event":"SOS"}');
    const sosPacket = parseRawPacket(sosBase64, 'VitalLink');
    expect(sosPacket?.event).toBe('SOS');

    const truncatedBase64 = encodeUtf8ToBase64('{"hr":78.2,"spo2');
    expect(parseRawPacket(truncatedBase64, 'VitalLink')).toBeNull();
  });
});
