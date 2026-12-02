import { apiClient } from './client';
import {
  AlertType,
  AmbulanceRequest,
  ContactType,
  DeviceInfo,
  DeviceStatus,
  EmergencyAlert,
  EmergencyContact,
  LocationPoint,
  MedicalRecord,
  MonitoringSession,
  PatientProfile,
  UserProfile,
  VitalReadingRecord,
  VitalsUploadRequest,
} from '../../types/models';

const unwrap = <T>(res: { data: any }): T =>
  (res.data?.data !== undefined ? res.data.data : res.data) as T;

export const carebandApi = {
  // 7.1 Authentication
  async loginWithGoogle(idToken: string, fcmToken?: string) {
    const res = await apiClient.post('/auth/google', { idToken, fcmToken });
    return unwrap<{
      accessToken: string;
      refreshToken: string;
      user: UserProfile;
    }>(res);
  },

  async refreshToken(refreshToken: string) {
    const res = await apiClient.post('/auth/refresh', { refreshToken });
    return unwrap<{ accessToken: string; refreshToken: string }>(res);
  },

  async logout(refreshToken?: string) {
    const res = await apiClient.post('/auth/logout', { refreshToken });
    return unwrap<{ success: boolean }>(res);
  },

  // 7.2 User & Medical Profiles
  async getMe() {
    const res = await apiClient.get('/users/me');
    return unwrap<UserProfile>(res);
  },

  async updateProfile(payload: Partial<PatientProfile> & { name?: string; phone?: string }) {
    const res = await apiClient.put('/users/profile', payload);
    return unwrap<PatientProfile>(res);
  },

  async getMedicalProfile() {
    const res = await apiClient.get('/users/medical-profile');
    return unwrap<MedicalRecord>(res);
  },

  async updateMedicalProfile(payload: MedicalRecord) {
    const res = await apiClient.put('/users/medical-profile', payload);
    return unwrap<MedicalRecord>(res);
  },

  // 7.3 Device Management
  async registerDevice(payload: {
    deviceIdentifier: string;
    deviceName: string;
    batteryLevel?: number;
  }) {
    const res = await apiClient.post('/devices/register', payload);
    return unwrap<DeviceInfo>(res);
  },

  async getMyDevice() {
    const res = await apiClient.get('/devices/me');
    return unwrap<DeviceInfo>(res);
  },

  async updateDeviceStatus(payload: {
    status: DeviceStatus;
    batteryLevel?: number;
  }) {
    const res = await apiClient.post('/devices/status', payload);
    return unwrap<DeviceInfo>(res);
  },

  async unregisterDevice(deviceId: string) {
    const res = await apiClient.delete(`/devices/${deviceId}`);
    return unwrap<{ success: boolean }>(res);
  },

  // 7.4 Monitoring Code & Sessions
  async generateMonitoringCode() {
    const res = await apiClient.post('/monitoring/code');
    return unwrap<{ code: string; expiresAt?: string }>(res);
  },

  async verifyMonitoringCode(code: string) {
    const res = await apiClient.post('/monitoring/verify', { code });
    const data = unwrap<any>(res);
    return {
      sessionId: data?.session?.id || data?.sessionId || '',
      patientId: data?.patient?.id || data?.patientId || '',
      patientUserId:
        data?.patient?.userId ||
        data?.patient?.user?.id ||
        data?.patientUserId ||
        '',
      patientName: data?.patient?.user?.name || data?.patientName,
    };
  },

  async getActiveMonitoringSessions() {
    const res = await apiClient.get('/monitoring/active');
    return unwrap<{
      monitoring: MonitoringSession[];
      monitoredBy: MonitoringSession[];
    }>(res);
  },

  async revokeMonitoringSession(sessionId: string) {
    const res = await apiClient.delete(`/monitoring/${sessionId}`);
    return unwrap<{ success: boolean }>(res);
  },

  // 7.5 Health Vitals & Demo Simulator
  async uploadVitals(payload: VitalsUploadRequest) {
    const res = await apiClient.post('/vitals', payload);
    return unwrap<{ recorded: number }>(res);
  },

  async simulateVitals(payload: {
    heartRate?: number;
    spo2?: number;
    temperature?: number;
    systolic?: number;
    diastolic?: number;
  }) {
    const res = await apiClient.post('/vitals/simulate', payload);
    return unwrap<{ alert?: EmergencyAlert }>(res);
  },

  async getLatestVitals(userId: string) {
    const res = await apiClient.get(`/vitals/latest/${userId}`);
    return unwrap<VitalReadingRecord[]>(res);
  },

  async getVitalsHistory(
    userId: string,
    params?: { type?: string; page?: number; limit?: number },
  ) {
    const res = await apiClient.get(`/vitals/history/${userId}`, { params });
    return unwrap<VitalReadingRecord[]>(res);
  },

  // 7.6 GPS Location
  async uploadLocation(payload: {
    latitude: number;
    longitude: number;
    accuracy?: number;
    recordedAt?: string;
  }) {
    const res = await apiClient.post('/location', payload);
    return unwrap<LocationPoint>(res);
  },

  async getLatestLocation(userId: string) {
    const res = await apiClient.get(`/location/${userId}`);
    const data = unwrap<any>(res);
    return (data?.location !== undefined ? data.location : data) as LocationPoint | null;
  },

  async getLocationHistory(userId: string) {
    const res = await apiClient.get(`/location/history/${userId}`);
    return unwrap<LocationPoint[]>(res);
  },

  // 7.7 Emergency Contacts
  async getContacts() {
    const res = await apiClient.get('/contacts');
    return unwrap<EmergencyContact[]>(res);
  },

  async addContact(payload: {
    type: ContactType;
    name: string;
    relationship?: string;
    phone: string;
    isPrimary?: boolean;
  }) {
    const res = await apiClient.post('/contacts', payload);
    return unwrap<EmergencyContact>(res);
  },

  async updateContact(
    contactId: string,
    payload: Partial<EmergencyContact>,
  ) {
    const res = await apiClient.put(`/contacts/${contactId}`, payload);
    return unwrap<EmergencyContact>(res);
  },

  async deleteContact(contactId: string) {
    const res = await apiClient.delete(`/contacts/${contactId}`);
    return unwrap<{ success: boolean }>(res);
  },

  // 7.8 Emergency Alerts & Ambulance Workflow
  async createAlert(payload: {
    type: AlertType;
    triggerMetric?: string;
    triggerValue?: string;
    latitude?: number;
    longitude?: number;
  }) {
    const res = await apiClient.post('/alerts', payload);
    return unwrap<EmergencyAlert>(res);
  },

  async getAlertHistory() {
    const res = await apiClient.get('/alerts/history');
    return unwrap<EmergencyAlert[]>(res);
  },

  async getAlertById(alertId: string) {
    const res = await apiClient.get(`/alerts/${alertId}`);
    return unwrap<EmergencyAlert>(res);
  },

  async acknowledgeAlert(alertId: string) {
    const res = await apiClient.post(`/alerts/${alertId}/acknowledge`);
    return unwrap<EmergencyAlert>(res);
  },

  async requestAmbulance(payload: {
    alertId?: string;
    latitude: number;
    longitude: number;
  }) {
    const res = await apiClient.post('/ambulance/request', payload);
    return unwrap<AmbulanceRequest>(res);
  },

  async getAmbulanceStatus(requestId: string) {
    const res = await apiClient.get(`/ambulance/${requestId}/status`);
    return unwrap<AmbulanceRequest>(res);
  },
};
