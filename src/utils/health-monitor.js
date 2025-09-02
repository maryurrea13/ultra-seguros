const AWS = require('aws-sdk');
const dynamodb = new AWS.DynamoDB.DocumentClient();

class HealthMonitor {
  constructor() {
    this.tableName = process.env.HEALTH_TABLE;
    this.errorThresholdLevel2 = parseInt(process.env.ERROR_THRESHOLD_LEVEL_2) || 5;
    this.errorThresholdLevel3 = parseInt(process.env.ERROR_THRESHOLD_LEVEL_3) || 10;
    this.recoveryThreshold = parseInt(process.env.RECOVERY_THRESHOLD) || 3;
    this.currentLevel = 'FULL';
    this.errorCount = 0;
    this.successCount = 0;
    this.lastTransition = new Date().toISOString();
  }

  async recordRequest(success, error = false) {
    try {
      const timestamp = new Date().toISOString();
      
      if (error) {
        this.errorCount++;
        this.successCount = 0;
      } else {
        this.successCount++;
        if (this.successCount >= this.recoveryThreshold) {
          this.errorCount = Math.max(0, this.errorCount - 1);
        }
      }

      // Determinar el nivel de servicio basado en el conteo de errores
      const newLevel = this.determineServiceLevel();
      
      if (newLevel !== this.currentLevel) {
        await this.transitionServiceLevel(newLevel, timestamp);
      }

      // Registrar métricas en DynamoDB
      await this.recordMetrics({
        timestamp,
        success,
        error,
        currentLevel: this.currentLevel,
        errorCount: this.errorCount,
        successCount: this.successCount
      });

      // Publicar métricas en CloudWatch
      await this.publishCloudWatchMetrics();

      return {
        currentLevel: this.currentLevel,
        errorCount: this.errorCount,
        successCount: this.successCount,
        shouldDegrade: this.shouldDegrade()
      };
    } catch (err) {
      console.error('Error recording request:', err);
      throw err;
    }
  }

  determineServiceLevel() {
    if (this.errorCount >= this.errorThresholdLevel3) {
      return 'MAINTENANCE';
    } else if (this.errorCount >= this.errorThresholdLevel2) {
      return 'DEGRADED';
    } else if (this.errorCount < this.recoveryThreshold && this.successCount >= this.recoveryThreshold) {
      return 'FULL';
    }
    return this.currentLevel;
  }

  shouldDegrade() {
    return this.currentLevel !== 'FULL';
  }

  async transitionServiceLevel(newLevel, timestamp) {
    const oldLevel = this.currentLevel;
    this.currentLevel = newLevel;
    this.lastTransition = timestamp;

    console.log(`🚨 TRANSICIÓN DE SERVICIO: ${oldLevel} → ${newLevel} en ${timestamp}`);
    
    // Registrar la transición
    await this.recordTransition(oldLevel, newLevel, timestamp);
    
    // Actualizar el estado global del sistema
    await this.updateSystemState(newLevel, timestamp);
  }

  async recordMetrics(metrics) {
    const params = {
      TableName: this.tableName,
      Item: {
        id: `metrics_${Date.now()}`,
        ...metrics,
        ttl: Math.floor(Date.now() / 1000) + (24 * 60 * 60) // 24 horas
      }
    };

    try {
      await dynamodb.put(params).promise();
    } catch (err) {
      console.error('Error recording metrics:', err);
    }
  }

  async recordTransition(fromLevel, toLevel, timestamp) {
    const params = {
      TableName: this.tableName,
      Item: {
        id: `transition_${Date.now()}`,
        fromLevel,
        toLevel,
        timestamp,
        errorCount: this.errorCount,
        successCount: this.successCount,
        ttl: Math.floor(Date.now() / 1000) + (24 * 60 * 60)
      }
    };

    try {
      await dynamodb.put(params).promise();
    } catch (err) {
      console.error('Error recording transition:', err);
    }
  }

  async updateSystemState(level, timestamp) {
    const params = {
      TableName: this.tableName,
      Item: {
        id: 'system_state',
        currentLevel: level,
        lastTransition: timestamp,
        errorCount: this.errorCount,
        successCount: this.successCount,
        ttl: Math.floor(Date.now() / 1000) + (24 * 60 * 60)
      }
    };

    try {
      await dynamodb.put(params).promise();
    } catch (err) {
      console.error('Error updating system state:', err);
    }
  }

  async publishCloudWatchMetrics() {
    const cloudwatch = new AWS.CloudWatch();
    
    const params = {
      Namespace: 'UltraSeguros/SystemHealth',
      MetricData: [
        {
          MetricName: 'ServiceLevel',
          Value: this.getServiceLevelValue(),
          Unit: 'None',
          Timestamp: new Date()
        },
        {
          MetricName: 'ErrorCount',
          Value: this.errorCount,
          Unit: 'Count',
          Timestamp: new Date()
        },
        {
          MetricName: 'SuccessCount',
          Value: this.successCount,
          Unit: 'Count',
          Timestamp: new Date()
        }
      ]
    };

    try {
      await cloudwatch.putMetricData(params).promise();
    } catch (err) {
      console.error('Error publishing CloudWatch metrics:', err);
    }
  }

  getServiceLevelValue() {
    switch (this.currentLevel) {
      case 'FULL': return 1;
      case 'DEGRADED': return 2;
      case 'MAINTENANCE': return 3;
      default: return 1;
    }
  }

  async getSystemHealth() {
    try {
      const params = {
        TableName: this.tableName,
        Key: { id: 'system_state' }
      };

      const result = await dynamodb.get(params).promise();
      return result.Item || {
        currentLevel: 'FULL',
        errorCount: 0,
        successCount: 0,
        lastTransition: new Date().toISOString()
      };
    } catch (err) {
      console.error('Error getting system health:', err);
      return {
        currentLevel: 'FULL',
        errorCount: 0,
        successCount: 0,
        lastTransition: new Date().toISOString()
      };
    }
  }

  async resetHealth() {
    this.errorCount = 0;
    this.successCount = 0;
    this.currentLevel = 'FULL';
    this.lastTransition = new Date().toISOString();
    
    await this.updateSystemState('FULL', this.lastTransition);
    console.log('🔄 Sistema de salud reseteado a nivel FULL');
  }
}

module.exports = HealthMonitor;


