const crypto = require('crypto');
const { prisma } = require('../../config/database');
const { AppError } = require('../../middleware/errorHandler');
const { ensurePatientProfile } = require('../users/patientProfile.helper');

function hashCode(code) {
  return crypto.createHash('sha256').update(code).digest('hex');
}

async function generateUniqueFiveDigitCode() {
  for (let attempt = 0; attempt < 15; attempt += 1) {
    const code = crypto.randomInt(10000, 100000).toString();
    const codeHash = hashCode(code);
    const conflict = await prisma.monitoringCode.findFirst({
      where: {
        codeHash,
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      select: { id: true },
    });
    if (!conflict) {
      return { code, codeHash };
    }
  }
  throw new AppError('Could not generate a unique monitoring code, please retry', 500, 'CODE_GENERATION_FAILED');
}

async function generateMonitoringCode(userId, { expiresInHours } = {}) {
  const patientProfile = await ensurePatientProfile(userId);
  const { code, codeHash } = await generateUniqueFiveDigitCode();

  const expiresAt = expiresInHours
    ? new Date(Date.now() + expiresInHours * 60 * 60 * 1000)
    : null;

  const created = await prisma.$transaction(async (tx) => {
    await tx.monitoringCode.updateMany({
      where: {
        patientId: patientProfile.id,
        isActive: true,
      },
      data: {
        isActive: false,
        revokedAt: new Date(),
      },
    });

    return tx.monitoringCode.create({
      data: {
        patientId: patientProfile.id,
        codeHash,
        isActive: true,
        expiresAt,
      },
    });
  });

  return {
    code,
    codeId: created.id,
    createdAt: created.createdAt,
    expiresAt: created.expiresAt,
  };
}

async function verifyMonitoringCode(monitorUserId, code) {
  const codeHash = hashCode(code);

  const monitoringCode = await prisma.monitoringCode.findFirst({
    where: {
      codeHash,
      isActive: true,
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    include: {
      patient: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              avatarUrl: true,
              phone: true,
            },
          },
        },
      },
    },
  });

  if (!monitoringCode) {
    throw new AppError('Invalid or expired 5-digit monitoring code', 400, 'INVALID_MONITORING_CODE');
  }

  if (monitoringCode.patient.userId === monitorUserId) {
    throw new AppError(
      'You cannot use your own monitoring code to monitor yourself',
      400,
      'SELF_MONITORING_NOT_ALLOWED'
    );
  }

  const session = await prisma.$transaction(async (tx) => {
    await tx.monitoringSession.updateMany({
      where: {
        patientId: monitoringCode.patientId,
        monitorUserId,
        isActive: true,
      },
      data: {
        isActive: false,
        revokedAt: new Date(),
      },
    });

    return tx.monitoringSession.create({
      data: {
        monitoringCodeId: monitoringCode.id,
        patientId: monitoringCode.patientId,
        monitorUserId,
        isActive: true,
      },
    });
  });

  return {
    session,
    patient: {
      id: monitoringCode.patient.id,
      userId: monitoringCode.patient.userId,
      user: monitoringCode.patient.user,
    },
  };
}

async function getActiveSessions(userId) {
  const patientProfile = await ensurePatientProfile(userId);

  const [monitoring, monitoredBy] = await Promise.all([
    prisma.monitoringSession.findMany({
      where: {
        monitorUserId: userId,
        isActive: true,
      },
      include: {
        patient: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
                phone: true,
              },
            },
            device: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.monitoringSession.findMany({
      where: {
        patientId: patientProfile.id,
        isActive: true,
      },
      include: {
        monitorUser: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
            phone: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  return {
    monitoring,
    monitoredBy,
  };
}

async function revokeSession(userId, sessionId) {
  const session = await prisma.monitoringSession.findUnique({
    where: { id: sessionId },
    include: {
      patient: {
        select: { userId: true },
      },
    },
  });

  if (!session) {
    throw new AppError('Monitoring session not found', 404, 'SESSION_NOT_FOUND');
  }

  const isMonitor = session.monitorUserId === userId;
  const isOwner = session.patient.userId === userId;
  if (!isMonitor && !isOwner) {
    throw new AppError('You are not authorized to revoke this session', 403, 'FORBIDDEN');
  }

  const updated = await prisma.monitoringSession.update({
    where: { id: sessionId },
    data: {
      isActive: false,
      revokedAt: new Date(),
    },
  });

  return {
    message: 'Monitoring session revoked',
    session: updated,
  };
}

module.exports = {
  generateMonitoringCode,
  verifyMonitoringCode,
  getActiveSessions,
  revokeSession,
};
