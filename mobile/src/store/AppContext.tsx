import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  DeviceInfo,
  EmergencyAlert,
  EmergencyContact,
  LatestVitals,
  LocationPoint,
  MedicalRecord,
  MonitoringSession,
  PatientProfile,
  UserProfile,
  VitalReadingRecord,
} from '../types/models';
import {
  bleAdapter,
  NormalizedVitalsPacket,
} from '../services/bluetooth/bleAdapter';
import { carebandApi } from '../services/api/carebandApi';
import { tokenStorage } from '../services/api/tokenStorage';
import { socketClient } from '../services/realtime/socketClient';
import {
  buildVitalsUploadRequest,
  evaluateVitalThresholds,
} from '../services/vitals/thresholdEvaluator';
import {
  collectEmergencyRecipients,
  openOfflineSmsComposer,
  sendDirectEmergencySms,
} from '../services/sms/offlineSmsService';

export interface PermissionPreferences {
  bluetooth: boolean;
  location: boolean;
  notifications: boolean;
  sms: boolean;
}

export interface BleNotice {
  id: number;
  message: string;
  severity: 'warning' | 'error';
}

interface AppContextValue {
  user: UserProfile | null;
  isDemoMode: boolean;
  setSessionUser: (
    user: UserProfile | null,
    isDemo?: boolean,
    googleProfile?: Partial<PatientProfile>,
  ) => void;
  permissionPrefs: PermissionPreferences;
  setPermissionPref: (
    key: keyof PermissionPreferences,
    enabled: boolean,
  ) => void;

  // Owner onboarding & profile state
  connectedDevice: DeviceInfo | null;
  setConnectedDevice: (device: DeviceInfo | null) => void;
  bandCode: string;
  setBandCode: (code: string) => void;
  personalProfile: PatientProfile;
  setPersonalProfile: React.Dispatch<React.SetStateAction<PatientProfile>>;
  medicalProfile: MedicalRecord;
  setMedicalProfile: React.Dispatch<React.SetStateAction<MedicalRecord>>;
  emergencyContacts: EmergencyContact[];
  setEmergencyContacts: React.Dispatch<
    React.SetStateAction<EmergencyContact[]>
  >;

  // Owner live telemetry
  latestVitals: LatestVitals;
  batteryLevel: number | null;
  location: LocationPoint | null;
  setLocation: (loc: LocationPoint) => void;
  vitalsHistory: VitalReadingRecord[];
  alertHistory: EmergencyAlert[];
  monitoringSessions: MonitoringSession[];
  setMonitoringSessions: React.Dispatch<
    React.SetStateAction<MonitoringSession[]>
  >;

  // BLE stream lifecycle
  startBleStream: (deviceId: string) => Promise<void>;
  stopBleStream: () => Promise<void>;
  sendBandCommand: (command: string) => Promise<void>;
  bleNotice: BleNotice | null;
  clearBleNotice: () => void;
  lastBlePacketAt: number | null;
  bleConnectedAt: number | null;

  // Monitor mode state
  monitoredCode: string;
  monitoredPatientId: string | null;
  monitoredPatientName: string | null;
  monitoredVitals: LatestVitals;
  monitoredBattery: number | null;
  monitoredLocation: LocationPoint | null;
  monitoredAlerts: EmergencyAlert[];
  isSocketLive: boolean;
  startMonitoringSession: (params: {
    code: string;
    patientUserId: string;
    patientName?: string;
  }) => Promise<void>;
  stopMonitoringSession: () => void;

  // Emergency Alert (Screen 11)
  activeAlert: EmergencyAlert | null;
  setActiveAlert: React.Dispatch<React.SetStateAction<EmergencyAlert | null>>;
  triggerEmergencyAlert: (options?: {
    triggerMetric?: string;
    triggerValue?: string;
    isManualSos?: boolean;
  }) => Promise<EmergencyAlert>;
  triggerOfflineSmsFallback: (triggerLabel?: string) => Promise<void>;
  signOut: () => void;
}

