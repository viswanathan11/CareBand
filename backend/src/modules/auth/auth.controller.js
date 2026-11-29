const authService = require('./auth.service');

async function googleSignIn(req, res, next) {
  try {
    const result = await authService.authenticateWithGoogle(req.body);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

async function refresh(req, res, next) {
  try {
    const result = await authService.rotateRefreshToken(req.body.refreshToken);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

async function logout(req, res, next) {
  try {
    await authService.logoutUser(req.user.id, req.body?.refreshToken);
    return res.status(200).json({ message: 'Logged out successfully' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  googleSignIn,
  refresh,
  logout,
};
