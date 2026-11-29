const { prisma } = require('../../config/database');
const { AppError } = require('../../middleware/errorHandler');
const { canAccessPatient } = require('../../middleware/authorize');
const { ensurePatientProfile } = require('../users/patientProfile.helper');

async function requestAmbulance(userId, { alertId, latitude, longitude }) {
  const patientProfile = await ensurePatientProfile(userId);

  let lat = latitude;
  let lng = longitude;

  if (lat === undefined || lng === undefined) {
    const latestLocation = await prisma.location.findFirst({
      where: { patientId: patientProfile.id },
      orderBy: { recordedAt: 'desc' },
    });
    if (latestLocation) {
      lat = lat ?? latestLocation.latitude;
      lng = lng ?? latestLocation.longitude;
    }
  }

  if (lat === undefined || lng === undefined) {
    throw new AppError(
      'Pickup latitude and longitude are required (no prior location found)',
      400,
      'COORDINATES_REQUIRED'
    );
  }

  if (alertId) {
    const alert = await prisma.emergencyAlert.findUnique({
      where: { id: alertId },
      select: { id: true, patientId: true },
    });
    if (!alert || alert.patientId !== patientProfile.id) {
      throw new AppError('Referenced alert not found for this patient', 404, 'ALERT_NOT_FOUND');
    }
  }

  const request = await prisma.ambulanceRequest.create({
    data: {
      patientId: patientProfile.id,
      alertId: alertId ?? null,
      latitude: lat,
      longitude: lng,
      status: 'REQUESTED',
    },
  });

  return {
    request,
    dispatchInfo: {
      ambulanceServiceName: patientProfile.ambulanceServiceName,
      ambulancePhone: patientProfile.ambulancePhone,
      preferredHospitalName: patientProfile.preferredHospitalName,
      preferredHospitalPhone: patientProfile.preferredHospitalPhone,
      preferredHospitalAddr: patientProfile.preferredHospitalAddr,
    },
  };
}

async function getRequestStatus(requesterUserId, requestId) {
  const request = await prisma.ambulanceRequest.findUnique({
    where: { id: requestId },
    include: {
      patient: {
        select: {
          userId: true,
          ambulanceServiceName: true,
          ambulancePhone: true,
          preferredHospitalName: true,
        },
      },
    },
  });

  if (!request) {
    throw new AppError('Ambulance request not found', 404, 'REQUEST_NOT_FOUND');
  }

  const { allowed } = await canAccessPatient(requesterUserId, request.patient.userId);
  if (!allowed) {
    throw new AppError('You are not authorized to view this ambulance request', 403, 'FORBIDDEN');
  }

  const { patient, ...requestData } = request;
  return {
    request: requestData,
    dispatchInfo: {
      ambulanceServiceName: patient.ambulanceServiceName,
      ambulancePhone: patient.ambulancePhone,
      preferredHospitalName: patient.preferredHospitalName,
    },
  };
}

module.exports = {
  requestAmbulance,
  getRequestStatus,
};
