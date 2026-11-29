const { prisma } = require('../../config/database');
const { AppError } = require('../../middleware/errorHandler');
const { ensurePatientProfile } = require('./patientProfile.helper');

async function getCurrentUser(userId) {
  await ensurePatientProfile(userId);

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      patientProfile: {
        include: {
          medicalRecord: true,
          device: true,
          monitoringCodes: {
            where: {
              isActive: true,
              OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
            },
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: {
              id: true,
              isActive: true,
              createdAt: true,
              expiresAt: true,
            },
          },
        },
      },
    },
  });

  if (!user) {
    throw new AppError('User account not found', 404, 'USER_NOT_FOUND');
  }

  const activeMonitoringCode = user.patientProfile?.monitoringCodes?.[0] || null;
  if (user.patientProfile) {
    delete user.patientProfile.monitoringCodes;
  }

  return {
    user: {
      id: user.id,
      firebaseUid: user.firebaseUid,
      email: user.email,
      name: user.name,
      phone: user.phone,
      avatarUrl: user.avatarUrl,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
    patientProfile: user.patientProfile,
    activeMonitoringCode,
  };
}

async function upsertUserProfile(userId, payload) {
  const userUpdates = {};
  if (payload.name !== undefined) userUpdates.name = payload.name;
  if (payload.phone !== undefined) userUpdates.phone = payload.phone;
  if (payload.avatarUrl !== undefined) userUpdates.avatarUrl = payload.avatarUrl;
  if (payload.fcmToken !== undefined) userUpdates.fcmToken = payload.fcmToken;

  const profileData = {};
  if (payload.dateOfBirth !== undefined) {
    profileData.dateOfBirth = payload.dateOfBirth ? new Date(payload.dateOfBirth) : null;
  }
  if (payload.gender !== undefined) profileData.gender = payload.gender;
  if (payload.bloodGroup !== undefined) profileData.bloodGroup = payload.bloodGroup;
  if (payload.preferredHospitalName !== undefined) {
    profileData.preferredHospitalName = payload.preferredHospitalName;
  }
  if (payload.preferredHospitalPhone !== undefined) {
    profileData.preferredHospitalPhone = payload.preferredHospitalPhone;
  }
  if (payload.preferredHospitalAddr !== undefined) {
    profileData.preferredHospitalAddr = payload.preferredHospitalAddr;
  }
  if (payload.ambulanceServiceName !== undefined) {
    profileData.ambulanceServiceName = payload.ambulanceServiceName;
  }
  if (payload.ambulancePhone !== undefined) {
    profileData.ambulancePhone = payload.ambulancePhone;
  }

  return prisma.$transaction(async (tx) => {
    const user =
      Object.keys(userUpdates).length > 0
        ? await tx.user.update({ where: { id: userId }, data: userUpdates })
        : await tx.user.findUniqueOrThrow({ where: { id: userId } });

    const patientProfile = await tx.patientProfile.upsert({
      where: { userId },
      update: profileData,
      create: {
        userId,
        ...profileData,
      },
    });

    return {
      user: {
        id: user.id,
        firebaseUid: user.firebaseUid,
        email: user.email,
        name: user.name,
        phone: user.phone,
        avatarUrl: user.avatarUrl,
      },
      patientProfile,
    };
  });
}

async function getMedicalProfile(userId) {
  const patientProfile = await ensurePatientProfile(userId);
  const medicalRecord = await prisma.medicalRecord.findUnique({
    where: { patientId: patientProfile.id },
  });

  return {
    medicalRecord: medicalRecord || {
      patientId: patientProfile.id,
      conditions: [],
      currentIllnesses: [],
      allergies: [],
      medications: [],
      medicalHistory: null,
    },
  };
}

async function upsertMedicalProfile(userId, payload) {
  const patientProfile = await ensurePatientProfile(userId);

  const data = {};
  if (payload.conditions !== undefined) data.conditions = payload.conditions;
  if (payload.currentIllnesses !== undefined) data.currentIllnesses = payload.currentIllnesses;
  if (payload.allergies !== undefined) data.allergies = payload.allergies;
  if (payload.medications !== undefined) data.medications = payload.medications;
  if (payload.medicalHistory !== undefined) data.medicalHistory = payload.medicalHistory;

  const medicalRecord = await prisma.medicalRecord.upsert({
    where: { patientId: patientProfile.id },
    update: data,
    create: {
      patientId: patientProfile.id,
      ...data,
    },
  });

  return { medicalRecord };
}

module.exports = {
  getCurrentUser,
  upsertUserProfile,
  getMedicalProfile,
  upsertMedicalProfile,
};
