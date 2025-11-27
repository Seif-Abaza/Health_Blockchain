const ConsensusEngine = require('./ConsensusEngine.js');

/**
 * Consensus Service
 * 
 * This service acts as the business logic layer for the Consensus Engine,
 * providing a high-level API for controllers.
 */
class ConsensusService {
  constructor(blockchain, nodeManager) {
    this.engine = new ConsensusEngine(blockchain, nodeManager);
  }

  /**
   * Propose block
   */
  async proposeBlock(transactions) {
    try {
      const blockProposal = this.engine.proposeBlock(transactions);
      return { success: true, blockHash: blockProposal.hash, block: blockProposal };
    } catch (error) {
      console.error('Error proposing block:', error.message);
      throw new Error(`Failed to propose block: ${error.message}`);
    }
  }

  /**
   * Validate block
   */
  async validateBlock(blockProposal) {
    try {
      const isValid = this.engine.validateBlockProposal(blockProposal);
      return { isValid };
    } catch (error) {
      console.error('Error validating block:', error.message);
      throw new Error(`Failed to validate block: ${error.message}`);
    }
  }

  /**
   * Vote on block
   */
  async voteOnBlock(blockHash, isValid, voterId) {
    try {
      const vote = this.engine.voteOnBlock(blockHash, isValid, voterId);
      const consensusStatus = this.engine.checkConsensus(blockHash);
      
      return { vote, consensusStatus };
    } catch (error) {
      console.error('Error voting on block:', error.message);
      throw new Error(`Failed to vote on block: ${error.message}`);
    }
  }

  /**
   * Sync chain
   * 
   * NOTE: For the assessment, we simulate the network chains by just using the local chain
   * as the only chain to compare against, unless the controller provides a network chain.
   */
  async syncChain(networkChains = []) {
    try {
      // Add local chain to the list of chains to compare
      const chainsToCompare = [...networkChains, this.engine.blockchain.chain];
      const result = this.engine.syncChain(chainsToCompare);
      return result;
    } catch (error) {
      console.error('Error syncing chain:', error.message);
      throw new Error(`Failed to sync chain: ${error.message}`);
    }
  }
}

module.exports = ConsensusService;
