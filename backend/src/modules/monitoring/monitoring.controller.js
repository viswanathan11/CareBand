const monitoringService = require('./monitoring.service');

async function generateCode(req, res, next) {
  try {
    const result = await monitoringService.generateMonitoringCode(req.user.id, req.body);
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

async function verifyCode(req, res, next) {
  try {
    const result = await monitoringService.verifyMonitoringCode(req.user.id, req.body.code);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

async function listActive(req, res, next) {
  try {
    const result = await monitoringService.getActiveSessions(req.user.id);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

async function revoke(req, res, next) {
  try {
    const result = await monitoringService.revokeSession(req.user.id, req.params.sessionId);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  generateCode,
  verifyCode,
  listActive,
  revoke,
};
