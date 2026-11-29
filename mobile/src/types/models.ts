export type DeviceStatus = 'REGISTERED' | 'CONNECTED' | 'DISCONNECTED';

export type VitalType = 'HEART_RATE' | 'SPO2' | 'TEMPERATURE' | 'BLOOD_PRESSURE';

export type ReadingSource = 'BLE_DEVICE' | 'SIMULATED';

export type ContactType = 'RELATIVE' | 'HOSPITAL' | 'AMBULANCE';

export type AlertType = 'MANUAL_SOS' | 'VITAL_THRESHOLD';

export type AlertStatus = 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED' | 'CANCELLED';

export type AlertSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface UserProfile {
  id: string;
  firebaseUid: string;
  email: string;
  name: string;
  phone?: string | null;
  avatarUrl?: string | null;
  fcmToken?: string | null;
  patientProfile?: PatientProfile | null;
  activeBandCode?: string | null;
}

export interface PatientProfile {
  id?: string;
  userId?: string;
  fullName?: string;
  dateOfBirth?: string | null;
  gender?: string | null;
  bloodGroup?: string | null;
  phone?: string | null;
  preferredHospitalName?: string | null;
  preferredHospitalPhone?: string | null;
  preferredHospitalAddr?: string | null;
  ambulanceServiceName?: string | null;
  ambulancePhone?: string | null;
}

export interface MedicalRecord {
  id?: string;
  patientId?: string;
  conditions: string[];
  currentIllnesses?: string[];
  allergies: string[];
  medications: string[];
  medicalHistory?: string | null;
  updatedAt?: string;
}

export interface DeviceInfo {
  id?: string;
  patientId?: string;
  deviceIdentifier: string;
  deviceName: string;
  batteryLevel: number | null;
  status: DeviceStatus;
  lastSeenAt?: string | null;
}

export interface VitalReadingPayload {
  type: VitalType;
  value?: number;
  systolic?: number;
  diastolic?: number;
  unit: string;
  source?: ReadingSource;
}

export interface VitalsUploadRequest {
  deviceIdentifier: string;
  batteryLevel: number | null;
  recordedAt: string;
  source: ReadingSource;
  readings: VitalReadingPayload[];
}

export interface VitalReadingRecord {
  id: string;
  type: VitalType;
  value?: number | null;
  systolic?: number | null;
  diastolic?: number | null;
  unit: string;
  source: ReadingSource;
  recordedAt: string;
}

export interface LatestVitals {
  heartRate: number | null;
  spo2: number | null;
  temperature: number | null;
  bloodPressure: {
    systolic: number;
    diastolic: number;
    isSimulated: boolean;
  } | null;
  recordedAt: string;
  source: ReadingSource;
}

export interface LocationPoint {
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  recordedAt: string;
}

export interface EmergencyContact {
  id: string;
  patientId?: string;
  type: ContactType;
  name: string;
  relationship?: string | null;
  phone: string;
  isPrimary?: boolean;
}

export interface MonitoringSession {
  id: string;
  patientId: string;
  patientName?: string;
  monitorUserId: string;
  monitorName?: string;
  monitorEmail?: string;
  isActive: boolean;
  createdAt: string;
  revokedAt?: string | null;
}

export interface EmergencyAlert {
  id: string;
  patientId: string;
  type: AlertType;
  status: AlertStatus;
  severity: AlertSeverity;
  triggerMetric?: string | null;
  triggerValue?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  smsRelativesSent: boolean;
  smsHospitalSent: boolean;
  smsAmbulanceSent: boolean;
  triggeredAt: string;
  acknowledgedAt?: string | null;
  resolvedAt?: string | null;
}

export interface AmbulanceRequest {
  id: string;
  alertId?: string | null;
  patientId: string;
  latitude: number;
  longitude: number;
  status: string;
  requestedAt: string;
  updatedAt: string;
}

export interface VitalsUpdateEvent {
  patientUserId?: string;
  readings?: VitalReadingPayload[];
  latest?: LatestVitals;
  source: ReadingSource;
  recordedAt: string;
}

export interface LocationUpdateEvent {
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  recordedAt: string;
}

export interface DeviceStatusEvent {
  status: DeviceStatus;
  batteryLevel: number | null;
  lastSeenAt: string;
}

export interface SmsStatusEvent {
  alertId: string;
  smsRelativesSent: boolean;
  smsHospitalSent: boolean;
  smsAmbulanceSent: boolean;
}
