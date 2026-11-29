import {
  buildVitalsUploadRequest,
  evaluateVitalThresholds,
} from '../src/services/vitals/thresholdEvaluator';
import { NormalizedVitalsPacket } from '../src/services/bluetooth/bleAdapter';

jest.mock('react-native-ble-plx', () => ({
  BleManager: jest.fn(),
}));

describe('thresholdEvaluator and vitals payload builder', () => {
  it('returns null when vitals are within normal thresholds', () => {
    const breach = evaluateVitalThresholds({
      heartRate: 78,
      spo2: 98,
      temperature: 36.6,
    });
    expect(breach).toBeNull();
  });

  it('detects high heart rate (>130), low SpO2 (<90), and high fever (>39.5)', () => {
    expect(
      evaluateVitalThresholds({ heartRate: 135, spo2: 98, temperature: 36.6 }),
    ).toMatchObject({ metric: 'HEART_RATE', severity: 'CRITICAL' });

    expect(
      evaluateVitalThresholds({ heartRate: 80, spo2: 88, temperature: 36.6 }),
    ).toMatchObject({ metric: 'SPO2', severity: 'CRITICAL' });

    expect(
      evaluateVitalThresholds({ heartRate: 80, spo2: 98, temperature: 39.8 }),
    ).toMatchObject({ metric: 'TEMPERATURE', severity: 'HIGH' });
  });

  it('builds exact Section 8.1 POST /api/v1/vitals JSON payload with SIMULATED blood pressure', () => {
    const packet: NormalizedVitalsPacket = {
      deviceIdentifier: 'CareBand_4F2A',
      heartRate: 78,
      spo2: 98,
      temperature: 36.6,
      bloodPressure: {
        systolic: 120,
        diastolic: 80,
        isSimulated: true,
      },
      batteryLevel: 87,
      recordedAt: '2026-11-27T10:30:00.000Z',
      source: 'BLE_DEVICE',
    };

    const payload = buildVitalsUploadRequest(packet);
    expect(payload).toEqual({
      deviceIdentifier: 'CareBand_4F2A',
      batteryLevel: 87,
      recordedAt: '2026-11-27T10:30:00.000Z',
      source: 'BLE_DEVICE',
      readings: [
        { type: 'HEART_RATE', value: 78, unit: 'bpm' },
        { type: 'SPO2', value: 98, unit: '%' },
        { type: 'TEMPERATURE', value: 36.6, unit: '°C' },
        {
          type: 'BLOOD_PRESSURE',
          systolic: 120,
          diastolic: 80,
          unit: 'mmHg',
          source: 'SIMULATED',
        },
      ],
    });
  });
});
