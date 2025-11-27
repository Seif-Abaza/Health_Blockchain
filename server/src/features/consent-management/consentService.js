const ConsentContract = require('./ConsentContract.js');

/**
 * Consent Service - Service layer for consent management
 * 
 * This service handles business logic, validates data against mock data,
 * and interacts with the ConsentContract for blockchain operations.
 */
class ConsentService {
  constructor(blockchain, data) {
    this.contract = new ConsentContract(blockchain);
    this.data = data; // Access to mock data (patients, clinicians, etc.)
  }

  _validateUser(id, type) {
    if (type === 'patient' && !this.data.patients.find(p => p.id === id)) {
      throw new Error(`Patient with ID ${id} not found.`);
    }
    if (type === 'clinician' && !this.data.clinicians.find(c => c.id === id)) {
      throw new Error(`Clinician with ID ${id} not found.`);
    }
  }

  /**
   * Grant consent
   */
  async grantConsent(patientId, clinicianId, consentType, options = {}) {
    this._validateUser(patientId, 'patient');
    this._validateUser(clinicianId, 'clinician');

    // Check for existing valid consent to prevent duplicates
    const hasConsent = this.contract.hasValidConsent(patientId, clinicianId, consentType);
    if (hasConsent) {
      throw new Error(`Valid consent of type '${consentType}' already exists for patient ${patientId} and clinician ${clinicianId}.`);
    }

    try {
      const transaction = this.contract.grantConsent(patientId, clinicianId, consentType, options);
      return { success: true, transactionId: transaction.id, consentId: transaction.data.consentId };
    } catch (error) {
      console.error('Error granting consent:', error.message);
      throw new Error(`Failed to grant consent: ${error.message}`);
    }
  }

  /**
   * Revoke consent
   */
  async revokeConsent(consentId, revokedBy) {
    try {
      const transaction = this.contract.revokeConsent(consentId, revokedBy);
      return { success: true, transactionId: transaction.id, consentId };
    } catch (error) {
      console.error('Error revoking consent:', error.message);
      throw new Error(`Failed to revoke consent: ${error.message}`);
    }
  }

  /**
   * Check consent validity
   */
  async checkConsent(patientId, clinicianId, consentType) {
    this._validateUser(patientId, 'patient');
    this._validateUser(clinicianId, 'clinician');

    try {
      const isValid = this.contract.hasValidConsent(patientId, clinicianId, consentType);
      return { isValid };
    } catch (error) {
      console.error('Error checking consent:', error.message);
      throw new Error(`Failed to check consent: ${error.message}`);
    }
  }

  /**
   * Get consent history
   */
  async getConsentHistory(patientId) {
    this._validateUser(patientId, 'patient');

    try {
      const history = this.contract.getConsentHistory(patientId);
      return { patientId, history };
    } catch (error) {
      console.error('Error getting consent history:', error.message);
      throw new Error(`Failed to get consent history: ${error.message}`);
    }
  }

  /**
   * Get active consents
   */
  async getActiveConsents(patientId) {
    this._validateUser(patientId, 'patient');

    try {
      const activeConsents = this.contract.getActiveConsents(patientId);
      return { patientId, activeConsents };
    } catch (error) {
      console.error('Error getting active consents:', error.message);
      throw new Error(`Failed to get active consents: ${error.message}`);
    }
  }
}

module.exports = ConsentService;
