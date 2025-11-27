/**
 * @fileoverview Entry point for the AI Health Chains - Blockchain Assessment backend server.
 * @module server/src/index
 *
 * @description
 * Initializes and configures an Express application that exposes a REST API for interacting
 * with a permissioned blockchain simulation. Loads mock data into memory and attaches
 * core blockchain instances to the application for use by feature-specific routes.
 *
 * Key responsibilities:
 *  - Load environment configuration via dotenv.
 *  - Initialize Express with CORS and JSON/body parsing middleware.
 *  - Instantiate Blockchain and NodeManager and attach them to app.locals.
 *  - Load in-memory mock data (patients, clinicians, aiModels, medicalRecords, consentRecords).
 *  - Provide health and blockchain information endpoints.
 *  - Mount feature routers for consent management, data integrity, zk-proofs, audit trail, and consensus.
 *  - Provide a test endpoint to trigger mock data generation.
 *  - Centralized error handling and 404 responses.
 *  - On startup, create and log a genesis block when the blockchain is empty.
 *
 * @requires express
 * @requires cors
 * @requires dotenv
 * @requires path
 * @requires ./core/Blockchain.js
 * @requires ./core/NodeManager.js
 * @requires ./features/consent-management/consentController.js
 * @requires ./features/data-integrity/integrityController.js
 * @requires ./features/zk-proofs/zkController.js
 * @requires ./features/audit-trail/auditController.js
 * @requires ./features/consensus/consensusController.js
 * @requires ./data/generated-data.js
 *
 * @exports app {Express.Application} Configured Express application instance.
 *
 * @property {number} PORT Port the server listens on (from process.env.PORT or 3000).
 * @property {Object} app.locals.blockchain Instance of Blockchain used by routes and endpoints.
 * @property {Object} app.locals.nodeManager Instance of NodeManager managing node id and network nodes.
 * @property {Object} app.locals.data In-memory mock data bundle:
 *   - patients
 *   - clinicians
 *   - aiModels
 *   - medicalRecords
 *   - consentRecords
 *
 * @endpoints
 *  - GET /health
 *      Returns basic health information, timestamp, and minimal blockchain summary
 *      (chain length, latest block hash, node id).
 *  - GET /api/blockchain/info
 *      Returns detailed blockchain info: chain length, latest block, node id,
 *      network nodes and total transactions.
 *  - POST /api/generate-data
 *      Test-only endpoint that triggers mock data generation (returns success message).
 *  - Mounted feature routes:
 *      - /api/consent
 *      - /api/integrity
 *      - /api/zk
 *      - /api/audit
 *      - /api/consensus
 *
 * AI Health Chains - Blockchain Assessment Backend Server
 * 
 * This is the main entry point for the backend server.
 * The server provides a REST API for interacting with the permissioned blockchain.
 */

const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

// Import blockchain core
const Blockchain = require('./core/Blockchain.js');
const NodeManager = require('./core/NodeManager.js');

// Import feature routes (to be implemented)
const consentRoutes = require('./features/consent-management/consentController.js');
const integrityRoutes = require('./features/data-integrity/integrityController.js');
const zkRoutes = require('./features/zk-proofs/zkController.js');
const auditRoutes = require('./features/audit-trail/auditController.js');
const consensusRoutes = require('./features/consensus/consensusController.js');

// Import data
const { patients, clinicians, aiModels, medicalRecords, consentRecords } = require('./data/generated-data.js');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Initialize blockchain
const blockchain = new Blockchain();
const nodeManager = new NodeManager(blockchain);

// Store mock data in memory (in production, this would be a database)
app.locals.blockchain = blockchain;
app.locals.nodeManager = nodeManager;
app.locals.data = {
  patients,
  clinicians,
  aiModels,
  medicalRecords,
  consentRecords
};
console.log('✓ Mock data loaded into memory');
// console.log('Data :', app.locals.data);

// Health check endpoint
// api:http://localhost:3000/health
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    blockchain: {
      chainLength: blockchain.getChainLength(),
      latestBlock: blockchain.getLatestBlock()?.hash || null,
      nodeId: nodeManager.getNodeId()
    }
  });
});

// Blockchain info endpoint
// api:http://localhost:3000/api/blockchain/info
app.get('/api/blockchain/info', (req, res) => {
  const info = {
    chainLength: blockchain.getChainLength(),
    latestBlock: blockchain.getLatestBlock(),
    nodeId: nodeManager.getNodeId(),
    networkNodes: nodeManager.getNetworkNodes(),
    totalTransactions: blockchain.getTotalTransactions()
  };
  res.json(info);
});


// Feature routes
// Consent management endpoints (e.g., manage patient consent records)
app.use('/api/consent', consentRoutes);
// Handles data integrity verification endpoints
app.use('/api/integrity', integrityRoutes);
// Zero-knowledge proof endpoints (e.g., privacy-preserving verification)
// api:http://localhost:3000/api/zk
app.use('/api/zk', zkRoutes);
app.use('/api/audit', auditRoutes);
// Consensus mechanism endpoints (e.g., handle consensus operations between nodes)
app.use('/api/consensus', consensusRoutes);
app.use('/api/consensus', consensusRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: {
      message: err.message || 'Internal server error',
      status: err.status || 500
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: {
      message: 'Endpoint not found',
      path: req.path
    }
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════════════════╗
║   AI Health Chains - Blockchain Assessment Server            ║
║                                                              ║
║   Server running on: http://localhost:${PORT}                ║
║   Node ID: ${nodeManager.getNodeId()}                        ║
║   Blockchain init with ${blockchain.getChainLength()} blocks ║
╚══════════════════════════════════════════════════════════════╝
  `);

  // Initialize with genesis block if chain is empty
  if (blockchain.getChainLength() === 0) {
    blockchain.createGenesisBlock();
    console.log('✓ Genesis block created');
    blockchain.chain.forEach(block => {
      console.log(`Block #${block.index} - Hash: ${block.hash}`);
    });
    const latestBlock = blockchain.getLatestBlock();
    console.log(`Latest Block Hash: ${latestBlock.hash}`);
  } else {
    console.log('✓ Blockchain already initialized');
    blockchain.chain.forEach(block => {
      console.log(`Block #${block.index} - Hash: ${block.hash}`);
    });
    const latestBlock = blockchain.getLatestBlock();
    console.log(`Latest Block Hash: ${latestBlock.hash}`);
  }
});

module.exports = app;

