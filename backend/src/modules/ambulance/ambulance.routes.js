const express = require('express');
const { z } = require('zod');
const ambulanceController = require('./ambulance.controller');
const { authenticate } = require('../../middleware/authenticate');
const { validate } = require('../../middleware/validate');

const router = express.Router();

const createRequestSchema = z.object({
  alertId: z.string().uuid().optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});

const requestIdParamSchema = z.object({
  requestId: z.string().uuid(),
});

router.use(authenticate);

router.post('/request', validate({ body: createRequestSchema }), ambulanceController.createRequest);
router.get(
  '/:requestId/status',
  validate({ params: requestIdParamSchema }),
  ambulanceController.getStatus
);

module.exports = router;
