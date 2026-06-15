'use strict';

const { Router } = require('express');
const { getContacts, createContact, updateContact } = require('../controller/contactController');

const router = Router();

router.get('/', getContacts);
router.post('/', createContact);
router.put('/:id', updateContact);

module.exports = router;
