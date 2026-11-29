const express = require('express');
const { z } = require('zod');
const usersController = require('./users.controller');
const { authenticate } = require('../../middleware/authenticate');
const { validate } = require('../../middleware/validate');

const router = express.Router();

const profileSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  phone: z.string().max(30).nullable().optional(),
  avatarUrl: z.string().url().nullable().optional(),
  fcmToken: z.string().nullable().optional(),
  dateOfBirth: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).nullable().optional(),
  gender: z.string().max(40).nullable().optional(),
  bloodGroup: z.string().max(15).nullable().optional(),
  preferredHospitalName: z.string().max(200).nullable().optional(),
  preferredHospitalPhone: z.string().max(30).nullable().optional(),
  preferredHospitalAddr: z.string().max(300).nullable().optional(),
  ambulanceServiceName: z.string().max(200).nullable().optional(),
  ambulancePhone: z.string().max(30).nullable().optional(),
});

const medicalProfileSchema = z.object({
  conditions: z.array(z.string().min(1)).optional(),
  currentIllnesses: z.array(z.string().min(1)).optional(),
  allergies: z.array(z.string().min(1)).optional(),
  medications: z.array(z.string().min(1)).optional(),
  medicalHistory: z.string().max(5000).nullable().optional(),
});

router.use(authenticate);

router.get('/me', usersController.getMe);
router.put('/profile', validate({ body: profileSchema }), usersController.updateProfile);
router.get('/medical-profile', usersController.getMedicalProfile);
router.put('/medical-profile', validate({ body: medicalProfileSchema }), usersController.updateMedicalProfile);

module.exports = router;
