const express = require('express');
const ConsensusService = require('./consensusService.js');

const router = express.Router();

let consensusService = null;

router.use((req, res, next) => {
  if (!consensusService) {
    consensusService = new ConsensusService(
      req.app.locals.blockchain,
      req.app.locals.nodeManager
    );
  }
  next();
});

// Helper for consistent error handling
const handleError = (res, error) => {
  console.error(error.message);
  const statusCode = error.message.includes('Missing') || error.message.includes('No pending') ? 400 : 500;
  res.status(statusCode).json({
    status: 'error',
    message: error.message,
  });
};

/**
 * POST /api/consensus/propose
 * Propose a new block
 */
router.post('/propose', async (req, res) => {
  const { transactions } = req.body;

  if (!transactions || !Array.isArray(transactions) || transactions.length === 0) {
    return res.status(400).json({
      status: 'error',
      message: 'Request body must contain a non-empty array of "transactions".',
    });
  }

  try {
    const result = await consensusService.proposeBlock(transactions);
    res.status(201).json({
      status: 'success',
      message: 'Block proposed successfully. Waiting for consensus.',
      data: result,
    });
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * POST /api/consensus/vote
 * Vote on a block proposal
 */
router.post('/vote', async (req, res) => {
  const { blockHash, isValid, voterId } = req.body;

  if (!blockHash || typeof isValid !== 'boolean' || !voterId) {
    return res.status(400).json({
      status: 'error',
      message: 'Missing required fields: blockHash, isValid (boolean), voterId',
    });
  }

  try {
    const result = await consensusService.voteOnBlock(blockHash, isValid, voterId);
    res.status(200).json({
      status: 'success',
      message: 'Vote cast successfully.',
      data: result,
    });
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * POST /api/consensus/sync
 * Synchronize chain with network
 */
router.post('/sync', async (req, res) => {
  const { networkChains } = req.body; // Optional: array of chains from other nodes

  try {
    const result = await consensusService.syncChain(networkChains);
    res.status(200).json({
      status: 'success',
      message: result.synced ? 'Chain synchronized successfully.' : 'Local chain is up to date.',
      data: result,
    });
  } catch (error) {
    handleError(res, error);
  }
});

module.exports = router;
