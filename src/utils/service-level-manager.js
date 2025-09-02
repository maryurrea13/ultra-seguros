const CircuitBreaker = require('./circuit-breaker');
const AWS = require('aws-sdk');

class ServiceLevelManager {
  constructor(options = {}) {
    this.circuitBreaker = new CircuitBreaker({
      failureThreshold: options.failureThreshold || 15,
      recoveryTimeout: options.recoveryTimeout || 30000,
      expectedResponseTime: options.expectedResponseTime || 1000,
      maxResponseTime: options.maxResponseTime || 3000
    });
    
    // Configurar DynamoDB
    this.dynamodb = new AWS.DynamoDB.DocumentClient();
    this.tableName = process.env.HEALTH_TABLE || 'ultra-seguros-system-health';
    this.stateId = 'system-state';
    
    // Estado inicial (se cargará desde DynamoDB)
    this.currentLevel = 'FULL';
    this.errorCount = 0;
    this.consecutiveSuccesses = 0;
    
    // Umbrales según enunciado
    this.degradationThresholds = {
      DEGRADED: 5,    // Nivel 1 → 2 después de 5 errores
      MAINTENANCE: 10 // Nivel 2 → 3 después de 10 errores
    };
    
    this.recoveryThreshold = 3; // Se requieren 3 éxitos consecutivos para recuperar
    
    // Cargar estado desde DynamoDB
    this.loadStateFromDynamoDB();
  }

  // CARGAR estado desde DynamoDB
  async loadStateFromDynamoDB() {
    try {
      const params = {
        TableName: this.tableName,
        Key: { id: this.stateId }
      };
      
      const result = await this.dynamodb.get(params).promise();
      
      if (result.Item) {
        this.currentLevel = result.Item.currentLevel || 'FULL';
        this.errorCount = result.Item.errorCount || 0;
        this.consecutiveSuccesses = result.Item.consecutiveSuccesses || 0;
        console.log(`📂 Estado cargado desde DynamoDB: ${this.currentLevel}, ${this.errorCount}, ${this.consecutiveSuccesses}`);
      } else {
        console.log(`🆕 Estado inicial creado: ${this.currentLevel}, ${this.errorCount}, ${this.consecutiveSuccesses}`);
      }
    } catch (error) {
      console.error(`❌ Error cargando estado desde DynamoDB: ${error.message}`);
      // Mantener estado por defecto si hay error
    }
  }

  // PERSISTIR estado en DynamoDB
  async persistStateToDynamoDB() {
    try {
      const params = {
        TableName: this.tableName,
        Item: {
          id: this.stateId,
          currentLevel: this.currentLevel,
          errorCount: this.errorCount,
          consecutiveSuccesses: this.consecutiveSuccesses,
          timestamp: new Date().toISOString(),
          ttl: Math.floor(Date.now() / 1000) + (24 * 60 * 60) // 24 horas
        }
      };
      
      await this.dynamodb.put(params).promise();
      console.log(`💾 Estado persistido en DynamoDB: ${this.currentLevel}, ${this.errorCount}, ${this.consecutiveSuccesses}`);
    } catch (error) {
      console.error(`❌ Error persistiendo estado en DynamoDB: ${error.message}`);
    }
  }

  async executeOperation(operation, payload) {
    try {
      // Ejecutar la operación
      const result = await this.circuitBreaker.execute(async () => {
        return await operation(payload);
      });
      
      // ÉXITO: incrementar contador de éxitos consecutivos
      this.consecutiveSuccesses++;
      console.log(`✅ ÉXITO #${this.consecutiveSuccesses} consecutivo - Nivel actual: ${this.currentLevel}`);
      
      // SOLO evaluar recuperación si estamos en MAINTENANCE (Nivel 3)
      if (this.currentLevel === 'MAINTENANCE') {
        console.log(`🔍 EVALUANDO RECUPERACIÓN desde MAINTENANCE (Nivel 3)`);
        this.evaluateRecovery();
      }
      
      // PERSISTIR estado en DynamoDB después de éxito
      await this.persistStateToDynamoDB();
      
      return {
        success: true,
        result,
        serviceLevel: this.getServiceLevelNumber(),
        currentLevel: this.currentLevel
      };
      
    } catch (error) {
      // ERROR: incrementar contador y evaluar degradación
      this.errorCount++;
      this.consecutiveSuccesses = 0; // Resetear éxitos consecutivos
      console.log(`🔥 ERROR #${this.errorCount} - Nivel actual: ${this.currentLevel}`);
      
      // Evaluar degradación
      this.evaluateDegradation();
      
      // PERSISTIR estado en DynamoDB después de error
      await this.persistStateToDynamoDB();
      
      // Lanzar error con información del nivel
      const errorWithLevel = new Error(error.message);
      errorWithLevel.serviceLevel = this.getServiceLevelNumber();
      errorWithLevel.currentLevel = this.currentLevel;
      
      throw errorWithLevel;
    }
  }

