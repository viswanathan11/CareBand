const { prisma } = require('../../config/database');
const { AppError } = require('../../middleware/errorHandler');

async function ensurePatientProfile(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true },
  });
  if (!user) {
    throw new AppError('User account not found. Please sign in again.', 401, 'USER_NOT_FOUND');
  }
  return prisma.patientProfile.upsert({
    where: { userId },
    update: {},
    create: { userId },
  });
}

module.exports = { ensurePatientProfile };
