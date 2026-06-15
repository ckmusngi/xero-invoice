'use strict';

const { Router } = require('express');
const { createInvoice, updateInvoice, getInvoices } = require('../controller/invoiceController');

const router = Router();

router.post('/', createInvoice);
router.put('/:id', updateInvoice);
router.get('/', getInvoices);

module.exports = router;
