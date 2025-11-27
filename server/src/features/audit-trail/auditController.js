const express = require('express');
const AuditService = require('./auditService.js');

const router = express.Router();

let auditService = null;

router.use((req, res, next) => {
  if (!auditService) {
    auditService = new AuditService(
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
 * POST /api/audit/data-access
 * Log data access
 */
router.post('/data-access', async (req, res) => {
  try {
    const result = await auditService.logDataAccess(req.body);
    res.status(201).json({
      status: 'success',
      message: 'Data access logged successfully.',
      data: result,
    });
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * POST /api/audit/consent
 * Log consent change
 */
router.post('/consent', async (req, res) => {
  try {
    const result = await auditService.logConsentChange(req.body);
    res.status(201).json({
      status: 'success',
      message: 'Consent change logged successfully.',
      data: result,
    });
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * POST /api/audit/ai-diagnostic
 * Log AI diagnostic
 */
router.post('/ai-diagnostic', async (req, res) => {
  try {
    const result = await auditService.logAIDiagnostic(req.body);
    res.status(201).json({
      status: 'success',
      message: 'AI diagnostic logged successfully.',
      data: result,
    });
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * GET /api/audit/query
 * Query audit logs
 */
router.get('/query', async (req, res) => {
  try {
    // Query parameters are automatically parsed into req.query
    const result = await auditService.queryLogs(req.query);
    res.status(200).json({
      status: 'success',
      message: 'Audit logs retrieved.',
      data: result,
    });
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * GET /api/audit/trail/:resourceId/:resourceType
 * Get audit trail for resource
 */
router.get('/trail/:resourceId/:resourceType', async (req, res) => {
  const { resourceId, resourceType } = req.params;
  
  try {
    const result = await auditService.getAuditTrail(resourceId, resourceType);
    res.status(200).json({
      status: 'success',
      message: 'Audit trail retrieved.',
      data: result,
    });
  } catch (error) {
    handleError(res, error);
  }
});

module.exports = router;
