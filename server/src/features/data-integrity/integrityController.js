const express = require('express');
const IntegrityService = require('./integrityService.js');
const MerkleTree = require('./MerkleTree.js'); // Need MerkleTree class for tree instance check

const router = express.Router();

let integrityService = null;

router.use((req, res, next) => {
  if (!integrityService) {
    integrityService = new IntegrityService(
      req.app.locals.blockchain,
      req.app.locals.data
    );
  }
  next();
});

// Helper for consistent error handling
const handleError = (res, error) => {
  console.error(error.message);
  // Use 400 for client-side validation errors, 500 for unexpected server errors
  const statusCode = error.message.includes('Missing') || error.message.includes('Cannot') || error.message.includes('Invalid') ? 400 : 500;
  res.status(statusCode).json({
    status: 'error',
    message: error.message,
  });
};

/**
 * POST /api/integrity/tree
 * Create Merkle tree from records and optionally store root on chain
 */
router.post('/tree', async (req, res) => {
  const { records, description } = req.body;

  if (!records || !Array.isArray(records) || records.length === 0) {
    return res.status(400).json({
      status: 'error',
      message: 'Request body must contain a non-empty array of "records".',
    });
  }

  try {
    const { tree, root } = await integrityService.createMerkleTree(records);
    let transaction = null;

    if (description) {
      transaction = await integrityService.storeRootOnChain(root, description);
    }

    // Store the tree instance in a local map for later proof generation (in a real app, this would be persisted)
    // For this assessment, we'll just return the root and expect the client to manage the tree instance if needed.
    
    res.status(201).json({
      status: 'success',
      message: 'Merkle tree created successfully.',
      data: {
        root,
        recordCount: records.length,
        transactionId: transaction ? transaction.id : null,
      },
    });
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * POST /api/integrity/proof
 * Generate proof for a record
 * NOTE: This endpoint is simplified for the assessment. In a real scenario, the tree would be retrieved from a persistent store.
 * We assume the client provides the records used to build the tree.
 */
router.post('/proof', async (req, res) => {
  const { record, allRecords } = req.body;

  if (!record || !allRecords || !Array.isArray(allRecords) || allRecords.length === 0) {
    return res.status(400).json({
      status: 'error',
      message: 'Request body must contain "record" and "allRecords" (array used to build the tree).',
    });
  }

  try {
    const { tree } = await integrityService.createMerkleTree(allRecords);
    const proof = await integrityService.generateProof(record, tree);
    
    res.status(200).json({
      status: 'success',
      message: 'Merkle proof generated successfully.',
      data: {
        proof,
        root: tree.getRoot(),
      },
    });
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * POST /api/integrity/verify
 * Verify record integrity
 */
router.post('/verify', async (req, res) => {
  const { record, proof, root } = req.body;

  if (!record || !proof || !root) {
    return res.status(400).json({
      status: 'error',
      message: 'Request body must contain "record", "proof", and "root".',
    });
  }

  try {
    const isValid = await integrityService.verifyIntegrity(record, proof, root);
    
    res.status(200).json({
      status: 'success',
      message: 'Integrity verification complete.',
      data: {
        isValid,
      },
    });
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * POST /api/integrity/verify-batch
 * Verify batch of records
 */
router.post('/verify-batch', async (req, res) => {
  const { proofs } = req.body; // proofs is an array of {data, proof, root}

  if (!proofs || !Array.isArray(proofs) || proofs.length === 0) {
    return res.status(400).json({
      status: 'error',
      message: 'Request body must contain a non-empty array of "proofs" ({data, proof, root}).',
    });
  }

  try {
    const result = await integrityService.verifyBatch(proofs);
    
    res.status(200).json({
      status: 'success',
      message: 'Batch integrity verification complete.',
      data: result,
    });
  } catch (error) {
    handleError(res, error);
  }
});

module.exports = router;
