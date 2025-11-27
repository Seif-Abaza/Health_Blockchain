const express = require('express');
const ZKService = require('./zkService.js');

const router = express.Router();

let zkService = null;

router.use((req, res, next) => {
  if (!zkService) {
    zkService = new ZKService(
      req.app.locals.blockchain,
      req.app.locals.data
    );
  }
  next();
});

// Helper for consistent error handling
const handleError = (res, error) => {
  console.error(error.message);
  const statusCode = error.message.includes('Missing') ? 400 : 500;
  res.status(statusCode).json({
    status: 'error',
    message: error.message,
  });
};

/**
 * POST /api/zk/consent-proof
 * Generate consent ZK proof
 */
router.post('/consent-proof', async (req, res) => {
  const { patientId, clinicianId, consentType } = req.body;

  if (!patientId || !clinicianId || !consentType) {
    return res.status(400).json({
      status: 'error',
      message: 'Missing required fields: patientId, clinicianId, consentType',
    });
  }

  try {
    const result = await zkService.generateConsentProof(patientId, clinicianId, consentType);
    res.status(200).json({
      status: 'success',
      message: 'Consent ZK proof generated.',
      data: result,
    });
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * POST /api/zk/verify-consent
 * Verify consent ZK proof
 */
router.post('/verify-consent', async (req, res) => {
  const { proof, patientId, clinicianId, consentType } = req.body;

  if (!proof || !patientId || !clinicianId || !consentType) {
    return res.status(400).json({
      status: 'error',
      message: 'Missing required fields: proof, patientId, clinicianId, consentType',
    });
  }

  try {
    const result = await zkService.verifyConsentProof(proof, patientId, clinicianId, consentType);
    res.status(200).json({
      status: 'success',
      message: 'Consent ZK proof verification complete.',
      data: result,
    });
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * POST /api/zk/permission-proof
 * Generate permission ZK proof
 */
router.post('/permission-proof', async (req, res) => {
  const { userId, permissions } = req.body;

  if (!userId || !permissions || !Array.isArray(permissions)) {
    return res.status(400).json({
      status: 'error',
      message: 'Missing required fields: userId, permissions (array)',
    });
  }

  try {
    const result = await zkService.generatePermissionProof(userId, permissions);
    res.status(200).json({
      status: 'success',
      message: 'Permission ZK proof generated.',
      data: result,
    });
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * POST /api/zk/verify-permission
 * Verify permission ZK proof
 */
router.post('/verify-permission', async (req, res) => {
  const { proof, userId, permissions } = req.body;

  if (!proof || !userId || !permissions || !Array.isArray(permissions)) {
    return res.status(400).json({
      status: 'error',
      message: 'Missing required fields: proof, userId, permissions (array)',
    });
  }

  try {
    const result = await zkService.verifyPermissionProof(proof, userId, permissions);
    res.status(200).json({
      status: 'success',
      message: 'Permission ZK proof verification complete.',
      data: result,
    });
  } catch (error) {
    handleError(res, error);
  }
});

module.exports = router;
