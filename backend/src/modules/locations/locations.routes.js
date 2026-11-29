const express = require('express');
const { z } = require('zod');
const locationsController = require('./locations.controller');
const { authenticate } = require('../../middleware/authenticate');
const { authorizePatientAccess } = require('../../middleware/authorize');
const { validate } = require('../../middleware/validate');

const router = express.Router();

const createLocationSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracy: z.number().nonnegative().optional(),
  recordedAt: z.string().datetime({ offset: true }).optional(),
});

const userIdParamSchema = z.object({
  userId: z.string().uuid(),
});

const historyQuerySchema = z.object({
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
});

router.use(authenticate);

// Mount /history/:userId before /:userId to prevent route collision
router.post('/', validate({ body: createLocationSchema }), locationsController.create);
router.get(
  '/history/:userId',
  validate({ params: userIdParamSchema, query: historyQuerySchema }),
  authorizePatientAccess('userId'),
  locationsController.getHistory
);
router.get(
  '/:userId',
  validate({ params: userIdParamSchema }),
  authorizePatientAccess('userId'),
  locationsController.getLatest
);

module.exports = router;
