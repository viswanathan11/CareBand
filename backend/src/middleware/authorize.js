const { prisma } = require('../config/database');
const { AppError } = require('./errorHandler');

async function canAccessPatient(requesterUserId, targetPatientUserId) {
  if (!requesterUserId || !targetPatientUserId) {
    return { allowed: false, isOwner: false, patientProfile: null };
  }

  let patientProfile = await prisma.patientProfile.findUnique({
    where: { userId: targetPatientUserId },
  });

  if (requesterUserId === targetPatientUserId) {
    if (!patientProfile) {
      const userExists = await prisma.user.findUnique({
        where: { id: targetPatientUserId },
        select: { id: true },
      });
      if (!userExists) {
        return { allowed: false, isOwner: false, patientProfile: null };
      }
      patientProfile = await prisma.patientProfile.create({
        data: { userId: targetPatientUserId },
      });
    }
    return { allowed: true, isOwner: true, patientProfile };
  }

  if (!patientProfile) {
    return { allowed: false, isOwner: false, patientProfile: null };
  }

  const activeSession = await prisma.monitoringSession.findFirst({
    where: {
      patientId: patientProfile.id,
      monitorUserId: requesterUserId,
      isActive: true,
    },
  });

  return {
    allowed: Boolean(activeSession),
    isOwner: false,
    patientProfile,
  };
}

function authorizePatientAccess(paramName = 'userId') {
  return async (req, res, next) => {
    try {
      const targetUserId = req.params[paramName];
      const { allowed, isOwner, patientProfile } = await canAccessPatient(
        req.user.id,
        targetUserId
      );

      if (!patientProfile) {
        return next(new AppError('Patient profile not found', 404, 'PATIENT_NOT_FOUND'));
      }

      if (!allowed) {
        return next(
          new AppError(
            'You are not authorized to access this patient data',
            403,
            'FORBIDDEN'
          )
        );
      }

      req.targetPatientProfile = patientProfile;
      req.isPatientOwner = isOwner;
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

module.exports = {
  canAccessPatient,
  authorizePatientAccess,
};
