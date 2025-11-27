const express = require('express');
const ConsentService = require('./consentService.js');

const router = express.Router();

// Initialize service (will be set by middleware)
let consentService = null;

// Middleware to initialize service
router.use((req, res, next) => {
  if (!consentService) {
    consentService = new ConsentService(
      req.app.locals.blockchain,
      req.app.locals.data
    );
  } else {
    consentService.blockchain = req.app.locals.blockchain;
    consentService.data = req.app.locals.data;
  }
  next();
});

// Helper for consistent error handling
const handleError = (res, error) => {
  console.error(error.message);
  // Use 400 for client-side validation errors, 500 for unexpected server errors
  const statusCode = error.message.includes('not found') || error.message.includes('already exists') ? 400 : 500;
  res.status(statusCode).json({
    status: 'error',
    message: error.message,
  });
};

/**
 * POST /api/consent/grant
 * Grant consent
 */
router.post('/grant', async (req, res) => {
  const { patientId, clinicianId, consentType, options } = req.body;

  if (!patientId || !clinicianId || !consentType) {
    return res.status(400).json({
      status: 'error',
      message: 'Missing required fields: patientId, clinicianId, consentType',
    });
  }

  try {
    const result = await consentService.grantConsent(patientId, clinicianId, consentType, options);
    res.status(201).json({
      status: 'success',
      message: 'Consent granted successfully',
      data: result,
    });
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * POST /api/consent/revoke
 * Revoke consent
 */
router.post('/revoke', async (req, res) => {
  const { consentId, revokedBy } = req.body;

  if (!consentId || !revokedBy) {
    return res.status(400).json({
      status: 'error',
      message: 'Missing required fields: consentId, revokedBy',
    });
  }

  try {
    const result = await consentService.revokeConsent(consentId, revokedBy);
    res.status(200).json({
      status: 'success',
      message: 'Consent revoked successfully',
      data: result,
    });
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * GET /api/consent/check/:patientId/:clinicianId/:type
 * Check if consent exists and is valid
 */
router.get('/check/:patientId/:clinicianId/:type', async (req, res) => {
  const { patientId, clinicianId, type: consentType } = req.params;

  try {
    const result = await consentService.checkConsent(patientId, clinicianId, consentType);
    res.status(200).json({
      status: 'success',
      message: 'Consent check complete',
      data: result,
    });
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * GET /api/consent/history/:patientId
 * Get consent history for a patient
 */
router.get('/history/:patientId', async (req, res) => {
  const { patientId } = req.params;

  try {
    const result = await consentService.getConsentHistory(patientId);
    res.status(200).json({
      status: 'success',
      message: 'Consent history retrieved',
      data: result,
    });
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * GET /api/consent/active/:patientId
 * Get active consents for a patient
 */
router.get('/active/:patientId', async (req, res) => {
  const { patientId } = req.params;

  try {
    const result = await consentService.getActiveConsents(patientId);
    res.status(200).json({
      status: 'success',
      message: 'Active consents retrieved',
      data: result,
    });
  } catch (error) {
    handleError(res, error);
  }
});

module.exports = router;
