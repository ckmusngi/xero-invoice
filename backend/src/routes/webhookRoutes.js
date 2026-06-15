'use strict';

const express = require('express');
const { Router } = express;
const { handleWebhook } = require('../controller/webhookController');

const router = Router();

// express.raw() is required — Xero signature verification needs the unmodified body bytes
router.post('/', express.raw({ type: 'application/json' }), handleWebhook);

module.exports = router;
