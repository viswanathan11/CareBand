import {
  AlertSeverity,
  VitalReadingPayload,
  VitalsUploadRequest,
} from '../../types/models';
import { NormalizedVitalsPacket } from '../bluetooth/bleAdapter';

export interface ThresholdBreach {
  metric: string;
  value: string;
  label: string;
  severity: AlertSeverity;
}

export function evaluateVitalThresholds(
  packet: Pick<NormalizedVitalsPacket, 'heartRate' | 'spo2' | 'temperature'>,
): ThresholdBreach | null {
  if (packet.heartRate !== null && packet.heartRate > 130) {
    return {
      metric: 'HEART_RATE',
      value: `${packet.heartRate} bpm`,
      label: `Heart Rate: ${packet.heartRate} bpm (High)`,
      severity: 'CRITICAL',
    };
  }

  if (packet.heartRate !== null && packet.heartRate < 45) {
    return {
      metric: 'HEART_RATE',
      value: `${packet.heartRate} bpm`,
      label: `Heart Rate: ${packet.heartRate} bpm (Low)`,
      severity: 'CRITICAL',
    };
  }

  if (packet.spo2 !== null && packet.spo2 < 90) {
    return {
      metric: 'SPO2',
      value: `${packet.spo2}%`,
      label: `SpO2: ${packet.spo2}% (Low)`,
      severity: 'CRITICAL',
    };
  }

  if (packet.temperature !== null && packet.temperature > 39.5) {
    return {
      metric: 'TEMPERATURE',
      value: `${packet.temperature} °C`,
      label: `Temperature: ${packet.temperature} °C (High)`,
      severity: 'HIGH',
    };
  }

  return null;
}

/**
 * Converts a NormalizedVitalsPacket into the exact Section 8.1 JSON schema
 * expected by `POST /api/v1/vitals`.
 */
export function buildVitalsUploadRequest(
  packet: NormalizedVitalsPacket,
): VitalsUploadRequest {
  const readings: VitalReadingPayload[] = [];

  if (packet.heartRate !== null) {
    readings.push({
      type: 'HEART_RATE',
      value: packet.heartRate,
      unit: 'bpm',
    });
  }

  if (packet.spo2 !== null) {
    readings.push({
      type: 'SPO2',
      value: packet.spo2,
      unit: '%',
    });
  }

  if (packet.temperature !== null) {
    readings.push({
      type: 'TEMPERATURE',
      value: packet.temperature,
      unit: '°C',
    });
  }

  if (packet.bloodPressure) {
    readings.push({
      type: 'BLOOD_PRESSURE',
      systolic: packet.bloodPressure.systolic,
      diastolic: packet.bloodPressure.diastolic,
      unit: 'mmHg',
      // Force SIMULATED unless validated BP hardware is connected
      source: 'SIMULATED',
    });
  }

  return {
    deviceIdentifier: packet.deviceIdentifier,
    batteryLevel: packet.batteryLevel,
    recordedAt: packet.recordedAt,
    source: packet.source,
    readings,
  };
}
