const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const env = require('../config/environment');
const { canAccessPatient } = require('../middleware/authorize');

let ioInstance = null;

function parseCorsOrigin(originConfig) {
  if (!originConfig) return '*';
  const parts = originConfig
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length <= 1 ? (parts[0] || '*') : parts;
}

function initSocket(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: parseCorsOrigin(env.CORS_ORIGIN),
      credentials: true,
    },
  });

  ioInstance.use((socket, next) => {
    try {
      const authToken = socket.handshake.auth?.token;
      const headerAuth = socket.handshake.headers?.authorization;
      const rawToken =
        authToken ||
        (typeof headerAuth === 'string' && headerAuth.startsWith('Bearer ')
          ? headerAuth.slice(7).trim()
          : null);

      if (!rawToken) {
        return next(new Error('Authentication token required'));
      }

      const payload = jwt.verify(rawToken, env.JWT_SECRET);
      if (!payload || !payload.sub) {
        return next(new Error('Invalid authentication token'));
      }

      socket.user = {
        id: payload.sub,
        email: payload.email,
      };
      return next();
    } catch (err) {
      return next(new Error('Unauthorized socket connection'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const ownRoom = `patient:${socket.user.id}`;
    socket.join(ownRoom);

    socket.on('room:join', async (payload, callback) => {
      try {
        const patientUserId = payload?.patientUserId;
        if (!patientUserId || typeof patientUserId !== 'string') {
          const errRes = { ok: false, error: 'patientUserId is required' };
          if (typeof callback === 'function') callback(errRes);
          socket.emit('room:error', errRes);
          return;
        }

        const { allowed } = await canAccessPatient(socket.user.id, patientUserId);
        if (!allowed) {
          const errRes = { ok: false, error: 'Forbidden: no active monitoring access' };
          if (typeof callback === 'function') callback(errRes);
          socket.emit('room:error', errRes);
          return;
        }

        const roomName = `patient:${patientUserId}`;
        await socket.join(roomName);
        const okRes = { ok: true, room: roomName, patientUserId };
        if (typeof callback === 'function') callback(okRes);
        socket.emit('room:joined', okRes);
      } catch (err) {
        const errRes = { ok: false, error: 'Failed to join patient room' };
        if (typeof callback === 'function') callback(errRes);
        socket.emit('room:error', errRes);
      }
    });

    socket.on('room:leave', async (payload, callback) => {
      const patientUserId = payload?.patientUserId;
      if (patientUserId && typeof patientUserId === 'string') {
        await socket.leave(`patient:${patientUserId}`);
      }
      if (typeof callback === 'function') callback({ ok: true });
    });
  });

  return ioInstance;
}

function getIO() {
  return ioInstance;
}

function emitToPatientRoom(patientUserId, event, payload) {
  if (!ioInstance || !patientUserId) return;
  ioInstance.to(`patient:${patientUserId}`).emit(event, payload);
}

function emitVitalsUpdate(patientUserId, payload) {
  emitToPatientRoom(patientUserId, 'vitals:update', payload);
}

function emitLocationUpdate(patientUserId, payload) {
  emitToPatientRoom(patientUserId, 'location:update', payload);
}

function emitDeviceStatus(patientUserId, payload) {
  emitToPatientRoom(patientUserId, 'device:status', payload);
}

function emitAlertCreated(patientUserId, payload) {
  emitToPatientRoom(patientUserId, 'alert:created', payload);
}

function emitSmsStatus(patientUserId, payload) {
  emitToPatientRoom(patientUserId, 'sms:status', payload);
}

module.exports = {
  initSocket,
  getIO,
  emitVitalsUpdate,
  emitLocationUpdate,
  emitDeviceStatus,
  emitAlertCreated,
  emitSmsStatus,
};
