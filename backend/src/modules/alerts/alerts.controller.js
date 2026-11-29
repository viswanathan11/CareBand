const alertsService = require('./alerts.service');

async function create(req, res, next) {
  try {
    const result = await alertsService.createAlert(req.user.id, req.body);
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

async function history(req, res, next) {
  try {
    const query = req.validatedQuery || req.query;
    const result = await alertsService.getAlertHistory(req.user.id, query);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

async function getById(req, res, next) {
  try {
    const result = await alertsService.getAlertById(req.user.id, req.params.alertId);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

async function acknowledge(req, res, next) {
  try {
    const result = await alertsService.acknowledgeAlert(req.user.id, req.params.alertId);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  create,
  history,
  getById,
  acknowledge,
};
