const ZKProof = require('./ZKProof.js');

/**
 * ZK Proof Service
 * 
 * This service acts as the business logic layer for Zero-Knowledge Proofs,
 * interacting with the ZKProof contract to generate and verify proofs.
 */
class ZKService {
  constructor(blockchain, data) {
    this.blockchain = blockchain;
    this.data = data;
  }

  /**
   * Generate consent proof
   * Proves that a specific consent configuration exists without revealing the details.
   */
  async generateConsentProof(patientId, clinicianId, consentType) {
    if (!patientId || !clinicianId || !consentType) {
      throw new Error('Missing required fields: patientId, clinicianId, consentType');
    }
    
    // The secret data is the combination of the consent details
    const secretData = { patientId, clinicianId, consentType };
    
    try {
      const proof = ZKProof.generateProof(secretData);
      return { proof };
    } catch (error) {
      console.error('Error generating consent proof:', error.message);
      throw new Error(`Failed to generate consent proof: ${error.message}`);
    }
  }

  /**
   * Verify consent proof
   * The verifier must know the expected consent details to verify the commitment.
   */
  async verifyConsentProof(proof, patientId, clinicianId, consentType) {
    if (!proof || !patientId || !clinicianId || !consentType) {
      throw new Error('Missing required fields: proof, patientId, clinicianId, consentType');
    }
    
    const expectedData = { patientId, clinicianId, consentType };
    
    try {
      const isValid = ZKProof.verifyProof(proof, expectedData);
      return { isValid };
    } catch (error) {
      console.error('Error verifying consent proof:', error.message);
      throw new Error(`Failed to verify consent proof: ${error.message}`);
    }
  }

  /**
   * Generate permission proof
   * Proves that a user has a set of permissions without revealing the user ID.
   */
  async generatePermissionProof(userId, permissions) {
    if (!userId || !permissions || !Array.isArray(permissions)) {
      throw new Error('Missing required fields: userId, permissions (array)');
    }
    
    try {
      const proof = ZKProof.generatePermissionProof(userId, permissions);
      return { proof };
    } catch (error) {
      console.error('Error generating permission proof:', error.message);
      throw new Error(`Failed to generate permission proof: ${error.message}`);
    }
  }

  /**
   * Verify permission proof
   * The verifier must know the expected user ID and permissions to verify the commitment.
   */
  async verifyPermissionProof(proof, userId, permissions) {
    if (!proof || !userId || !permissions || !Array.isArray(permissions)) {
      throw new Error('Missing required fields: proof, userId, permissions (array)');
    }
    
    try {
      const isValid = ZKProof.verifyPermissionProof(proof, userId, permissions);
      return { isValid };
    } catch (error) {
      console.error('Error verifying permission proof:', error.message);
      throw new Error(`Failed to verify permission proof: ${error.message}`);
    }
  }
}

module.exports = ZKService;
