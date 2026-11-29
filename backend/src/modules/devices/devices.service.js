const { prisma } = require('../../config/database');
const { AppError } = require('../../middleware/errorHandler');
const { ensurePatientProfile } = require('../users/patientProfile.helper');
const { emitDeviceStatus } = require('../../sockets/socketManager');

async function registerDevice(userId, { deviceIdentifier, deviceName, batteryLevel }) {
  const patientProfile = await ensurePatientProfile(userId);

  const existingByIdentifier = await prisma.device.findUnique({
    where: { deviceIdentifier },
  });

  if (existingByIdentifier && existingByIdentifier.patientId !== patientProfile.id) {
    throw new AppError(
      'This device identifier is already registered to another patient',
      409,
      'DEVICE_ALREADY_REGISTERED'
    );
  }

  const now = new Date();
  const device = await prisma.device.upsert({
    where: { patientId: patientProfile.id },
    update: {
      deviceIdentifier,
      deviceName,
      batteryLevel: batteryLevel !== undefined ? batteryLevel : undefined,
      status: 'REGISTERED',
      lastSeenAt: now,
    },
    create: {
      patientId: patientProfile.id,
      deviceIdentifier,
      deviceName,
      batteryLevel: batteryLevel ?? null,
      status: 'REGISTERED',
      lastSeenAt: now,
    },
  });

  emitDeviceStatus(userId, {
    deviceId: device.id,
    deviceIdentifier: device.deviceIdentifier,
    deviceName: device.deviceName,
    status: device.status,
    batteryLevel: device.batteryLevel,
    lastSeenAt: device.lastSeenAt,
  });

  return { device };
}

async function getMyDevice(userId) {
  const patientProfile = await ensurePatientProfile(userId);
  const device = await prisma.device.findUnique({
    where: { patientId: patientProfile.id },
  });

  return { device: device || null };
}

async function updateDeviceStatus(userId, { status, batteryLevel }) {
  const patientProfile = await ensurePatientProfile(userId);
  const existing = await prisma.device.findUnique({
    where: { patientId: patientProfile.id },
  });

  if (!existing) {
    throw new AppError('No registered device found for this patient', 404, 'DEVICE_NOT_FOUND');
  }

  const device = await prisma.device.update({
    where: { id: existing.id },
    data: {
      status,
      ...(batteryLevel !== undefined ? { batteryLevel } : {}),
      lastSeenAt: new Date(),
    },
  });

  emitDeviceStatus(userId, {
    deviceId: device.id,
    deviceIdentifier: device.deviceIdentifier,
    deviceName: device.deviceName,
    status: device.status,
    batteryLevel: device.batteryLevel,
    lastSeenAt: device.lastSeenAt,
  });

  return { device };
}

async function unregisterDevice(userId, deviceId) {
  const patientProfile = await ensurePatientProfile(userId);
  const device = await prisma.device.findUnique({
    where: { id: deviceId },
  });

  if (!device) {
    throw new AppError('Device not found', 404, 'DEVICE_NOT_FOUND');
  }

  if (device.patientId !== patientProfile.id) {
    throw new AppError('You are not authorized to unregister this device', 403, 'FORBIDDEN');
  }

  await prisma.device.delete({
    where: { id: deviceId },
  });

  emitDeviceStatus(userId, {
    deviceId: device.id,
    deviceIdentifier: device.deviceIdentifier,
    status: 'DISCONNECTED',
    unregistered: true,
    lastSeenAt: new Date(),
  });

  return { message: 'Device unregistered successfully', deviceId };
}

module.exports = {
  registerDevice,
  getMyDevice,
  updateDeviceStatus,
  unregisterDevice,
};
