const { prisma } = require('../../config/database');
const env = require('../../config/environment');
const { AppError } = require('../../middleware/errorHandler');
const { ensurePatientProfile } = require('../users/patientProfile.helper');
const { emitVitalsUpdate, emitDeviceStatus } = require('../../sockets/socketManager');
const { createThresholdAlertIfNeeded } = require('../alerts/alerts.service');

const VITAL_TYPES = ['HEART_RATE', 'SPO2', 'TEMPERATURE', 'BLOOD_PRESSURE'];

function evaluateThresholds(reading) {
  switch (reading.type) {
    case 'HEART_RATE': {
      if (reading.value == null) return null;
      if (reading.value > 120) {
        return {
          triggerMetric: 'HEART_RATE',
          triggerValue: `${reading.value} ${reading.unit}`,
          severity: reading.value >= 140 ? 'CRITICAL' : 'HIGH',
        };
      }
      if (reading.value < 50) {
        return {
          triggerMetric: 'HEART_RATE',
          triggerValue: `${reading.value} ${reading.unit}`,
          severity: reading.value <= 40 ? 'CRITICAL' : 'HIGH',
        };
      }
      return null;
    }
    case 'SPO2': {
      if (reading.value == null) return null;
      if (reading.value < 92) {
        return {
          triggerMetric: 'SPO2',
          triggerValue: `${reading.value}${reading.unit}`,
          severity: reading.value < 88 ? 'CRITICAL' : 'HIGH',
        };
      }
      return null;
    }
    case 'TEMPERATURE': {
      if (reading.value == null) return null;
      if (reading.value > 38.5 || reading.value < 35.0) {
        return {
          triggerMetric: 'TEMPERATURE',
          triggerValue: `${reading.value} ${reading.unit}`,
          severity: reading.value >= 39.5 || reading.value <= 34.0 ? 'CRITICAL' : 'HIGH',
        };
      }
      return null;
    }
    case 'BLOOD_PRESSURE': {
      if (reading.systolic == null || reading.diastolic == null) return null;
      if (reading.systolic >= 160 || reading.diastolic >= 100 || reading.systolic < 85) {
        return {
          triggerMetric: 'BLOOD_PRESSURE',
          triggerValue: `${reading.systolic}/${reading.diastolic} ${reading.unit}`,
          severity: reading.systolic >= 180 || reading.diastolic >= 120 ? 'CRITICAL' : 'HIGH',
        };
      }
      return null;
    }
    default:
      return null;
  }
}

async function persistReadings(userId, payload) {
  const patientProfile = await ensurePatientProfile(userId);
  const recordedAt = payload.recordedAt ? new Date(payload.recordedAt) : new Date();
  const defaultSource = payload.source || 'BLE_DEVICE';
  const validatedBpHardware = Boolean(payload.validatedBpHardware);

  let device = await prisma.device.findUnique({
    where: { patientId: patientProfile.id },
  });

  if (device && (!payload.deviceIdentifier || device.deviceIdentifier === payload.deviceIdentifier)) {
    const now = new Date();
    device = await prisma.device.update({
      where: { id: device.id },
      data: {
        status: 'CONNECTED',
        ...(payload.batteryLevel !== undefined ? { batteryLevel: payload.batteryLevel } : {}),
        lastSeenAt: now,
      },
    });

    if (payload.batteryLevel !== undefined) {
      emitDeviceStatus(userId, {
        deviceId: device.id,
        deviceIdentifier: device.deviceIdentifier,
        deviceName: device.deviceName,
        status: device.status,
        batteryLevel: device.batteryLevel,
        lastSeenAt: device.lastSeenAt,
      });
    }
  }

  const createdReadings = [];
  for (const item of payload.readings) {
    const effectiveSource =
      item.type === 'BLOOD_PRESSURE' && !validatedBpHardware
        ? 'SIMULATED'
        : item.source || defaultSource;

    const itemRecordedAt = item.recordedAt ? new Date(item.recordedAt) : recordedAt;

    if (item.idempotencyKey) {
      const existing = await prisma.vitalReading.findUnique({
        where: { idempotencyKey: item.idempotencyKey },
      });
      if (existing) {
        createdReadings.push(existing);
        continue;
      }
    }

    const reading = await prisma.vitalReading.create({
      data: {
        patientId: patientProfile.id,
        deviceId: device?.id || null,
        type: item.type,
        value: item.value ?? null,
        systolic: item.systolic ?? null,
        diastolic: item.diastolic ?? null,
        unit: item.unit,
        source: effectiveSource,
        idempotencyKey: item.idempotencyKey || null,
        recordedAt: itemRecordedAt,
      },
    });
    createdReadings.push(reading);
  }

  emitVitalsUpdate(userId, {
    patientUserId: userId,
    recordedAt: recordedAt.toISOString(),
    source: defaultSource,
    readings: createdReadings,
  });

  const triggeredAlerts = [];
  for (const reading of createdReadings) {
    const breach = evaluateThresholds(reading);
    if (breach) {
      const alert = await createThresholdAlertIfNeeded(patientProfile, userId, breach);
      if (alert) {
        triggeredAlerts.push(alert);
      }
    }
  }

  return {
    readings: createdReadings,
    triggeredAlerts,
  };
}

