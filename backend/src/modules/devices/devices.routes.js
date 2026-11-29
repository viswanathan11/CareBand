const express = require('express');
const { z } = require('zod');
const devicesController = require('./devices.controller');
const { authenticate } = require('../../middleware/authenticate');
const { validate } = require('../../middleware/validate');

const router = express.Router();

const registerDeviceSchema = z.object({
  deviceIdentifier: z.string().min(1).max(120),
  deviceName: z.string().min(1).max(120),
  batteryLevel: z.number().int().min(0).max(100).optional(),
});

const statusSchema = z.object({
  status: z.enum(['REGISTERED', 'CONNECTED', 'DISCONNECTED']),
  batteryLevel: z.number().int().min(0).max(100).optional(),
});

const deviceIdParamSchema = z.object({
  deviceId: z.string().uuid(),
});

router.use(authenticate);

router.post('/register', validate({ body: registerDeviceSchema }), devicesController.register);
router.get('/me', devicesController.getMe);
router.post('/status', validate({ body: statusSchema }), devicesController.updateStatus);
router.delete('/:deviceId', validate({ params: deviceIdParamSchema }), devicesController.remove);

module.exports = router;
