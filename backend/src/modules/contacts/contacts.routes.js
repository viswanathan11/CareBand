const express = require('express');
const { z } = require('zod');
const contactsController = require('./contacts.controller');
const { authenticate } = require('../../middleware/authenticate');
const { validate } = require('../../middleware/validate');

const router = express.Router();

const createContactSchema = z.object({
  type: z.enum(['RELATIVE', 'HOSPITAL', 'AMBULANCE']).default('RELATIVE'),
  name: z.string().min(1).max(120),
  relationship: z.string().max(80).nullable().optional(),
  phone: z.string().min(3).max(30),
  isPrimary: z.boolean().optional(),
});

const updateContactSchema = z.object({
  type: z.enum(['RELATIVE', 'HOSPITAL', 'AMBULANCE']).optional(),
  name: z.string().min(1).max(120).optional(),
  relationship: z.string().max(80).nullable().optional(),
  phone: z.string().min(3).max(30).optional(),
  isPrimary: z.boolean().optional(),
});

const contactIdParamSchema = z.object({
  contactId: z.string().uuid(),
});

router.use(authenticate);

router.get('/', contactsController.list);
router.post('/', validate({ body: createContactSchema }), contactsController.create);
router.put(
  '/:contactId',
  validate({ params: contactIdParamSchema, body: updateContactSchema }),
  contactsController.update
);
router.delete(
  '/:contactId',
  validate({ params: contactIdParamSchema }),
  contactsController.remove
);

module.exports = router;
