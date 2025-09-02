class FailureSimulator {
  constructor(serviceLevelManager = null) {
    this.failureTypes = [
      'timeout',
      'database_error',
      'external_service_error',
      'memory_error',
      'network_error',
      'rate_limit_error'
    ];
    this.serviceLevelManager = serviceLevelManager;
  }

  async simulateFailure(failureType = null) {
    const type = failureType || this.failureTypes[Math.floor(Math.random() * this.failureTypes.length)];
    
    // Ejecutar directamente sin ServiceLevelManager para evitar doble conteo
    // El error será contabilizado por serviceLevelManager.executeOperation() en el handler
    return await this.executeFailureType(type);
  }
  
  async executeFailureType(type) {
    switch (type) {
      case 'timeout':
        return await this.simulateTimeout();
        
      case 'database_error':
        return await this.simulateDatabaseError();
        
      case 'external_service_error':
        return await this.simulateExternalServiceError();
        
      case 'memory_error':
        return await this.simulateMemoryError();
        
      case 'network_error':
        return await this.simulateNetworkError();
        
      case 'rate_limit_error':
        return await this.simulateRateLimitError();
        
      default:
        throw new Error(`Tipo de fallo desconocido: ${type}`);
    }
  }

  async simulateTimeout() {
    // Simular un timeout real (más de 5 segundos)
    const timeout = Math.random() * 3000 + 5000; // 5-8 segundos
    
    await new Promise(resolve => setTimeout(resolve, timeout));
    throw new Error('Request timeout - service unavailable');
  }

  async simulateDatabaseError() {
    // Simular error de base de datos con latencia variable
    const latency = Math.random() * 2000 + 1000; // 1-3 segundos
    
    await new Promise(resolve => setTimeout(resolve, latency));
    
    const dbErrors = [
      'Connection pool exhausted',
      'Database connection timeout',
      'Query execution failed',
      'Transaction deadlock detected',
      'Insufficient database resources'
    ];
    
    const randomError = dbErrors[Math.floor(Math.random() * dbErrors.length)];
    throw new Error(`Database error: ${randomError}`);
  }

  async simulateExternalServiceError() {
    // Simular error de servicio externo
    const latency = Math.random() * 1500 + 500; // 0.5-2 segundos
    
    await new Promise(resolve => setTimeout(resolve, latency));
    
    const externalErrors = [
      'Payment gateway unavailable',
      'Third-party API rate limit exceeded',
      'External service timeout',
      'Authentication service down',
      'Data provider service error'
    ];
    
    const randomError = externalErrors[Math.floor(Math.random() * externalErrors.length)];
    throw new Error(`External service error: ${randomError}`);
  }

  async simulateMemoryError() {
    // Simular error de memoria (consumo excesivo)
    
    // Simular procesamiento intensivo que consume memoria
    const startTime = Date.now();
    let memoryIntensive = [];
    
    try {
      // Simular operación que consume memoria gradualmente
      for (let i = 0; i < 1000000; i++) {
        memoryIntensive.push(new Array(1000).fill('memory_consumption'));
        
        // Si toma demasiado tiempo, simular error de memoria
        if (Date.now() - startTime > 3000) {
          throw new Error('Memory limit exceeded - insufficient resources');
        }
      }
    } catch (error) {
      throw new Error('Memory allocation failed - system overloaded');
    }
  }

  async simulateNetworkError() {
    // Simular error de red
    const latency = Math.random() * 1000 + 500; // 0.5-1.5 segundos
    
    await new Promise(resolve => setTimeout(resolve, latency));
    
    const networkErrors = [
      'Network connection lost',
      'DNS resolution failed',
      'Gateway timeout',
      'Connection refused',
      'Network congestion detected'
    ];
    
    const randomError = networkErrors[Math.floor(Math.random() * networkErrors.length)];
    throw new Error(`Network error: ${randomError}`);
  }

  async simulateRateLimitError() {
    // Simular error de rate limiting
    
    // Simular latencia por throttling
    const latency = Math.random() * 1000 + 2000; // 2-3 segundos
    await new Promise(resolve => setTimeout(resolve, latency));
    
    throw new Error('Rate limit exceeded - too many requests');
  }

  // Simular fallo basado en el campo error del payload
  async simulatePayloadFailure(errorValue) {
    if (errorValue === true) {
      // Generar fallo aleatorio
      return await this.simulateFailure();
    } else if (errorValue === 'timeout') {
      return await this.simulateTimeout();
    } else if (errorValue === 'database') {
      return await this.simulateDatabaseError();
    } else if (errorValue === 'external') {
      return await this.simulateExternalServiceError();
    } else if (errorValue === 'memory') {
      return await this.simulateMemoryError();
    } else if (errorValue === 'network') {
      return await this.simulateNetworkError();
    } else if (errorValue === 'rate_limit') {
      return await this.simulateRateLimitError();
    }
    
    // Sin fallo
    return null;
  }

  // Obtener estadísticas de fallos simulados
  getFailureStats() {
    return {
      totalFailureTypes: this.failureTypes.length,
      failureTypes: this.failureTypes,
      description: 'Simulador de fallos realistas para pruebas de resiliencia'
    };
  }
}

module.exports = FailureSimulator;


