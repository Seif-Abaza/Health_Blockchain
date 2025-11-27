const AuditLogger = require('./AuditLogger.js');

/**
 * Audit Service
 * 
 * This service acts as the business logic layer for the Audit Trail,
 * interacting with the AuditLogger for blockchain operations.
 */
class AuditService {
  constructor(blockchain, data) {
    this.logger = new AuditLogger(blockchain);
    this.data = data;
  }

  /**
   * Log data access
   */
  async logDataAccess(accessLog) {
    try {
      const transaction = await this.logger.logDataAccess(accessLog);
      return { success: true, transactionId: transaction.id, logId: transaction.data.logId };
    } catch (error) {
      console.error('Error logging data access:', error.message);
      throw new Error(`Failed to log data access: ${error.message}`);
    }
  }

  /**
   * Log consent change
   */
  async logConsentChange(consentLog) {
    try {
      const transaction = await this.logger.logConsentChange(consentLog);
      return { success: true, transactionId: transaction.id, logId: transaction.data.logId };
    } catch (error) {
      console.error('Error logging consent change:', error.message);
      throw new Error(`Failed to log consent change: ${error.message}`);
    }
  }

  /**
   * Log AI diagnostic
   */
  async logAIDiagnostic(aiLog) {
    try {
      const transaction = await this.logger.logAIDiagnostic(aiLog);
      return { success: true, transactionId: transaction.id, logId: transaction.data.logId };
    } catch (error) {
      console.error('Error logging AI diagnostic:', error.message);
      throw new Error(`Failed to log AI diagnostic: ${error.message}`);
    }
  }

  /**
   * Query logs
   */
  async queryLogs(filters) {
    try {
      const logs = await this.logger.queryLogs(filters);
      return { logs, count: logs.length };
    } catch (error) {
      console.error('Error querying logs:', error.message);
      throw new Error(`Failed to query logs: ${error.message}`);
    }
  }

  /**
   * Get audit trail
   */
  async getAuditTrail(resourceId, resourceType) {
    try {
      const trail = await this.logger.getAuditTrail(resourceId, resourceType);
      return { resourceId, resourceType, trail, count: trail.length };
    } catch (error) {
      console.error('Error getting audit trail:', error.message);
      throw new Error(`Failed to get audit trail: ${error.message}`);
    }
  }
}

module.exports = AuditService;
