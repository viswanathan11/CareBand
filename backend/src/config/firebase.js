const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getMessaging } = require('firebase-admin/messaging');
const env = require('./environment');
const { AppError } = require('../middleware/errorHandler');

let firebaseInitialized = false;
let firebaseConfigured = false;

function hasValidFirebaseEnv() {
  const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } = env;
  if (!FIREBASE_PROJECT_ID || !FIREBASE_CLIENT_EMAIL || !FIREBASE_PRIVATE_KEY) {
    return false;
  }
  if (
    FIREBASE_PROJECT_ID.includes('your-firebase-project-id') ||
    FIREBASE_CLIENT_EMAIL.includes('your-firebase-admin-email') ||
    FIREBASE_PRIVATE_KEY.includes('...\n')
  ) {
    return false;
  }
  return true;
}

function initFirebase() {
  if (firebaseInitialized) {
    return firebaseConfigured;
  }
  firebaseInitialized = true;

  if (!hasValidFirebaseEnv()) {
    console.warn('[Firebase] Credentials not configured or still using placeholders. Firebase Auth and FCM push are disabled.');
    firebaseConfigured = false;
    return false;
  }

  try {
    if (getApps().length === 0) {
      initializeApp({
        credential: cert({
          projectId: env.FIREBASE_PROJECT_ID,
          clientEmail: env.FIREBASE_CLIENT_EMAIL,
          privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
        }),
      });
    }
    firebaseConfigured = true;
  } catch (err) {
    console.warn('[Firebase] Initialization failed:', err.message);
    firebaseConfigured = false;
  }

  return firebaseConfigured;
}

function isFirebaseConfigured() {
  return initFirebase();
}

async function verifyGoogleIdToken(idToken) {
  if (!initFirebase()) {
    throw new AppError(
      'Firebase Admin SDK is not configured on the server',
      503,
      'FIREBASE_NOT_CONFIGURED'
    );
  }

  try {
    const decoded = await getAuth().verifyIdToken(idToken);
    return decoded;
  } catch (err) {
    throw new AppError(
      'Invalid or expired Google Firebase ID token',
      401,
      'INVALID_FIREBASE_TOKEN',
      err.message
    );
  }
}

async function sendPushNotification(fcmToken, { title, body, data = {} }) {
  if (!fcmToken) {
    return { sent: false, reason: 'NO_FCM_TOKEN' };
  }

  if (!initFirebase()) {
    console.warn('[FCM] Push skipped (Firebase Admin not configured):', title);
    return { sent: false, reason: 'FIREBASE_NOT_CONFIGURED' };
  }

  const stringData = Object.fromEntries(
    Object.entries(data).map(([k, v]) => [k, v == null ? '' : String(v)])
  );

  try {
    const messageId = await getMessaging().send({
      token: fcmToken,
      notification: { title, body },
      data: stringData,
    });
    return { sent: true, messageId };
  } catch (err) {
    console.warn('[FCM] Failed to send push notification:', err.message);
    return { sent: false, reason: err.message };
  }
}

module.exports = {
  isFirebaseConfigured,
  verifyGoogleIdToken,
  sendPushNotification,
};
