const { v4: uuidv4 } = require('uuid');
const { hash } = require('../../utils/helpers');
/**
 * Consent Contract - Smart Contract for Patient Consent Management
 * 
 * TODO: Implement this smart contract
 * 
 * This contract should:
 * 1. Manage patient consent grants and revocations
 * 2. Track consent expiration dates
 * 3. Enforce consent before data access
 * 4. Log all consent changes immutably on the blockchain
 * 5. Support different consent types (Data Access, AI Analysis, Research, etc.)
 * 
 * Requirements:
 * - All consent operations must create blockchain transactions
 * - Consent state must be queryable
 * - Consent history must be auditable
 * - Must prevent unauthorized consent modifications
 */
/**
 * Consent Contract - Smart Contract for Patient Consent Management
 * 
 * This contract manages patient consent grants and revocations, tracks expiration,
 * and logs all changes immutably on the blockchain.
 */
class ConsentContract {
  constructor(blockchain) {
    this.blockchain = blockchain;
    this.contractAddress = 'contract-' + uuidv4(); // Unique address for this contract
  }

  /**
   * Helper to query all consent-related transactions from the blockchain.
   * @returns {Array} Array of consent transactions.
   */
  _queryConsentTransactions() {
    const transactions = this.blockchain.getTransactionsByRecipient(this.contractAddress);
    return transactions.map(tx => ({ ...tx.data, timestamp: tx.timestamp, txId: tx.id }));
  }

  /**
   * Get the current state of consents for a patient.
   * @param {string} patientId - Patient ID
   * @returns {Object} Map of consentId to the latest consent state.
   */
  _getConsentsState(patientId) {
    const history = this._queryConsentTransactions()
      .filter(tx => tx.patientId === patientId)
      .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    const consents = {};
    for (const tx of history) {
      if (tx.action === 'grant') {
        consents[tx.consentId] = { ...tx, status: 'granted' };
      } else if (tx.action === 'revoke' && consents[tx.consentId]) {
        consents[tx.consentId].status = 'revoked';
        consents[tx.consentId].revokedBy = tx.revokedBy;
        consents[tx.consentId].revokedAt = tx.timestamp;
      }
    }
    return consents;
  }

  /**
   * Grant consent for a patient to a clinician
   * 
   * @param {string} patientId - Patient ID
   * @param {string} clinicianId - Clinician ID
   * @param {string} consentType - Type of consent (e.g., 'Data Access', 'AI Analysis')
   * @param {Object} options - Additional options (expiresAt, purpose, etc.)
   * @returns {Object} Transaction result
   */
  grantConsent(patientId, clinicianId, consentType, options = {}) {
    const consentId = uuidv4();
    const transactionData = {
      action: 'grant',
      consentId,
      patientId,
      clinicianId,
      consentType,
      expiresAt: options.expiresAt || null,
      purpose: options.purpose || 'Treatment',
      grantedAt: new Date().toISOString(),
    };

    const transaction = this.blockchain.createTransaction(
      'system',
      this.contractAddress,
      transactionData
    );

    this.blockchain.addTransaction(transaction);
    return transaction;
  }

  /**
   * Revoke consent
   * 
   * @param {string} consentId - Consent record ID
   * @param {string} revokedBy - ID of entity revoking (patient or authorized party)
   * @returns {Object} Transaction result
   */
  revokeConsent(consentId, revokedBy) {
    // Check if the consent exists and is active
    const activeConsents = this.getActiveConsents(null); // Check all active consents
    const consentToRevoke = activeConsents.find(c => c.consentId === consentId);

    if (!consentToRevoke) {
      throw new Error(`Consent with ID ${consentId} not found or already revoked/expired.`);
    }

    const transactionData = {
      action: 'revoke',
      consentId,
      revokedBy,
      revokedAt: new Date().toISOString(),
      patientId: consentToRevoke.patientId,
      clinicianId: consentToRevoke.clinicianId,
      consentType: consentToRevoke.consentType,
    };

    const transaction = this.blockchain.createTransaction(
      revokedBy,
      this.contractAddress,
      transactionData
    );

    this.blockchain.addTransaction(transaction);
    return transaction;
  }

  /**
   * Check if consent exists and is valid
   * 
   * @param {string} patientId - Patient ID
   * @param {string} clinicianId - Clinician ID
   * @param {string} consentType - Type of consent to check
   * @returns {boolean} True if valid consent exists
   */
  hasValidConsent(patientId, clinicianId, consentType) {
    const activeConsents = this.getActiveConsents(patientId);
    const now = new Date();

    return activeConsents.some(consent =>
      consent.clinicianId === clinicianId &&
      consent.consentType === consentType &&
      (!consent.expiresAt || new Date(consent.expiresAt) > now)
    );
  }

  /**
   * Get consent history for a patient
   * 
   * @param {string} patientId - Patient ID
   * @returns {Array} Array of consent records
   */
  getConsentHistory(patientId) {
    return this._queryConsentTransactions()
      .filter(tx => tx.patientId === patientId)
      .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  }

  /**
   * Get active consents for a patient (or all if patientId is null)
   * 
   * @param {string | null} patientId - Patient ID or null for all
   * @returns {Array} Array of active consent records
   */
  getActiveConsents(patientId = null) {
    const consentsState = this._getConsentsState(patientId);
    const now = new Date();

    return Object.values(consentsState).filter(consent => {
      const isForPatient = patientId ? consent.patientId === patientId : true;
      const isActive = consent.status === 'granted';
      const isNotExpired = !consent.expiresAt || new Date(consent.expiresAt) > now;
      return isForPatient && isActive && isNotExpired;
    });
  }
}

module.exports = ConsentContract;
