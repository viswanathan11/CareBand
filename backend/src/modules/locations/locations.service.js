const { prisma } = require('../../config/database');
const { ensurePatientProfile } = require('../users/patientProfile.helper');
const { emitLocationUpdate } = require('../../sockets/socketManager');

async function recordLocation(userId, { latitude, longitude, accuracy, recordedAt }) {
  const patientProfile = await ensurePatientProfile(userId);
  const timestamp = recordedAt ? new Date(recordedAt) : new Date();

  const location = await prisma.location.create({
    data: {
      patientId: patientProfile.id,
      latitude,
      longitude,
      accuracy: accuracy ?? null,
      recordedAt: timestamp,
    },
  });

  emitLocationUpdate(userId, {
    patientUserId: userId,
    latitude: location.latitude,
    longitude: location.longitude,
    accuracy: location.accuracy,
    recordedAt: location.recordedAt,
  });

  return { location };
}

async function getLatestLocation(patientProfile) {
  const location = await prisma.location.findFirst({
    where: { patientId: patientProfile.id },
    orderBy: { recordedAt: 'desc' },
  });

  return { location: location || null };
}

async function getLocationHistory(patientProfile, query) {
  const limit = query.limit ?? 50;
  const where = {
    patientId: patientProfile.id,
  };

  if (query.from || query.to) {
    where.recordedAt = {
      ...(query.from ? { gte: new Date(query.from) } : {}),
      ...(query.to ? { lte: new Date(query.to) } : {}),
    };
  }

  const locations = await prisma.location.findMany({
    where,
    orderBy: { recordedAt: 'desc' },
    take: limit,
  });

  return { locations };
}

module.exports = {
  recordLocation,
  getLatestLocation,
  getLocationHistory,
};
