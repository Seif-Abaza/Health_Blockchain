const crypto = require('crypto');
const { hash } = require('../../utils/helpers');

/**
 * Zero-Knowledge Proof Implementation (Simplified)
 * 
 * This class implements a simplified ZK proof system using cryptographic commitments
 * (hash with salt) to demonstrate the concept of proving knowledge without revealing
 * the underlying secret data.
 */
class ZKProof {
  
  /**
   * Generates a random salt for commitment.
   * @returns {string} Hex string of a random salt.
   */
  static generateSalt() {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Generates a cryptographic commitment (hash of data + salt).
   * @param {Object} data - The secret data to commit to.
   * @param {string} salt - The random salt (witness).
   * @returns {string} The commitment hash.
   */
  static _generateCommitment(data, salt) {
    const dataString = JSON.stringify(data);
    return hash(dataString + salt);
  }

  /**
   * Generate a ZK proof that proves knowledge of the data without revealing it.
   * 
   * @param {Object} secretData - The secret data (e.g., patientId, clinicianId, consentType).
   * @returns {Object} ZK proof object containing the commitment and the salt (as the simplified "verification key").
   */
  static generateProof(secretData) {
    const salt = ZKProof.generateSalt();
    const commitment = ZKProof._generateCommitment(secretData, salt);

    // The proof reveals the commitment (public output) and the salt (witness/verification key)
    // but not the original secretData.
    return {
      commitment,
      salt,
      timestamp: new Date().toISOString(),
      type: 'consent-proof',
    };
  }

  /**
   * Verify a ZK proof.
   * 
   * @param {Object} proof - ZK proof object containing commitment and salt.
   * @param {Object} expectedData - The data that the prover claims to have committed to.
   * @returns {boolean} True if the proof is valid (i.e., the commitment matches the expected data and salt).
   */
  static verifyProof(proof, expectedData) {
    if (!proof || !proof.commitment || !proof.salt || !expectedData) {
      return false;
    }

    const recalculatedCommitment = ZKProof._generateCommitment(expectedData, proof.salt);
    
    // The verification is successful if the recalculated commitment matches the one in the proof.
    return recalculatedCommitment === proof.commitment;
  }

  /**
   * Generate proof that user has permission without revealing identity.
   * 
   * @param {string} userId - User ID (secret).
   * @param {Array} permissions - Permissions to prove (secret).
   * @returns {Object} ZK permission proof.
   */
  static generatePermissionProof(userId, permissions) {
    const secretData = { userId, permissions: permissions.sort() };
    const salt = ZKProof.generateSalt();
    const commitment = ZKProof._generateCommitment(secretData, salt);

    // The proof reveals the commitment and the salt.
    return {
      commitment,
      salt,
      timestamp: new Date().toISOString(),
      type: 'permission-proof',
    };
  }

  /**
   * Verify permission proof.
   * 
   * @param {Object} proof - Permission proof.
   * @param {string} expectedUserId - The user ID that the prover claims to be.
   * @param {Array} expectedPermissions - The permissions that the prover claims to have.
   * @returns {boolean} True if the proof is valid.
   */
  static verifyPermissionProof(proof, expectedUserId, expectedPermissions) {
    if (!proof || !proof.commitment || !proof.salt || !expectedUserId || !expectedPermissions) {
      return false;
    }
    
    const expectedData = { userId: expectedUserId, permissions: expectedPermissions.sort() };
    const recalculatedCommitment = ZKProof._generateCommitment(expectedData, proof.salt);
    
    return recalculatedCommitment === proof.commitment;
  }
}

module.exports = ZKProof;
