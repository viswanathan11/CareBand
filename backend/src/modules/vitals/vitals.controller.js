const vitalsService = require('./vitals.service');

async function ingest(req, res, next) {
  try {
    const result = await vitalsService.ingestVitals(req.user.id, req.body);
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

async function simulate(req, res, next) {
  try {
    const result = await vitalsService.simulateVitals(req.user.id, req.body);
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

async function latest(req, res, next) {
  try {
    const result = await vitalsService.getLatestVitals(req.targetPatientProfile);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

async function history(req, res, next) {
  try {
    const query = req.validatedQuery || req.query;
    const result = await vitalsService.getVitalsHistory(req.targetPatientProfile, query);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  ingest,
  simulate,
  latest,
  history,
};
