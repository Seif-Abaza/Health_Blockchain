const { v4: uuidv4 } = require('uuid');

/**
 * Audit Logger - Immutable logging system
 * 
 * This class logs various security and operational events as immutable transactions
 * on the blockchain, ensuring a tamper-proof audit trail.
 */
class AuditLogger {
  constructor(blockchain) {
    this.blockchain = blockchain;
    this.contractAddress = 'audit-logger';
  }

  /**
   * Helper to create a standard audit log transaction.
   * @param {string} type - Type of audit log (e.g., 'data-access', 'consent-change').
   * @param {Object} data - Specific log data.
   * @returns {Object} Transaction result.
   */
  _createLogTransaction(type, data) {
    const logEntry = {
      logId: uuidv4(),
      type,
      timestamp: new Date().toISOString(),
      ...data,
    };

    const transaction = this.blockchain.createTransaction(
      logEntry.actorId || 'system',
      this.contractAddress,
      logEntry
    );

    this.blockchain.addTransaction(transaction);
    return transaction;
  }

  /**
   * Log a data access attempt
   */
  async logDataAccess(accessLog) {
    const requiredFields = ['actorId', 'resourceId', 'resourceType', 'granted', 'reason'];
    for (const field of requiredFields) {
      if (accessLog[field] === undefined) {
        throw new Error(`Missing required field in data access log: ${field}`);
      }
    }

    return this._createLogTransaction('data-access', {
      ...accessLog,
      action: 'read',
    });
  }

  /**
   * Log a consent change
   */
  async logConsentChange(consentLog) {
    const requiredFields = ['consentId', 'action', 'actorId', 'patientId'];
    for (const field of requiredFields) {
      if (consentLog[field] === undefined) {
        throw new Error(`Missing required field in consent change log: ${field}`);
      }
    }

    return this._createLogTransaction('consent-change', consentLog);
  }

  /**
   * Log an AI diagnostic submission
   */
  async logAIDiagnostic(aiLog) {
    const requiredFields = ['modelId', 'recordId', 'result', 'confidence'];
    for (const field of requiredFields) {
      if (aiLog[field] === undefined) {
        throw new Error(`Missing required field in AI diagnostic log: ${field}`);
      }
    }

    return this._createLogTransaction('ai-diagnostic', {
      ...aiLog,
      action: 'submit-diagnostic',
      actorId: aiLog.actorId || 'ai-system',
    });
  }

  /**
   * Query audit logs
   */
  async queryLogs(filters = {}) {
    const allLogs = this.blockchain.getTransactionsByRecipient(this.contractAddress)
      .map(tx => tx.data);

    return allLogs.filter(log => {
      let matches = true;

      if (filters.actorId && log.actorId !== filters.actorId) matches = false;
      if (filters.resourceId && log.resourceId !== filters.resourceId) matches = false;
      if (filters.resourceType && log.resourceType !== filters.resourceType) matches = false;
      if (filters.action && log.action !== filters.action) matches = false;
      if (filters.type && log.type !== filters.type) matches = false;

      if (filters.startDate) {
        const logDate = new Date(log.timestamp);
        const startDate = new Date(filters.startDate);
        if (logDate < startDate) matches = false;
      }

      if (filters.endDate) {
        const logDate = new Date(log.timestamp);
        const endDate = new Date(filters.endDate);
        if (logDate > endDate) matches = false;
      }

      return matches;
    }).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  }

  /**
   * Get audit trail for a specific resource
   */
  async getAuditTrail(resourceId, resourceType) {
    if (!resourceId || !resourceType) {
      throw new Error('Both resourceId and resourceType are required.');
    }

    const filters = { resourceId, resourceType };
    return this.queryLogs(filters);
  }
}

module.exports = AuditLogger;
