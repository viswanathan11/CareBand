import { NativeModules, Platform } from 'react-native';
import SendSMS from 'react-native-sms';
import {
  EmergencyContact,
  LatestVitals,
  LocationPoint,
} from '../../types/models';

const { DirectSms } = NativeModules;

export interface OfflineSmsPayload {
  patientName: string;
  triggerLabel: string;
  vitals: LatestVitals | null;
  location: LocationPoint | null;
  recipients: string[];
}

export function buildEmergencySmsBody(payload: OfflineSmsPayload): string {
  const hr =
    payload.vitals?.heartRate !== null &&
    payload.vitals?.heartRate !== undefined
      ? `${payload.vitals.heartRate} bpm`
      : 'N/A';
  const spo2 =
    payload.vitals?.spo2 !== null && payload.vitals?.spo2 !== undefined
      ? `${payload.vitals.spo2}%`
      : 'N/A';
  const temp =
    payload.vitals?.temperature !== null &&
    payload.vitals?.temperature !== undefined
      ? `${payload.vitals.temperature}°C`
      : 'N/A';

  const mapsLink = payload.location
    ? `https://maps.google.com/?q=${payload.location.latitude},${payload.location.longitude}`
    : 'Location unavailable';

  return [
    `CAREBAND EMERGENCY ALERT for ${payload.patientName}`,
    `Trigger: ${payload.triggerLabel}`,
    `Vitals: HR ${hr}, SpO2 ${spo2}, Temp ${temp}`,
    `GPS: ${mapsLink}`,
  ].join('\n');
}

export async function sendDirectEmergencySms(
  payload: OfflineSmsPayload,
): Promise<{ sentCount: number; failed: string[] }> {
  if (Platform.OS !== 'android' || !DirectSms?.sendSms) {
    throw new Error('Direct SIM SMS is only available on Android');
  }
  if (!payload.recipients.length) {
    throw new Error('No emergency phone numbers configured');
  }
  const body = buildEmergencySmsBody(payload);
  return DirectSms.sendSms(payload.recipients, body);
}

export function openOfflineSmsComposer(
  payload: OfflineSmsPayload,
): Promise<{ completed: boolean; cancelled: boolean }> {
  const body = buildEmergencySmsBody(payload);

  return new Promise((resolve, reject) => {
    SendSMS.send(
      {
        body,
        recipients: payload.recipients,
        successTypes: ['sent', 'queued'],
        allowAndroidSendWithoutReadPermission: true,
      },
      (completed, cancelled, error) => {
        if (error) {
          reject(
            typeof error === 'string'
              ? new Error(error)
              : new Error('Unable to open SMS composer'),
          );
          return;
        }
        resolve({ completed, cancelled });
      },
    );
  });
}

export function collectEmergencyRecipients(
  contacts: EmergencyContact[],
  hospitalPhone?: string | null,
  ambulancePhone?: string | null,
): string[] {
  const phones = new Set<string>();
  contacts.forEach(c => {
    if (c.phone?.trim()) {
      phones.add(c.phone.trim());
    }
  });
  if (hospitalPhone?.trim()) {
    phones.add(hospitalPhone.trim());
  }
  if (ambulancePhone?.trim()) {
    phones.add(ambulancePhone.trim());
  }
  return Array.from(phones);
}
