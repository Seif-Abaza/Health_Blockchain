const { hash } = require('../../utils/helpers');
const { v4: uuidv4 } = require('uuid');

/**
 * Consensus Engine - Simplified Voting Consensus for Assessment
 * 
 * This class implements a simplified voting-based consensus mechanism (similar to PoA/PBFT)
 * for the assessment, requiring a 67% majority agreement to accept a block.
 */
class ConsensusEngine {
  constructor(blockchain, nodeManager) {
    this.blockchain = blockchain;
    this.nodeManager = nodeManager;
    this.pendingProposals = new Map(); // Stores {blockHash: {proposal, votes: {nodeId: vote}}}
    this.consensusThreshold = 0.67; // 67% agreement required
    this.nodeId = nodeManager.nodeId;
  }

  /**
   * Helper to create a block from transactions.
   * @param {Array} transactions - Transactions to include.
   * @returns {Object} A new block object.
   */
  _createBlock(transactions) {
    const lastBlock = this.blockchain.getLastBlock();
    const index = lastBlock.index + 1;
    const timestamp = new Date().toISOString();
    const previousHash = lastBlock.hash;
    const nonce = 0; // Simplified, no PoW
    const blockData = { index, timestamp, transactions, previousHash, nonce };
    const blockHash = hash(JSON.stringify(blockData));

    return { ...blockData, hash: blockHash, proposer: this.nodeId };
  }

  /**
   * Propose a new block for consensus
   * 
   * NOTE: In a real distributed system, this would broadcast the proposal.
   * For the assessment, we simulate the proposal and voting locally.
   * 
   * @param {Array} transactions - Transactions to include in block
   * @returns {Object} The proposed block
   */
  proposeBlock(transactions) {
    // 1. Validate all transactions (simplified: assume valid for now)
    // In a real scenario, we'd check signatures, format, etc.

    // 2. Create block proposal
    const blockProposal = this._createBlock(transactions);
    const blockHash = blockProposal.hash;

    // 3. Store proposal
    this.pendingProposals.set(blockHash, {
      proposal: blockProposal,
      votes: {},
    });

    // 4. Simulate self-vote
    this.voteOnBlock(blockHash, true);

    return blockProposal;
  }

  /**
   * Validate a block proposal
   * 
   * @param {Object} blockProposal - Proposed block
   * @returns {boolean} True if block is valid
   */
  validateBlockProposal(blockProposal) {
    // 1. Check block structure
    if (!blockProposal || !blockProposal.index || !blockProposal.hash || !blockProposal.previousHash) {
      return false;
    }

    // 2. Verify previous hash matches the last block on our chain
    const lastBlock = this.blockchain.getLastBlock();
    if (blockProposal.previousHash !== lastBlock.hash) {
      console.log(`Validation failed: Previous hash mismatch. Expected: ${lastBlock.hash}, Got: ${blockProposal.previousHash}`);
      return false;
    }

    // 3. Re-calculate hash to verify integrity
    const { hash: receivedHash, ...dataToHash } = blockProposal;
    const recalculatedHash = hash(JSON.stringify(dataToHash));
    if (receivedHash !== recalculatedHash) {
      console.log(`Validation failed: Hash mismatch. Recalculated: ${recalculatedHash}, Got: ${receivedHash}`);
      return false;
    }

    // 4. Validate all transactions (simplified: assume valid)
    // In a real scenario, we'd validate transaction structure and content.

    return true;
  }

  /**
   * Vote on a block proposal
   * 
   * @param {string} blockHash - Hash of proposed block
   * @param {boolean} isValid - Whether block is valid
   * @param {string} voterId - ID of the node voting (defaults to local node)
   * @returns {Object} Vote object
   */
  voteOnBlock(blockHash, isValid, voterId = this.nodeId) {
    const proposalEntry = this.pendingProposals.get(blockHash);
    if (!proposalEntry) {
      throw new Error(`No pending proposal found for hash: ${blockHash}`);
    }

    const vote = {
      voterId,
      blockHash,
      isValid,
      timestamp: new Date().toISOString(),
    };

    proposalEntry.votes[voterId] = vote;
    return vote;
  }

  /**
   * Check if consensus is reached
   * 
   * @param {string} blockHash - Hash of proposed block
   * @returns {Object} Consensus status
   */
  checkConsensus(blockHash) {
    const proposalEntry = this.pendingProposals.get(blockHash);
    if (!proposalEntry) {
      return { reached: false, reason: 'Proposal not found' };
    }

    const totalNodes = this.nodeManager.getNodes().length;
    const votes = Object.values(proposalEntry.votes);
    const validVotes = votes.filter(v => v.isValid).length;
    const consensusReached = validVotes / totalNodes >= this.consensusThreshold;

    if (consensusReached) {
      // Add block to chain and clear proposal
      this.blockchain.addBlock(proposalEntry.proposal);
      this.pendingProposals.delete(blockHash);
      return { reached: true, block: proposalEntry.proposal };
    } else {
      return { reached: false, validVotes, totalNodes, requiredVotes: Math.ceil(totalNodes * this.consensusThreshold) };
    }
  }

  /**
   * Synchronize chain with network
   * 
   * @param {Array} networkChains - Chains from other nodes (simplified: just one longest chain)
   * @returns {Object} Sync result
   */
  syncChain(networkChains) {
    if (!networkChains || networkChains.length === 0) {
      return { synced: false, reason: 'No network chains provided' };
    }

    // Find the longest chain
    let longestChain = this.blockchain.chain;
    let longestChainSource = this.nodeId;

    for (const chain of networkChains) {
      if (chain.length > longestChain.length) {
        longestChain = chain;
        longestChainSource = 'network';
      }
    }

    // Validate and replace if the longest chain is valid and longer than ours
    if (longestChain.length > this.blockchain.chain.length) {
      // Simplified validation: check if the chain is valid (in a real app, this is complex)
      // For the assessment, we assume the longest chain is valid if it's from a trusted source.
      // We'll just check the last block's hash.
      const lastBlock = longestChain[longestChain.length - 1];
      const { hash: receivedHash, ...dataToHash } = lastBlock;
      const recalculatedHash = hash(JSON.stringify(dataToHash));

      if (receivedHash === recalculatedHash) {
        this.blockchain.chain = longestChain;
        return { synced: true, newLength: longestChain.length, source: longestChainSource };
      }
    }

    return { synced: false, reason: 'Local chain is the longest or network chain is invalid' };
  }

  /**
   * Handle node failure
   * 
   * @param {string} nodeId - Failed node ID
   * @returns {Object} Result
   */
  handleNodeFailure(nodeId) {
    this.nodeManager.removeNode(nodeId);
    console.log(`Node ${nodeId} failed and was removed. Total nodes: ${this.nodeManager.getNodes().length}`);
    return { success: true, message: `Node ${nodeId} removed.` };
  }
}

module.exports = ConsensusEngine;
