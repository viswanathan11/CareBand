const { prisma } = require('../../config/database');
const { AppError } = require('../../middleware/errorHandler');
const { ensurePatientProfile } = require('../users/patientProfile.helper');

async function listContacts(userId) {
  const patientProfile = await ensurePatientProfile(userId);
  const contacts = await prisma.emergencyContact.findMany({
    where: { patientId: patientProfile.id },
    orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
  });

  return { contacts };
}

async function createContact(userId, payload) {
  const patientProfile = await ensurePatientProfile(userId);

  const contact = await prisma.emergencyContact.create({
    data: {
      patientId: patientProfile.id,
      type: payload.type || 'RELATIVE',
      name: payload.name,
      relationship: payload.relationship ?? null,
      phone: payload.phone,
      isPrimary: payload.isPrimary ?? false,
    },
  });

  return { contact };
}

async function updateContact(userId, contactId, payload) {
  const patientProfile = await ensurePatientProfile(userId);
  const existing = await prisma.emergencyContact.findUnique({
    where: { id: contactId },
  });

  if (!existing) {
    throw new AppError('Emergency contact not found', 404, 'CONTACT_NOT_FOUND');
  }
  if (existing.patientId !== patientProfile.id) {
    throw new AppError('You are not authorized to update this contact', 403, 'FORBIDDEN');
  }

  const contact = await prisma.emergencyContact.update({
    where: { id: contactId },
    data: {
      ...(payload.type !== undefined ? { type: payload.type } : {}),
      ...(payload.name !== undefined ? { name: payload.name } : {}),
      ...(payload.relationship !== undefined ? { relationship: payload.relationship } : {}),
      ...(payload.phone !== undefined ? { phone: payload.phone } : {}),
      ...(payload.isPrimary !== undefined ? { isPrimary: payload.isPrimary } : {}),
    },
  });

  return { contact };
}

async function deleteContact(userId, contactId) {
  const patientProfile = await ensurePatientProfile(userId);
  const existing = await prisma.emergencyContact.findUnique({
    where: { id: contactId },
  });

  if (!existing) {
    throw new AppError('Emergency contact not found', 404, 'CONTACT_NOT_FOUND');
  }
  if (existing.patientId !== patientProfile.id) {
    throw new AppError('You are not authorized to delete this contact', 403, 'FORBIDDEN');
  }

  await prisma.emergencyContact.delete({
    where: { id: contactId },
  });

  return { message: 'Emergency contact deleted', contactId };
}

module.exports = {
  listContacts,
  createContact,
  updateContact,
  deleteContact,
};
