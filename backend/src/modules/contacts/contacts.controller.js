const contactsService = require('./contacts.service');

async function list(req, res, next) {
  try {
    const result = await contactsService.listContacts(req.user.id);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

async function create(req, res, next) {
  try {
    const result = await contactsService.createContact(req.user.id, req.body);
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    const result = await contactsService.updateContact(req.user.id, req.params.contactId, req.body);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

async function remove(req, res, next) {
  try {
    const result = await contactsService.deleteContact(req.user.id, req.params.contactId);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  list,
  create,
  update,
  remove,
};
