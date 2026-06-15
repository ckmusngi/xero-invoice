'use strict';

const xeroWorker = require('../workers/xero');

const initiateAuth = async (req, res) => {
  try {
    const consentUrl = await xeroWorker.client.buildConsentUrl();
    res.redirect(consentUrl);
  } catch (err) {
    res.status(500).json({ message: 'Failed to build Xero consent URL.', error: err.message });
  }
};

const handleCallback = async (req, res) => {
  try {
    if (req.query.error) {
      return res.status(400).json({ message: req.query.error, description: req.query.error_description });
    }

    const callbackUrl = `${req.protocol}://${req.get('host')}${req.originalUrl}`;

    const tokenSet = await xeroWorker.client.apiCallback(callbackUrl);
    await xeroWorker.client.updateTenants();

    const tenants = xeroWorker.client.tenants;
    if (!tenants || tenants.length === 0) {
      return res.status(400).json({ message: 'No Xero tenants found for this account.' });
    }

    const tenantId = tenants[0].tenantId;

    xeroWorker.setTokenSet(tokenSet);
    xeroWorker.tenantId = tenantId;
    xeroWorker._persistTokens(tokenSet, tenantId);

    res.json({
      message: 'Xero connected successfully.',
      tenantId,
      tenantName: tenants[0].tenantName,
      access_token: tokenSet.access_token,
      refresh_token: tokenSet.refresh_token,
      expires_at: tokenSet.expires_at,
    });
  } catch (err) {
    res.status(500).json({ message: 'Xero callback failed.', error: err.message });
  }
};

module.exports = { initiateAuth, handleCallback };
