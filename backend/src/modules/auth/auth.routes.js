const express = require('express');
const { z } = require('zod');
const authController = require('./auth.controller');
const { validate } = require('../../middleware/validate');
const { authenticate } = require('../../middleware/authenticate');
const { authLimiter } = require('../../middleware/rateLimiter');

const router = express.Router();

const googleAuthSchema = z.object({
  idToken: z.string().min(1, 'idToken is required'),
  fcmToken: z.string().min(1).optional(),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1, 'refreshToken is required'),
});

const logoutSchema = z
  .object({
    refreshToken: z.string().min(1).optional(),
  })
  .optional()
  .default({});

router.post('/google', authLimiter, validate({ body: googleAuthSchema }), authController.googleSignIn);
router.post('/refresh', authLimiter, validate({ body: refreshSchema }), authController.refresh);
router.post('/logout', authenticate, validate({ body: logoutSchema }), authController.logout);

module.exports = router;
