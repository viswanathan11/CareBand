const { PrismaClient } = require('@prisma/client');
const env = require('./environment');

const prisma = new PrismaClient({
  log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});

async function disconnectDatabase() {
  await prisma.$disconnect();
}

module.exports = {
  prisma,
  disconnectDatabase,
};
