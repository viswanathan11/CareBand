const usersService = require('./users.service');

async function getMe(req, res, next) {
  try {
    const data = await usersService.getCurrentUser(req.user.id);
    return res.status(200).json(data);
  } catch (err) {
    return next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const data = await usersService.upsertUserProfile(req.user.id, req.body);
    return res.status(200).json(data);
  } catch (err) {
    return next(err);
  }
}

async function getMedicalProfile(req, res, next) {
  try {
    const data = await usersService.getMedicalProfile(req.user.id);
    return res.status(200).json(data);
  } catch (err) {
    return next(err);
  }
}

async function updateMedicalProfile(req, res, next) {
  try {
    const data = await usersService.upsertMedicalProfile(req.user.id, req.body);
    return res.status(200).json(data);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getMe,
  updateProfile,
  getMedicalProfile,
  updateMedicalProfile,
};
