'use strict';

const { Router } = require('express');
const { initiateAuth, handleCallback } = require('../controller/authController');

const router = Router();

router.get('/auth/xero', initiateAuth);
router.get('/callback', handleCallback);

module.exports = router;