const EMPTY_VITALS: LatestVitals = {
  heartRate: null,
  spo2: null,
  temperature: null,
  bloodPressure: null,
  recordedAt: '',
  source: 'BLE_DEVICE',
};

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [permissionPrefs, setPermissionPrefs] =
    useState<PermissionPreferences>({
      bluetooth: false,
      location: false,
      notifications: false,
      sms: false,
    });

  const setPermissionPref = useCallback(
    (key: keyof PermissionPreferences, enabled: boolean) => {
      setPermissionPrefs(prev => ({ ...prev, [key]: enabled }));
      if (key === 'location' && !enabled) {
        setLocation(null);
      }
    },
    [],
  );

  const [connectedDevice, setConnectedDevice] = useState<DeviceInfo | null>(
    null,
  );
  const [bandCode, setBandCodeState] = useState('');

  const setBandCode = useCallback((code: string) => {
    const safe = typeof code === 'string' ? code : '';
    setBandCodeState(safe);
    if (safe) {
      tokenStorage.setBandCode(safe).catch(() => {});
    }
  }, []);

  const [personalProfile, setPersonalProfile] = useState<PatientProfile>({
    fullName: '',
    dateOfBirth: '',
    bloodGroup: '',
    phone: '',
    preferredHospitalName: '',
    preferredHospitalPhone: '',
    preferredHospitalAddr: '',
    ambulanceServiceName: '',
    ambulancePhone: '',
  });

  const [medicalProfile, setMedicalProfile] = useState<MedicalRecord>({
    conditions: [],
    currentIllnesses: [],
    allergies: [],
    medications: [],
    medicalHistory: '',
  });

  const [emergencyContacts, setEmergencyContacts] = useState<
    EmergencyContact[]
  >([]);

  const [latestVitals, setLatestVitals] = useState<LatestVitals>(EMPTY_VITALS);
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null);
  const [location, setLocation] = useState<LocationPoint | null>(null);
  const [vitalsHistory, setVitalsHistory] = useState<VitalReadingRecord[]>([]);
  const [alertHistory, setAlertHistory] = useState<EmergencyAlert[]>([]);
  const [monitoringSessions, setMonitoringSessions] = useState<
    MonitoringSession[]
  >([]);

  // Monitor mode state
  const [monitoredCode, setMonitoredCode] = useState('');
  const [monitoredPatientId, setMonitoredPatientId] = useState<string | null>(
    null,
  );
  const [monitoredPatientName, setMonitoredPatientName] = useState<
    string | null
  >(null);
  const [monitoredVitals, setMonitoredVitals] =
    useState<LatestVitals>(EMPTY_VITALS);
  const [monitoredBattery, setMonitoredBattery] = useState<number | null>(null);
  const [monitoredLocation, setMonitoredLocation] =
    useState<LocationPoint | null>(null);
  const [monitoredAlerts, setMonitoredAlerts] = useState<EmergencyAlert[]>([]);
  const [isSocketLive, setIsSocketLive] = useState(false);

  const [activeAlert, setActiveAlert] = useState<EmergencyAlert | null>(null);
  const [bleNotice, setBleNotice] = useState<BleNotice | null>(null);
  const [lastBlePacketAt, setLastBlePacketAt] = useState<number | null>(null);
  const [bleConnectedAt, setBleConnectedAt] = useState<number | null>(null);
  const lastThresholdAlertRef = useRef<number>(0);
  const lastBandSosRef = useRef<number>(0);
  const lastVitalsUploadRef = useRef<number>(0);
  const connectedBleDeviceIdRef = useRef<string | null>(null);

  const clearBleNotice = useCallback(() => {
    setBleNotice(null);
  }, []);

  const hydrateFromBackend = useCallback(
    async (
      nextUser: UserProfile,
      googleProfile?: Partial<PatientProfile>,
    ) => {
      const [
        meRes,
        medRes,
        contactsRes,
        deviceRes,
        vitalsRes,
        alertsRes,
        sessionsRes,
      ] = await Promise.allSettled([
        carebandApi.getMe(),
        carebandApi.getMedicalProfile(),
        carebandApi.getContacts(),
        carebandApi.getMyDevice(),
        carebandApi.getVitalsHistory(nextUser.id, { limit: 30 }),
        carebandApi.getAlertHistory(),
        carebandApi.getActiveMonitoringSessions(),
      ]);

    if (meRes.status === 'fulfilled' && meRes.value) {
      const payload = meRes.value as any;
      const meUser: UserProfile = payload.user || payload;
      const pp: PatientProfile | null =
        payload.patientProfile || meUser.patientProfile || null;
      const rawCode =
        payload.activeMonitoringCode ?? meUser.activeBandCode ?? null;
      const activeCode: string | null =
        typeof rawCode === 'string'
          ? rawCode
          : typeof rawCode?.code === 'string'
          ? rawCode.code
          : null;

      let formattedDob = '';
      if (pp?.dateOfBirth) {
        const parsed = new Date(pp.dateOfBirth);
        if (!Number.isNaN(parsed.getTime())) {
          const months = [
            'Jan',
            'Feb',
            'Mar',
            'Apr',
            'May',
            'Jun',
            'Jul',
            'Aug',
            'Sep',
            'Oct',
            'Nov',
            'Dec',
          ];
          formattedDob = `${String(parsed.getDate()).padStart(2, '0')} ${
            months[parsed.getMonth()]
          } ${parsed.getFullYear()}`;
        } else {
          formattedDob = String(pp.dateOfBirth);
        }
      }

      setUser(prev => ({ ...(prev || nextUser), ...meUser }));
      setPersonalProfile({
        fullName: meUser.name || nextUser.name || '',
        dateOfBirth: formattedDob,
        gender: pp?.gender || '',
        bloodGroup: pp?.bloodGroup || '',
        phone: meUser.phone || pp?.phone || '',
        preferredHospitalName: pp?.preferredHospitalName || '',
        preferredHospitalPhone: pp?.preferredHospitalPhone || '',
        preferredHospitalAddr: pp?.preferredHospitalAddr || '',
        ambulanceServiceName: pp?.ambulanceServiceName || '',
        ambulancePhone: pp?.ambulancePhone || '',
      });
      if (activeCode) {
        setBandCode(activeCode);
      } else {
        const cachedCode = await tokenStorage.getBandCode();
        if (cachedCode) {
          setBandCodeState(cachedCode);
        }
      }
    }

    if (medRes.status === 'fulfilled' && medRes.value) {
      setMedicalProfile({
        conditions: medRes.value.conditions || [],
        currentIllnesses: medRes.value.currentIllnesses || [],
        allergies: medRes.value.allergies || [],
        medications: medRes.value.medications || [],
        medicalHistory: medRes.value.medicalHistory || '',
      });
    }

    if (contactsRes.status === 'fulfilled' && Array.isArray(contactsRes.value)) {
      setEmergencyContacts(contactsRes.value);
    }

    if (deviceRes.status === 'fulfilled' && deviceRes.value) {
      setConnectedDevice(prev =>
        prev?.status === 'CONNECTED'
          ? prev
          : { ...deviceRes.value, status: 'DISCONNECTED' },
      );
      if (deviceRes.value.batteryLevel !== null) {
        setBatteryLevel(deviceRes.value.batteryLevel);
      }
    }

    if (vitalsRes.status === 'fulfilled' && Array.isArray(vitalsRes.value)) {
      setVitalsHistory(vitalsRes.value);
    }

    if (alertsRes.status === 'fulfilled' && Array.isArray(alertsRes.value)) {
      setAlertHistory(alertsRes.value);
    }

    if (sessionsRes.status === 'fulfilled' && sessionsRes.value) {
      const combined = [
        ...(sessionsRes.value.monitoring || []),
        ...(sessionsRes.value.monitoredBy || []),
      ];
      setMonitoringSessions(combined);
    }
  }, []);

  const setSessionUser = useCallback(
    (
      nextUser: UserProfile | null,
      isDemo = false,
      googleProfile?: Partial<PatientProfile>,
    ) => {
      setUser(nextUser);
      setIsDemoMode(isDemo);
      if (nextUser) {
        setPersonalProfile(prev => ({
          ...prev,
          fullName: googleProfile?.fullName || nextUser.name || prev.fullName,
          dateOfBirth: googleProfile?.dateOfBirth || prev.dateOfBirth || '',
          gender: googleProfile?.gender || prev.gender || '',
          phone: googleProfile?.phone || nextUser.phone || prev.phone || '',
        }));
        if (nextUser.activeBandCode) {
          setBandCode(nextUser.activeBandCode);
        }
        if (!isDemo) {
          hydrateFromBackend(nextUser, googleProfile);
        }
      }
    },
    [hydrateFromBackend],
  );

  const triggerOfflineSmsFallback = useCallback(
    async (triggerLabel = 'Heart Rate: 124 bpm (High)') => {
      const recipients = collectEmergencyRecipients(
        emergencyContacts,
        personalProfile.preferredHospitalPhone,
        personalProfile.ambulancePhone,
      );
      if (recipients.length === 0) {
        throw new Error(
          'No emergency phone numbers configured. Add a relative, hospital, or ambulance number first.',
        );
      }

      const smsPayload = {
        patientName: personalProfile.fullName || user?.name || 'CareBand User',
        triggerLabel,
        vitals: latestVitals,
        location,
        recipients,
      };

      if (permissionPrefs.sms) {
        try {
          const result = await sendDirectEmergencySms(smsPayload);
          if (result.sentCount > 0) {
            setActiveAlert(prev =>
              prev
                ? {
                    ...prev,
                    smsRelativesSent: emergencyContacts.length > 0,
                    smsHospitalSent: Boolean(
                      personalProfile.preferredHospitalPhone,
                    ),
                    smsAmbulanceSent: Boolean(personalProfile.ambulancePhone),
                  }
                : prev,
            );
            return;
          }
        } catch {
          // Fall back to SMS composer if direct send fails
        }
      }

      await openOfflineSmsComposer(smsPayload);
    },
    [
      emergencyContacts,
      latestVitals,
      location,
      permissionPrefs.sms,
      personalProfile,
      user,
    ],
  );

  const triggerEmergencyAlert = useCallback(
    async (options?: {
      triggerMetric?: string;
      triggerValue?: string;
      isManualSos?: boolean;
    }): Promise<EmergencyAlert> => {
      const metric = options?.triggerMetric || 'Heart Rate';
      const value = options?.triggerValue || '124 bpm (High)';
      const triggerLabel = `${metric}: ${value}`;

      let smsRelativesSent = false;
      let smsHospitalSent = false;
      let smsAmbulanceSent = false;

      if (permissionPrefs.sms) {
        const recipients = collectEmergencyRecipients(
          emergencyContacts,
          personalProfile.preferredHospitalPhone,
          personalProfile.ambulancePhone,
        );
        if (recipients.length > 0) {
          try {
            const result = await sendDirectEmergencySms({
              patientName:
                personalProfile.fullName || user?.name || 'CareBand User',
              triggerLabel,
              vitals: latestVitals,
              location,
              recipients,
            });
            const failedSet = new Set(result.failed || []);
            smsRelativesSent = emergencyContacts.some(
              c => c.phone?.trim() && !failedSet.has(c.phone.trim()),
            );
            smsHospitalSent = Boolean(
              personalProfile.preferredHospitalPhone?.trim() &&
                !failedSet.has(personalProfile.preferredHospitalPhone.trim()),
            );
            smsAmbulanceSent = Boolean(
              personalProfile.ambulancePhone?.trim() &&
                !failedSet.has(personalProfile.ambulancePhone.trim()),
            );
          } catch {
            // Leave flags false if direct SMS fails
          }
        }
      }

      const fallbackAlert: EmergencyAlert = {
        id: `alert-${Date.now()}`,
        patientId: user?.id || 'demo-patient',
        type: options?.isManualSos ? 'MANUAL_SOS' : 'VITAL_THRESHOLD',
        status: 'OPEN',
        severity: 'HIGH',
        triggerMetric: metric,
        triggerValue: value,
        latitude: location?.latitude ?? null,
        longitude: location?.longitude ?? null,
        smsRelativesSent,
        smsHospitalSent,
        smsAmbulanceSent,
        triggeredAt: new Date().toISOString(),
      };

      try {
        const created = await carebandApi.createAlert({
          type: options?.isManualSos ? 'MANUAL_SOS' : 'VITAL_THRESHOLD',
          triggerMetric: metric,
          triggerValue: value,
          latitude: location?.latitude,
          longitude: location?.longitude,
        });
        const mergedAlert: EmergencyAlert = {
          ...created,
          smsRelativesSent,
          smsHospitalSent,
          smsAmbulanceSent,
        };
        setActiveAlert(mergedAlert);
        setAlertHistory(prev => [mergedAlert, ...prev]);
        return mergedAlert;
      } catch {
        await tokenStorage.queueOfflineAlert(fallbackAlert);
        setActiveAlert(fallbackAlert);
        setAlertHistory(prev => [fallbackAlert, ...prev]);
        return fallbackAlert;
      }
    },
    [
      emergencyContacts,
      latestVitals,
      location,
      permissionPrefs.sms,
      personalProfile,
      user,
    ],
  );

  const handleBlePacket = useCallback(
    async (packet: NormalizedVitalsPacket) => {
      setLastBlePacketAt(Date.now());
      if (packet.event === 'SOS') {
        const now = Date.now();
        if (now - lastBandSosRef.current > 5000) {
          lastBandSosRef.current = now;
          await triggerEmergencyAlert({
            isManualSos: true,
            triggerMetric: 'Band SOS Button',
            triggerValue: 'Pressed on VitalLink',
          });
          try {
            await triggerOfflineSmsFallback('Band SOS Button: Pressed on VitalLink');
          } catch {
            // No emergency contacts configured yet
          }
        }
        return;
      }

      const nextVitals: LatestVitals = {
        heartRate: packet.heartRate,
        spo2: packet.spo2,
        temperature: packet.temperature,
        bloodPressure: packet.bloodPressure ?? null,
        recordedAt: packet.recordedAt,
        source: packet.source,
      };

      setLatestVitals(nextVitals);
      if (packet.batteryLevel !== null) {
        setBatteryLevel(packet.batteryLevel);
      }

      if (packet.heartRate !== null) {
        setVitalsHistory(prev => [
          {
            id: `hr-${Date.now()}`,
            type: 'HEART_RATE',
            value: packet.heartRate,
            unit: 'bpm',
            source: packet.source,
            recordedAt: packet.recordedAt,
          },
          ...prev.slice(0, 29),
        ]);
      }

      await tokenStorage.cacheVitals(nextVitals);

      const uploadPayload = buildVitalsUploadRequest(packet);
      const now = Date.now();
      const shouldUpload =
        uploadPayload.readings.length > 0 &&
        now - lastVitalsUploadRef.current >= 3000;

      if (shouldUpload) {
        lastVitalsUploadRef.current = now;
        try {
          await carebandApi.uploadVitals(uploadPayload);
        } catch {
          // Offline or backend unavailable — check local thresholds below
        }
      }

      const breach = evaluateVitalThresholds(packet);
      if (breach && Date.now() - lastThresholdAlertRef.current > 60000) {
        lastThresholdAlertRef.current = Date.now();
        bleAdapter.sendCommand('VIBRATE').catch(() => {
          // Ignore write failure if device disconnected
        });
        await triggerEmergencyAlert({
          triggerMetric: breach.metric,
          triggerValue: breach.value,
        });
        try {
          await triggerOfflineSmsFallback(breach.label);
        } catch {
          // No emergency contacts configured yet
        }
      }
    },
    [triggerEmergencyAlert, triggerOfflineSmsFallback],
  );

  const startBleStream = useCallback(
    async (deviceId: string) => {
      connectedBleDeviceIdRef.current = deviceId;
      setBleNotice(null);
      setLastBlePacketAt(null);
      await bleAdapter.connectAndSubscribe(
        deviceId,
        packet => {
          handleBlePacket(packet);
        },
        () => {
          connectedBleDeviceIdRef.current = null;
          setBleConnectedAt(null);
          setConnectedDevice(prev =>
            prev ? { ...prev, status: 'DISCONNECTED' } : null,
          );
          setBleNotice({
            id: Date.now(),
            message:
              'VitalLink disconnected. Open Settings → Rescan to reconnect.',
            severity: 'error',
          });
        },
        err => {
          setBleNotice({
            id: Date.now(),
            message: `Bluetooth issue: ${err.message}`,
            severity: 'error',
          });
        },
      );
      setBleConnectedAt(Date.now());
    },
    [handleBlePacket],
  );

  const stopBleStream = useCallback(async () => {
    const targetId =
      connectedBleDeviceIdRef.current || connectedDevice?.deviceIdentifier;
    connectedBleDeviceIdRef.current = null;
    setBleConnectedAt(null);
    if (targetId) {
      await bleAdapter.disconnect(targetId);
    }
  }, [connectedDevice]);

  const sendBandCommand = useCallback(async (command: string) => {
    await bleAdapter.sendCommand(command);
  }, []);

  const startMonitoringSession = useCallback(
    async ({
      code,
      patientUserId,
      patientName,
    }: {
      code: string;
      patientUserId: string;
      patientName?: string;
    }) => {
      setMonitoredCode(code);
      setMonitoredPatientId(patientUserId);
      setMonitoredPatientName(patientName || null);
      setIsSocketLive(true);

      try {
        const [vitalsRes, latestLoc, alertsRes] = await Promise.all([
          carebandApi.getLatestVitals(patientUserId),
          carebandApi.getLatestLocation(patientUserId),
          carebandApi.getAlertHistory(),
        ]);

        const rawVitals = vitalsRes as any;
        if (rawVitals?.latest && typeof rawVitals.latest === 'object') {
          const latestMap = rawVitals.latest;
          const hr = latestMap.HEART_RATE?.value ?? null;
          const spo2 = latestMap.SPO2?.value ?? null;
          const temp = latestMap.TEMPERATURE?.value ?? null;
          const bp = latestMap.BLOOD_PRESSURE;
          setMonitoredVitals({
            heartRate: hr,
            spo2,
            temperature: temp,
            bloodPressure: bp
              ? {
                  systolic: bp.systolic ?? 120,
                  diastolic: bp.diastolic ?? 80,
                  isSimulated: true,
                }
              : null,
            recordedAt:
              latestMap.HEART_RATE?.recordedAt ||
              latestMap.SPO2?.recordedAt ||
              new Date().toISOString(),
            source: latestMap.HEART_RATE?.source || 'BLE_DEVICE',
          });
        } else if (Array.isArray(rawVitals) && rawVitals.length > 0) {
          const hr =
            rawVitals.find((r: any) => r.type === 'HEART_RATE')?.value ?? null;
          const spo2 =
            rawVitals.find((r: any) => r.type === 'SPO2')?.value ?? null;
          const temp =
            rawVitals.find((r: any) => r.type === 'TEMPERATURE')?.value ?? null;
          const bp = rawVitals.find((r: any) => r.type === 'BLOOD_PRESSURE');
          setMonitoredVitals({
            heartRate: hr,
            spo2,
            temperature: temp,
            bloodPressure: bp
              ? {
                  systolic: bp.systolic ?? 120,
                  diastolic: bp.diastolic ?? 80,
                  isSimulated: true,
                }
              : null,
            recordedAt: new Date().toISOString(),
            source: 'BLE_DEVICE',
          });
        }
        if (latestLoc && typeof latestLoc.latitude === 'number') {
          setMonitoredLocation(latestLoc);
        }
        const alertsList = Array.isArray(alertsRes)
          ? alertsRes
          : (alertsRes as any)?.alerts;
        if (Array.isArray(alertsList)) {
          setMonitoredAlerts(alertsList);
        }
      } catch {
        // Ignore initial fetch errors; live socket will update when data arrives
      }

      await socketClient.connect(patientUserId, {
        onConnect: () => setIsSocketLive(true),
        onDisconnect: () => setIsSocketLive(false),
        onVitalsUpdate: event => {
          if (event.latest) {
            setMonitoredVitals(event.latest);
          } else if (event.readings) {
            setMonitoredVitals(prev => {
              const next = { ...prev, recordedAt: event.recordedAt };
              event.readings?.forEach(r => {
                if (r.type === 'HEART_RATE' && r.value !== undefined) {
                  next.heartRate = r.value;
                } else if (r.type === 'SPO2' && r.value !== undefined) {
                  next.spo2 = r.value;
                } else if (r.type === 'TEMPERATURE' && r.value !== undefined) {
                  next.temperature = r.value;
                } else if (r.type === 'BLOOD_PRESSURE') {
                  next.bloodPressure = {
                    systolic: r.systolic ?? 120,
                    diastolic: r.diastolic ?? 80,
                    isSimulated: true,
                  };
                }
              });
              return next;
            });
          }
        },
        onLocationUpdate: event => {
          setMonitoredLocation({
            latitude: event.latitude,
            longitude: event.longitude,
            accuracy: event.accuracy,
            recordedAt: event.recordedAt,
          });
        },
        onDeviceStatus: event => {
          if (event.batteryLevel !== null) {
            setMonitoredBattery(event.batteryLevel);
          }
        },
        onAlertCreated: alert => {
          setMonitoredAlerts(prev => [alert, ...prev]);
          setActiveAlert(alert);
        },
        onSmsStatus: smsEvent => {
          setActiveAlert(prev =>
            prev && prev.id === smsEvent.alertId
              ? {
                  ...prev,
                  smsRelativesSent: smsEvent.smsRelativesSent,
                  smsHospitalSent: smsEvent.smsHospitalSent,
                  smsAmbulanceSent: smsEvent.smsAmbulanceSent,
                }
              : prev,
          );
        },
      });
    },
    [],
  );

  const stopMonitoringSession = useCallback(() => {
    socketClient.disconnect();
    setIsSocketLive(false);
    setMonitoredPatientId(null);
    setMonitoredPatientName(null);
  }, []);

  const signOut = useCallback(() => {
    stopBleStream().catch(() => {
      // Ignore disconnect error on sign-out
    });
    socketClient.disconnect();
    setUser(null);
  }, [stopBleStream]);

  useEffect(() => {
    return () => {
      socketClient.disconnect();
    };
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        isDemoMode,
        setSessionUser,
        permissionPrefs,
        setPermissionPref,
        connectedDevice,
        setConnectedDevice,
        bandCode,
        setBandCode,
        personalProfile,
        setPersonalProfile,
        medicalProfile,
        setMedicalProfile,
        emergencyContacts,
        setEmergencyContacts,
        latestVitals,
        batteryLevel,
        location,
        setLocation,
        vitalsHistory,
        alertHistory,
        monitoringSessions,
        setMonitoringSessions,
        startBleStream,
        stopBleStream,
        sendBandCommand,
        bleNotice,
        clearBleNotice,
        lastBlePacketAt,
        bleConnectedAt,
        monitoredCode,
        monitoredPatientId,
        monitoredPatientName,
        monitoredVitals,
        monitoredBattery,
        monitoredLocation,
        monitoredAlerts,
        isSocketLive,
        startMonitoringSession,
        stopMonitoringSession,
        activeAlert,
        setActiveAlert,
        triggerEmergencyAlert,
        triggerOfflineSmsFallback,
        signOut,
      }}>
      {children}
    </AppContext.Provider>
  );
};

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return ctx;
}
