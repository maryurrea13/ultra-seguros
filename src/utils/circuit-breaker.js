  class CircuitBreaker {
  constructor(options = {}) {
    this.failureThreshold = options.failureThreshold || 5;
    this.recoveryTimeout = options.recoveryTimeout || 60000; // 1 minuto
    this.monitoringWindow = options.monitoringWindow || 30000; // 30 segundos
    this.expectedResponseTime = options.expectedResponseTime || 1000; // 1 segundo
    
    this.state = 'CLOSED'; // CLOSED, OPEN, HALF_OPEN
    this.failureCount = 0;
    this.successCount = 0;
    this.lastFailureTime = null;
    this.lastStateChange = Date.now();
    
    // Métricas de latencia
    this.responseTimes = [];
    this.maxResponseTime = options.maxResponseTime || 5000; // 5 segundos
    
    // Métricas de concurrencia
    this.concurrentRequests = 0;
    this.maxConcurrentRequests = options.maxConcurrentRequests || 10;
    
    // Historial de estados
    this.stateHistory = [];
  }

  async execute(operation) {
    if (this.state === 'OPEN') {
      if (this.shouldAttemptReset()) {
        this.transitionToHalfOpen();
      } else {
        throw new Error('Circuit breaker is OPEN - service unavailable');
      }
    }

    this.concurrentRequests++;
    
    try {
      const startTime = Date.now();
      const result = await operation();
      const responseTime = Date.now() - startTime;
      
      this.recordSuccess(responseTime);
      this.concurrentRequests--;
      
      return result;
    } catch (error) {
      this.concurrentRequests--;
      this.recordFailure();
      throw error;
    }
  }

  recordSuccess(responseTime) {
    this.successCount++;
    this.failureCount = Math.max(0, this.failureCount - 1);
    
    // Registrar tiempo de respuesta
    this.responseTimes.push(responseTime);
    if (this.responseTimes.length > 100) {
      this.responseTimes.shift();
    }
    
    // Verificar si podemos cerrar el circuito
    if (this.state === 'HALF_OPEN' && this.successCount >= 3) {
      this.transitionToClosed();
    }
    
    // Verificar si la latencia está mejorando
    if (this.state === 'DEGRADED' && this.getAverageResponseTime() < this.expectedResponseTime) {
      this.transitionToClosed();
    }
  }

  recordFailure() {
    this.failureCount++;
    this.successCount = 0;
    this.lastFailureTime = Date.now();
    
    // Verificar si debemos abrir el circuito
    if (this.failureCount >= this.failureThreshold) {
      this.transitionToOpen();
    }
    
    // Verificar si debemos degradar por latencia alta
    if (this.getAverageResponseTime() > this.maxResponseTime) {
      this.transitionToDegraded();
    }
  }

  getAverageResponseTime() {
    if (this.responseTimes.length === 0) return 0;
    return this.responseTimes.reduce((sum, time) => sum + time, 0) / this.responseTimes.length;
  }

  getFailureRate() {
    const total = this.failureCount + this.successCount;
    return total === 0 ? 0 : this.failureCount / total;
  }

  getConcurrencyLevel() {
    return this.concurrentRequests / this.maxConcurrentRequests;
  }

  shouldAttemptReset() {
    return Date.now() - this.lastFailureTime > this.recoveryTimeout;
  }

  transitionToOpen() {
    if (this.state !== 'OPEN') {
      this.state = 'OPEN';
      this.lastStateChange = Date.now();
      this.recordStateChange('OPEN');
    }
  }

  transitionToHalfOpen() {
    if (this.state !== 'HALF_OPEN') {
      this.state = 'HALF_OPEN';
      this.lastStateChange = Date.now();
      this.recordStateChange('HALF_OPEN');
    }
  }

  transitionToClosed() {
    if (this.state !== 'CLOSED') {
      this.state = 'CLOSED';
      this.lastStateChange = Date.now();
      this.recordStateChange('CLOSED');
    }
  }

  transitionToDegraded() {
    if (this.state !== 'DEGRADED') {
      this.state = 'DEGRADED';
      this.lastStateChange = Date.now();
      this.recordStateChange('DEGRADED');
    }
  }

  recordStateChange(newState) {
    this.stateHistory.push({
      state: newState,
      timestamp: new Date().toISOString(),
      failureCount: this.failureCount,
      successCount: this.successCount,
      averageResponseTime: this.getAverageResponseTime(),
      failureRate: this.getFailureRate(),
      concurrencyLevel: this.getConcurrencyLevel()
    });
    
    // Mantener solo los últimos 50 cambios de estado
    if (this.stateHistory.length > 50) {
      this.stateHistory.shift();
    }
  }

  getHealthMetrics() {
    return {
      state: this.state,
      failureCount: this.failureCount,
      successCount: this.successCount,
      failureRate: this.getFailureRate(),
      averageResponseTime: this.getAverageResponseTime(),
      concurrencyLevel: this.getConcurrencyLevel(),
      lastStateChange: this.lastStateChange,
      stateHistory: this.stateHistory.slice(-5) // Últimos 5 cambios
    };
  }

  reset() {
    this.state = 'CLOSED';
    this.failureCount = 0;
    this.successCount = 0;
    this.lastFailureTime = null;
    this.lastStateChange = Date.now();
    this.responseTimes = [];
    this.concurrentRequests = 0;
    this.stateHistory = [];
  }
}

module.exports = CircuitBreaker;