async function ingestVitals(userId, payload) {
  return persistReadings(userId, payload);
}

async function simulateVitals(userId, payload = {}) {
  if (env.NODE_ENV === 'production') {
    throw new AppError(
      'Vitals simulation endpoint is disabled in production',
      403,
      'SIMULATION_DISABLED'
    );
  }

  const mode = payload.mode || 'normal';
  const now = new Date();

  const defaultReadings =
    mode === 'critical'
      ? [
          { type: 'HEART_RATE', value: 124, unit: 'bpm', source: 'SIMULATED' },
          { type: 'SPO2', value: 89, unit: '%', source: 'SIMULATED' },
          { type: 'TEMPERATURE', value: 38.9, unit: '°C', source: 'SIMULATED' },
          {
            type: 'BLOOD_PRESSURE',
            systolic: 165,
            diastolic: 102,
            unit: 'mmHg',
            source: 'SIMULATED',
          },
        ]
      : [
          { type: 'HEART_RATE', value: 76, unit: 'bpm', source: 'SIMULATED' },
          { type: 'SPO2', value: 98, unit: '%', source: 'SIMULATED' },
          { type: 'TEMPERATURE', value: 36.7, unit: '°C', source: 'SIMULATED' },
          {
            type: 'BLOOD_PRESSURE',
            systolic: 118,
            diastolic: 78,
            unit: 'mmHg',
            source: 'SIMULATED',
          },
        ];

  const readings =
    Array.isArray(payload.readings) && payload.readings.length > 0
      ? payload.readings.map((r) => ({ ...r, source: 'SIMULATED' }))
      : defaultReadings;

  return persistReadings(userId, {
    recordedAt: now.toISOString(),
    source: 'SIMULATED',
    readings,
  });
}

async function getLatestVitals(patientProfile) {
  const results = await Promise.all(
    VITAL_TYPES.map((type) =>
      prisma.vitalReading.findFirst({
        where: { patientId: patientProfile.id, type },
        orderBy: { recordedAt: 'desc' },
      })
    )
  );

  const latest = {};
  VITAL_TYPES.forEach((type, idx) => {
    latest[type] = results[idx] || null;
  });

  return { latest };
}

async function getVitalsHistory(patientProfile, query) {
  const page = query.page ?? 1;
  const limit = query.limit ?? 50;
  const skip = (page - 1) * limit;

  const where = {
    patientId: patientProfile.id,
    ...(query.type ? { type: query.type } : {}),
  };

  if (query.from || query.to) {
    where.recordedAt = {
      ...(query.from ? { gte: new Date(query.from) } : {}),
      ...(query.to ? { lte: new Date(query.to) } : {}),
    };
  }

  const [readings, total] = await Promise.all([
    prisma.vitalReading.findMany({
      where,
      orderBy: { recordedAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.vitalReading.count({ where }),
  ]);

  return {
    readings,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

module.exports = {
  ingestVitals,
  simulateVitals,
  getLatestVitals,
  getVitalsHistory,
};
