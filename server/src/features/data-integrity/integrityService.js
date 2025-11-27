const MerkleTree = require('./MerkleTree.js');

/**
 * Data Integrity Service
 * 
 * This service handles the creation, proof generation, and verification
 * of Merkle trees for data integrity, and stores roots on the blockchain.
 */
class IntegrityService {
  constructor(blockchain, data) {
    this.blockchain = blockchain;
    this.data = data;
    this.contractAddress = 'integrity-contract';
  }

  /**
   * Create Merkle tree for a batch of records
   * 
   * @param {Array} records - Array of medical records
   * @returns {Object} Merkle tree and root
   */
  async createMerkleTree(records) {
    if (!records || records.length === 0) {
      throw new Error('Cannot create Merkle tree from empty records.');
    }
    
    const tree = new MerkleTree(records);
    const root = tree.getRoot();

    return { tree, root };
  }

  /**
   * Generate proof for a specific record
   * 
   * @param {Object} record - The medical record object
   * @param {MerkleTree} tree - Merkle tree instance
   * @returns {Object} Proof object
   */
  async generateProof(record, tree) {
    if (!tree || !(tree instanceof MerkleTree)) {
      throw new Error('Invalid MerkleTree instance provided.');
    }
    
    try {
      const proof = tree.getProof(record);
      return proof;
    } catch (error) {
      throw new Error(`Failed to generate proof: ${error.message}`);
    }
  }

  /**
   * Verify record integrity
   * 
   * @param {Object} record - Medical record
   * @param {Object} proof - Merkle proof
   * @param {string} root - Expected root hash
   * @returns {boolean} True if valid
   */
  async verifyIntegrity(record, proof, root) {
    if (!record || !proof || !root) {
      throw new Error('Missing record, proof, or root for verification.');
    }
    
    return MerkleTree.verifyProof(record, proof, root);
  }

  /**
   * Verify batch of records
   * 
   * @param {Array} proofs - Array of {data, proof, root} objects
   * @returns {Object} Verification results
   */
  async verifyBatch(proofs) {
    if (!proofs || proofs.length === 0) {
      throw new Error('No proofs provided for batch verification.');
    }
    
    const results = proofs.map(p => ({
      ...p,
      isValid: MerkleTree.verifyProof(p.data, p.proof, p.root)
    }));
    
    const allValid = results.every(r => r.isValid);
    
    return { allValid, results };
  }

  /**
   * Store Merkle root on blockchain
   * 
   * @param {string} root - Merkle root hash
   * @param {string} description - Description of what this root represents
   * @returns {Object} Transaction result
   */
  async storeRootOnChain(root, description) {
    if (!root || !description) {
      throw new Error('Root and description are required to store on chain.');
    }
    
    const transactionData = {
      action: 'store-merkle-root',
      root,
      description,
      timestamp: new Date().toISOString(),
    };

    const transaction = this.blockchain.createTransaction(
      'system',
      this.contractAddress,
      transactionData
    );

    this.blockchain.addTransaction(transaction);
    return transaction;
  }
}

module.exports = IntegrityService;
