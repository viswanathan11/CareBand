const express = require('express');
const { z } = require('zod');
const monitoringController = require('./monitoring.controller');
const { authenticate } = require('../../middleware/authenticate');
const { validate } = require('../../middleware/validate');
const { monitoringVerifyLimiter } = require('../../middleware/rateLimiter');

const router = express.Router();

const generateCodeSchema = z
  .object({
    expiresInHours: z.number().positive().max(720).optional(),
  })
  .optional()
  .default({});

const verifyCodeSchema = z.object({
  code: z.string().regex(/^\d{5}$/, 'Monitoring code must be a 5-digit string'),
});

const sessionIdParamSchema = z.object({
  sessionId: z.string().uuid(),
});

router.use(authenticate);

router.post('/code', validate({ body: generateCodeSchema }), monitoringController.generateCode);
router.post(
  '/verify',
  monitoringVerifyLimiter,
  validate({ body: verifyCodeSchema }),
  monitoringController.verifyCode
);
router.get('/active', monitoringController.listActive);
router.delete('/:sessionId', validate({ params: sessionIdParamSchema }), monitoringController.revoke);

module.exports = router;
