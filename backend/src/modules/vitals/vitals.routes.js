const express = require('express');
const { z } = require('zod');
const vitalsController = require('./vitals.controller');
const { authenticate } = require('../../middleware/authenticate');
const { authorizePatientAccess } = require('../../middleware/authorize');
const { validate } = require('../../middleware/validate');

const router = express.Router();

const readingItemSchema = z.object({
  type: z.enum(['HEART_RATE', 'SPO2', 'TEMPERATURE', 'BLOOD_PRESSURE']),
  value: z.number().optional(),
  systolic: z.number().int().optional(),
  diastolic: z.number().int().optional(),
  unit: z.string().min(1).max(20),
  source: z.enum(['BLE_DEVICE', 'SIMULATED']).optional(),
  idempotencyKey: z.string().min(1).max(120).optional(),
  recordedAt: z.string().datetime({ offset: true }).optional(),
});

const ingestVitalsSchema = z.object({
  deviceIdentifier: z.string().min(1).max(120).optional(),
  batteryLevel: z.number().int().min(0).max(100).optional(),
  recordedAt: z.string().datetime({ offset: true }).optional(),
  source: z.enum(['BLE_DEVICE', 'SIMULATED']).default('BLE_DEVICE'),
  validatedBpHardware: z.boolean().optional(),
  readings: z.array(readingItemSchema).min(1),
});

const simulateVitalsSchema = z
  .object({
    mode: z.enum(['normal', 'critical']).default('normal'),
    readings: z.array(readingItemSchema).optional(),
  })
  .optional()
  .default({});

const userIdParamSchema = z.object({
  userId: z.string().uuid(),
});

const historyQuerySchema = z.object({
  type: z.enum(['HEART_RATE', 'SPO2', 'TEMPERATURE', 'BLOOD_PRESSURE']).optional(),
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
});

router.use(authenticate);

router.post('/', validate({ body: ingestVitalsSchema }), vitalsController.ingest);
router.post('/simulate', validate({ body: simulateVitalsSchema }), vitalsController.simulate);
router.get(
  '/latest/:userId',
  validate({ params: userIdParamSchema }),
  authorizePatientAccess('userId'),
  vitalsController.latest
);
router.get(
  '/history/:userId',
  validate({ params: userIdParamSchema, query: historyQuerySchema }),
  authorizePatientAccess('userId'),
  vitalsController.history
);

module.exports = router;
