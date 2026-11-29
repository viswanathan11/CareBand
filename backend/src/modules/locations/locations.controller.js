const locationsService = require('./locations.service');

async function create(req, res, next) {
  try {
    const result = await locationsService.recordLocation(req.user.id, req.body);
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

async function getLatest(req, res, next) {
  try {
    const result = await locationsService.getLatestLocation(req.targetPatientProfile);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

async function getHistory(req, res, next) {
  try {
    const query = req.validatedQuery || req.query;
    const result = await locationsService.getLocationHistory(req.targetPatientProfile, query);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  create,
  getLatest,
  getHistory,
};
