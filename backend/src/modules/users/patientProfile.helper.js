const { prisma } = require('../../config/database');

async function ensurePatientProfile(userId) {
  return prisma.patientProfile.upsert({
    where: { userId },
    update: {},
    create: { userId },
  });
}

module.exports = { ensurePatientProfile };
