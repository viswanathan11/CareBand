const devicesService = require('./devices.service');

async function register(req, res, next) {
  try {
    const result = await devicesService.registerDevice(req.user.id, req.body);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

async function getMe(req, res, next) {
  try {
    const result = await devicesService.getMyDevice(req.user.id);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

async function updateStatus(req, res, next) {
  try {
    const result = await devicesService.updateDeviceStatus(req.user.id, req.body);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

async function remove(req, res, next) {
  try {
    const result = await devicesService.unregisterDevice(req.user.id, req.params.deviceId);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  getMe,
  updateStatus,
  remove,
};
