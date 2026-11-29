const ambulanceService = require('./ambulance.service');

async function createRequest(req, res, next) {
  try {
    const result = await ambulanceService.requestAmbulance(req.user.id, req.body);
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

async function getStatus(req, res, next) {
  try {
    const result = await ambulanceService.getRequestStatus(req.user.id, req.params.requestId);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createRequest,
  getStatus,
};