  evaluateDegradation() {
    const oldLevel = this.currentLevel;
    
    console.log(`🔍 EVALUANDO DEGRADACIÓN: Nivel actual=${this.currentLevel}, Errores=${this.errorCount}`);
    console.log(`🔍 UMBRALES: DEGRADED=${this.degradationThresholds.DEGRADED}, MAINTENANCE=${this.degradationThresholds.MAINTENANCE}`);
    
    // Lógica de degradación según enunciado
    if (this.errorCount >= this.degradationThresholds.MAINTENANCE) {
      this.currentLevel = 'MAINTENANCE';
      console.log(`🚨 DEGRADACIÓN: ${oldLevel} → MAINTENANCE (${this.errorCount} errores >= ${this.degradationThresholds.MAINTENANCE})`);
    } else if (this.errorCount >= this.degradationThresholds.DEGRADED) {
      this.currentLevel = 'DEGRADED';
      console.log(`⚠️ DEGRADACIÓN: ${oldLevel} → DEGRADED (${this.errorCount} errores >= ${this.degradationThresholds.DEGRADED})`);
    } else {
      this.currentLevel = 'FULL';
      console.log(`✅ MANTENIENDO: FULL (${this.errorCount} errores < ${this.degradationThresholds.DEGRADED})`);
    }
    
    if (oldLevel !== this.currentLevel) {
      console.log(`🚨 TRANSICIÓN COMPLETADA: ${oldLevel} → ${this.currentLevel}`);
    } else {
      console.log(`ℹ️ SIN CAMBIO: Manteniendo nivel ${this.currentLevel}`);
    }
  }

  evaluateRecovery() {
    // IMPORTANTE: Solo recuperar desde MAINTENANCE (Nivel 3)
    if (this.currentLevel !== 'MAINTENANCE') {
      console.log(`❌ No se puede recuperar desde nivel ${this.currentLevel} - Solo desde MAINTENANCE`);
      return;
    }
    
    // Solo recuperar si tenemos suficientes éxitos consecutivos
    if (this.consecutiveSuccesses < this.recoveryThreshold) {
      console.log(`❌ Éxitos insuficientes para recuperar: ${this.consecutiveSuccesses}/${this.recoveryThreshold}`);
      return;
    }
    
    // Recuperación: Nivel 3 → Nivel 2
    const oldLevel = this.currentLevel;
    this.currentLevel = 'DEGRADED';
    this.consecutiveSuccesses = 0; // Resetear para nueva fase
    
    console.log(`🔄 RECUPERACIÓN: MAINTENANCE → DEGRADED`);
    console.log(`📋 IMPORTANTE: Ahora está en Nivel 2 y NO puede recuperar más hasta volver a Nivel 3`);
    
    console.log(`🔄 RECUPERACIÓN COMPLETADA: ${oldLevel} → ${this.currentLevel}`);
  }

  getServiceLevelNumber() {
    switch (this.currentLevel) {
      case 'FULL': return 1;
      case 'DEGRADED': return 2;
      case 'MAINTENANCE': return 3;
      default: return 1;
    }
  }

  getServiceLevelInfo() {
    return {
      currentLevel: this.currentLevel,
      serviceLevel: this.getServiceLevelNumber(),
      errorCount: this.errorCount,
      consecutiveSuccesses: this.consecutiveSuccesses,
      thresholds: this.degradationThresholds
    };
  }

  reset() {
    this.currentLevel = 'FULL';
    this.errorCount = 0;
    this.consecutiveSuccesses = 0;
    this.circuitBreaker.reset();
    console.log(`🔄 SISTEMA RESETEADO a Nivel 1 (FULL)`);
  }
}

module.exports = ServiceLevelManager;

