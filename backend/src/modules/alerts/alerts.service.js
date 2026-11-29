const { prisma } = require('../../config/database');
const { AppError } = require('../../middleware/errorHandler');
const { canAccessPatient } = require('../../middleware/authorize');
const { ensurePatientProfile } = require('../users/patientProfile.helper');
const { emitAlertCreated } = require('../../sockets/socketManager');
const { dispatchEmergencyNotifications } = require('../notifications/notification.service');

async function resolveCoordinates(patientId, latitude, longitude) {
  if (latitude !== undefined && longitude !== undefined) {
    return { latitude, longitude };
  }

  const latestLocation = await prisma.location.findFirst({
    where: { patientId },
    orderBy: { recordedAt: 'desc' },
  });

  return {
    latitude: latitude ?? latestLocation?.latitude ?? null,
    longitude: longitude ?? latestLocation?.longitude ?? null,
  };
}

async function createAlert(userId, payload) {
  const patientProfile = await ensurePatientProfile(userId);
  const coords = await resolveCoordinates(
    patientProfile.id,
    payload.latitude,
    payload.longitude
  );

  const alert = await prisma.emergencyAlert.create({
    data: {
      patientId: patientProfile.id,
      type: payload.type || 'MANUAL_SOS',
      severity: payload.severity || 'HIGH',
      triggerMetric: payload.triggerMetric || null,
      triggerValue: payload.triggerValue || null,
      latitude: coords.latitude,
      longitude: coords.longitude,
    },
  });

  emitAlertCreated(userId, alert);

  const updatedAlert = await dispatchEmergencyNotifications(alert, userId, patientProfile);
  return { alert: updatedAlert };
}

async function createThresholdAlertIfNeeded(patientProfile, patientUserId, breach) {
  const cooldownCutoff = new Date(Date.now() - 5 * 60 * 1000);
  const recentOpen = await prisma.emergencyAlert.findFirst({
    where: {
      patientId: patientProfile.id,
      type: 'VITAL_THRESHOLD',
      status: 'OPEN',
      triggerMetric: breach.triggerMetric,
      triggeredAt: { gte: cooldownCutoff },
    },
  });

  if (recentOpen) {
    return recentOpen;
  }

  const coords = await resolveCoordinates(patientProfile.id);

  const alert = await prisma.emergencyAlert.create({
    data: {
      patientId: patientProfile.id,
      type: 'VITAL_THRESHOLD',
      severity: breach.severity || 'HIGH',
      triggerMetric: breach.triggerMetric,
      triggerValue: breach.triggerValue,
      latitude: coords.latitude,
      longitude: coords.longitude,
    },
  });

  emitAlertCreated(patientUserId, alert);
  return dispatchEmergencyNotifications(alert, patientUserId, patientProfile);
}

async function getAlertHistory(requesterUserId, query) {
  const targetUserId = query.userId || requesterUserId;
  const { allowed, patientProfile } = await canAccessPatient(requesterUserId, targetUserId);

  if (!patientProfile) {
    throw new AppError('Patient profile not found', 404, 'PATIENT_NOT_FOUND');
  }
  if (!allowed) {
    throw new AppError('You are not authorized to view these alerts', 403, 'FORBIDDEN');
  }

  const limit = query.limit ?? 50;
  const alerts = await prisma.emergencyAlert.findMany({
    where: {
      patientId: patientProfile.id,
      ...(query.status ? { status: query.status } : {}),
    },
    orderBy: { triggeredAt: 'desc' },
    take: limit,
  });

  return { alerts };
}

async function getAlertById(requesterUserId, alertId) {
  const alert = await prisma.emergencyAlert.findUnique({
    where: { id: alertId },
    include: {
      patient: {
        select: { userId: true },
      },
    },
  });

  if (!alert) {
    throw new AppError('Alert not found', 404, 'ALERT_NOT_FOUND');
  }

  const { allowed } = await canAccessPatient(requesterUserId, alert.patient.userId);
  if (!allowed) {
    throw new AppError('You are not authorized to access this alert', 403, 'FORBIDDEN');
  }

  const { patient, ...alertData } = alert;
  return { alert: alertData };
}

async function acknowledgeAlert(requesterUserId, alertId) {
  const existing = await prisma.emergencyAlert.findUnique({
    where: { id: alertId },
    include: {
      patient: {
        select: { userId: true },
      },
    },
  });

  if (!existing) {
    throw new AppError('Alert not found', 404, 'ALERT_NOT_FOUND');
  }

  const { allowed } = await canAccessPatient(requesterUserId, existing.patient.userId);
  if (!allowed) {
    throw new AppError('You are not authorized to acknowledge this alert', 403, 'FORBIDDEN');
  }

  const alert = await prisma.emergencyAlert.update({
    where: { id: alertId },
    data: {
      status: 'ACKNOWLEDGED',
      acknowledgedAt: existing.acknowledgedAt || new Date(),
    },
  });

  return { alert };
}

module.exports = {
  createAlert,
  createThresholdAlertIfNeeded,
  getAlertHistory,
  getAlertById,
  acknowledgeAlert,
};
