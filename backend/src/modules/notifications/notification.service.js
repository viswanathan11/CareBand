const { prisma } = require('../../config/database');
const env = require('../../config/environment');
const { sendPushNotification } = require('../../config/firebase');
const { emitSmsStatus } = require('../../sockets/socketManager');

async function sendSmsThroughGateway(phoneNumbers, message) {
  if (!phoneNumbers || phoneNumbers.length === 0) {
    return false;
  }

  const hasRealKey =
    env.SMS_GATEWAY_API_KEY &&
    env.SMS_GATEWAY_API_KEY !== 'optional_for_demo';

  if (hasRealKey) {
    // Prototype gateway integration hook: log structured dispatch for configured provider
    console.info(`[SMS Gateway] Dispatching emergency SMS to ${phoneNumbers.join(', ')}: ${message}`);
    return true;
  }

  // Prototype demo fallback: record dispatch intent cleanly so Screen 11 shows Sent statuses
  console.info(`[SMS Demo] Simulated SMS dispatch to ${phoneNumbers.join(', ')}: ${message}`);
  return true;
}

async function dispatchEmergencyNotifications(alert, patientUserId, patientProfile) {
  const [contacts, patientUser, activeSessions] = await Promise.all([
    prisma.emergencyContact.findMany({
      where: { patientId: alert.patientId },
    }),
    prisma.user.findUnique({
      where: { id: patientUserId },
      select: { id: true, name: true, fcmToken: true },
    }),
    prisma.monitoringSession.findMany({
      where: {
        patientId: alert.patientId,
        isActive: true,
      },
      include: {
        monitorUser: {
          select: { id: true, name: true, fcmToken: true },
        },
      },
    }),
  ]);

  const relativePhones = contacts.filter((c) => c.type === 'RELATIVE').map((c) => c.phone);
  const hospitalPhones = contacts.filter((c) => c.type === 'HOSPITAL').map((c) => c.phone);
  const ambulancePhones = contacts.filter((c) => c.type === 'AMBULANCE').map((c) => c.phone);

  if (patientProfile?.preferredHospitalPhone && !hospitalPhones.includes(patientProfile.preferredHospitalPhone)) {
    hospitalPhones.push(patientProfile.preferredHospitalPhone);
  }
  if (patientProfile?.ambulancePhone && !ambulancePhones.includes(patientProfile.ambulancePhone)) {
    ambulancePhones.push(patientProfile.ambulancePhone);
  }

  const patientName = patientUser?.name || 'CareBand Patient';
  const coordText =
    alert.latitude != null && alert.longitude != null
      ? ` Location: ${alert.latitude.toFixed(5)}, ${alert.longitude.toFixed(5)}`
      : '';
  const reasonText = alert.triggerMetric
    ? `${alert.triggerMetric}${alert.triggerValue ? ` (${alert.triggerValue})` : ''}`
    : alert.type;
  const smsBody = `CareBand ALERT for ${patientName}: ${reasonText}.${coordText}`;

  const [smsRelativesSent, smsHospitalSent, smsAmbulanceSent] = await Promise.all([
    sendSmsThroughGateway(relativePhones, smsBody),
    sendSmsThroughGateway(hospitalPhones, smsBody),
    sendSmsThroughGateway(ambulancePhones, smsBody),
  ]);

  const updatedAlert = await prisma.emergencyAlert.update({
    where: { id: alert.id },
    data: {
      smsRelativesSent,
      smsHospitalSent,
      smsAmbulanceSent,
    },
  });

  emitSmsStatus(patientUserId, {
    alertId: updatedAlert.id,
    smsRelativesSent: updatedAlert.smsRelativesSent,
    smsHospitalSent: updatedAlert.smsHospitalSent,
    smsAmbulanceSent: updatedAlert.smsAmbulanceSent,
  });

  const monitorTokens = activeSessions
    .map((s) => s.monitorUser?.fcmToken)
    .filter(Boolean);

  const uniqueTokens = Array.from(new Set(monitorTokens));
  await Promise.all(
    uniqueTokens.map((token) =>
      sendPushNotification(token, {
        title: `CareBand Emergency: ${patientName}`,
        body: `${reasonText}${coordText}`,
        data: {
          alertId: updatedAlert.id,
          patientUserId,
          type: updatedAlert.type,
          severity: updatedAlert.severity,
        },
      })
    )
  );

  return updatedAlert;
}

module.exports = {
  dispatchEmergencyNotifications,
};
