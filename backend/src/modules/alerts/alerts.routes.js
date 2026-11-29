const express = require('express');
const { z } = require('zod');
const alertsController = require('./alerts.controller');
const { authenticate } = require('../../middleware/authenticate');
const { validate } = require('../../middleware/validate');

const router = express.Router();

const createAlertSchema = z.object({
  type: z.enum(['MANUAL_SOS', 'VITAL_THRESHOLD']).default('MANUAL_SOS'),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).default('HIGH'),
  triggerMetric: z.string().max(80).optional(),
  triggerValue: z.string().max(120).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});

const historyQuerySchema = z.object({
  userId: z.string().uuid().optional(),
  status: z.enum(['OPEN', 'ACKNOWLEDGED', 'RESOLVED', 'CANCELLED']).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
});

const alertIdParamSchema = z.object({
  alertId: z.string().uuid(),
});

router.use(authenticate);

// Mount /history before /:alertId to avoid route parameter collision
router.post('/', validate({ body: createAlertSchema }), alertsController.create);
router.get('/history', validate({ query: historyQuerySchema }), alertsController.history);
router.get('/:alertId', validate({ params: alertIdParamSchema }), alertsController.getById);
router.post('/:alertId/acknowledge', validate({ params: alertIdParamSchema }), alertsController.acknowledge);

module.exports = router;
