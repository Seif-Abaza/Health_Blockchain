const crypto = require('crypto');

/**
 * Merkle Tree Implementation
 * 
 * This class builds a Merkle tree from data items, generates Merkle proofs,
 * and supports verification of proofs against the Merkle root.
 */
class MerkleTree {
  constructor(data = []) {
    this.leaves = [];
    this.root = null;
    this.levels = [];
    
    if (data.length > 0) {
      this.buildTree(data);
    }
  }

  /**
   * Hash a piece of data using SHA-256.
   * 
   * @param {string|Object} data - Data to hash
   * @returns {string} Hash value
   */
  static hash(data) {
    const dataString = typeof data === 'object' ? JSON.stringify(data) : String(data);
    return crypto.createHash('sha256').update(dataString).digest('hex');
  }

  /**
   * Build Merkle tree from data
   * 
   * @param {Array} data - Array of data items
   */
  buildTree(data) {
    // 1. Hash all leaves
    this.leaves = data.map(item => MerkleTree.hash(item));
    if (this.leaves.length === 0) {
      this.root = null;
      this.levels = [];
      return;
    }

    this.levels = [this.leaves];
    let currentLevel = this.leaves;

    // 2. Build tree levels bottom-up
    while (currentLevel.length > 1) {
      const nextLevel = [];
      // Handle odd number of nodes (duplicate last node)
      if (currentLevel.length % 2 !== 0) {
        currentLevel.push(currentLevel[currentLevel.length - 1]);
      }

      for (let i = 0; i < currentLevel.length; i += 2) {
        const left = currentLevel[i];
        const right = currentLevel[i + 1];
        // Concatenate and hash the pair
        const combinedHash = MerkleTree.hash(left + right);
        nextLevel.push(combinedHash);
      }

      this.levels.push(nextLevel);
      currentLevel = nextLevel;
    }

    // 3. Set this.root to root hash
    this.root = currentLevel[0];
  }

  /**
   * Get Merkle root
   * 
   * @returns {string} Root hash
   */
  getRoot() {
    return this.root;
  }

  /**
   * Generate proof for a data item
   * 
   * @param {string|Object} data - Data item to prove
   * @returns {Object} Proof object with path and hashes
   */
  getProof(data) {
    const leafHash = MerkleTree.hash(data);
    const leafIndex = this.leaves.findIndex(l => l === leafHash);

    if (leafIndex === -1) {
      throw new Error('Data item not found in the tree.');
    }

    const proof = {
      leaf: leafHash,
      path: [],
      root: this.root,
    };

    let currentHash = leafHash;
    let currentIndex = leafIndex;

    for (let i = 0; i < this.levels.length - 1; i++) {
      const level = this.levels[i];
      const isRightNode = currentIndex % 2 !== 0;
      const siblingIndex = isRightNode ? currentIndex - 1 : currentIndex + 1;
      const siblingHash = level[siblingIndex];
      
      // Handle the case where the last node was duplicated
      if (siblingHash === currentHash && siblingIndex === currentIndex) {
          // This is the duplicated node, no sibling hash needed for proof
          continue;
      }

      proof.path.push({
        hash: siblingHash,
        position: isRightNode ? 'left' : 'right',
      });

      // Move up to the next level
      currentIndex = Math.floor(currentIndex / 2);
      currentHash = MerkleTree.hash(level[currentIndex * 2] + level[currentIndex * 2 + 1]);
    }

    return proof;
  }

  /**
   * Verify a proof against root
   * 
   * @param {string|Object} data - Original data
   * @param {Object} proof - Proof object
   * @param {string} root - Expected root hash
   * @returns {boolean} True if proof is valid
   */
  static verifyProof(data, proof, root) {
    let currentHash = MerkleTree.hash(data);

    if (currentHash !== proof.leaf) {
        return false; // Initial leaf hash mismatch
    }

    for (const step of proof.path) {
      const siblingHash = step.hash;
      const position = step.position;

      if (position === 'left') {
        currentHash = MerkleTree.hash(siblingHash + currentHash);
      } else if (position === 'right') {
        currentHash = MerkleTree.hash(currentHash + siblingHash);
      } else {
        return false; // Invalid position
      }
    }

    return currentHash === root;
  }

  /**
   * Verify multiple proofs in batch
   * 
   * @param {Array} proofs - Array of {data, proof, root} objects
   * @returns {boolean} True if all proofs are valid
   */
  static verifyBatch(proofs) {
    return proofs.every(p => MerkleTree.verifyProof(p.data, p.proof, p.root));
  }
}

module.exports = MerkleTree;
