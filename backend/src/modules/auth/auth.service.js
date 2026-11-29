const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { prisma } = require('../../config/database');
const env = require('../../config/environment');
const { verifyGoogleIdToken } = require('../../config/firebase');
const { AppError } = require('../../middleware/errorHandler');
const { ensurePatientProfile } = require('../users/patientProfile.helper');

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

function getRefreshTokenExpiryDate() {
  return new Date(Date.now() + env.REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60 * 1000);
}

async function authenticateWithGoogle({ idToken, fcmToken }) {
  const decoded = await verifyGoogleIdToken(idToken);
  const firebaseUid = decoded.uid;
  const email = decoded.email;

  if (!email) {
    throw new AppError(
      'Authenticated Google account does not have an email address',
      400,
      'EMAIL_REQUIRED'
    );
  }

  const displayName = decoded.name || email.split('@')[0];
  const avatarUrl = decoded.picture || null;

  const existingUser =
    (await prisma.user.findUnique({ where: { firebaseUid } })) ||
    (await prisma.user.findUnique({ where: { email } }));

  const user = existingUser
    ? await prisma.user.update({
        where: { id: existingUser.id },
        data: {
          firebaseUid,
          email,
          name: displayName,
          avatarUrl,
          ...(fcmToken ? { fcmToken } : {}),
        },
      })
    : await prisma.user.create({
        data: {
          firebaseUid,
          email,
          name: displayName,
          avatarUrl,
          fcmToken: fcmToken || null,
        },
      });

  await ensurePatientProfile(user.id);

  const accessToken = signAccessToken(user);
  const rawRefreshToken = crypto.randomBytes(64).toString('hex');

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(rawRefreshToken),
      expiresAt: getRefreshTokenExpiryDate(),
    },
  });

  return {
    accessToken,
    refreshToken: rawRefreshToken,
    user: {
      id: user.id,
      firebaseUid: user.firebaseUid,
      email: user.email,
      name: user.name,
      phone: user.phone,
      avatarUrl: user.avatarUrl,
    },
  };
}

async function rotateRefreshToken(rawRefreshToken) {
  const tokenHash = hashToken(rawRefreshToken);

  const existing = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!existing || existing.revokedAt || existing.expiresAt <= new Date()) {
    throw new AppError('Invalid or expired refresh token', 401, 'INVALID_REFRESH_TOKEN');
  }

  const newRawRefreshToken = crypto.randomBytes(64).toString('hex');
  const newTokenHash = hashToken(newRawRefreshToken);

  await prisma.$transaction([
    prisma.refreshToken.update({
      where: { id: existing.id },
      data: { revokedAt: new Date() },
    }),
    prisma.refreshToken.create({
      data: {
        userId: existing.userId,
        tokenHash: newTokenHash,
        expiresAt: getRefreshTokenExpiryDate(),
      },
    }),
  ]);

  const accessToken = signAccessToken(existing.user);

  return {
    accessToken,
    refreshToken: newRawRefreshToken,
  };
}

async function logoutUser(userId, rawRefreshToken) {
  await prisma.$transaction(async (tx) => {
    if (rawRefreshToken) {
      await tx.refreshToken.updateMany({
        where: {
          userId,
          tokenHash: hashToken(rawRefreshToken),
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });
    } else {
      await tx.refreshToken.updateMany({
        where: {
          userId,
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });
    }

    await tx.user.update({
      where: { id: userId },
      data: { fcmToken: null },
    });
  });
}

module.exports = {
  authenticateWithGoogle,
  rotateRefreshToken,
  logoutUser,
};
