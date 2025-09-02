const ServiceLevelManager = require('../utils/service-level-manager');
const FailureSimulator = require('../utils/failure-simulator');

// IMPORTANTE: En AWS Lambda, cada invocación puede ser una nueva instancia
// Por eso el estado debe persistir durante toda la ejecución
let serviceLevelManager = null;
let failureSimulator = null;

// Función para inicializar o reutilizar el ServiceLevelManager
function getServiceLevelManager() {
  if (!serviceLevelManager) {
    serviceLevelManager = new ServiceLevelManager({
      failureThreshold: 15,
      recoveryTimeout: 30000,
      expectedResponseTime: 1000,
      maxResponseTime: 3000
    });
    console.log(`🔄 NUEVA INSTANCIA de ServiceLevelManager creada`);
  }
  return serviceLevelManager;
}

// Función para inicializar o reutilizar el FailureSimulator
function getFailureSimulator() {
  if (!failureSimulator) {
    failureSimulator = new FailureSimulator();
    console.log(`🔄 NUEVA INSTANCIA de FailureSimulator creada`);
  }
  return failureSimulator;
}

exports.handler = async (event) => {
  const startTime = Date.now();
  
  // Obtener instancias del ServiceLevelManager y FailureSimulator
  const serviceLevelManager = getServiceLevelManager();
  const failureSimulator = getFailureSimulator();
  
  try {
    // Parsear el cuerpo de la solicitud
    const body = JSON.parse(event.body || '{}');
    const { message, timestamp, error } = body;
    
    console.log(`📥 Solicitud recibida: ${JSON.stringify(body)}`);
    
    // Determinar si la solicitud debe fallar intencionalmente
    const shouldFail = error === true;
    
    // Definir la operación principal que se ejecutará a través del circuit breaker
    const mainOperation = async (payload) => {
      // Si debe fallar, simular un fallo real ANTES de procesar
      if (shouldFail) {
        console.log(`🔥 SIMULANDO FALLO INTENCIONAL - Error #${serviceLevelManager.errorCount + 1}`);
        await failureSimulator.simulatePayloadFailure(true);
        // El error se lanzará aquí y será capturado por executeOperation
      }
      
      // Solo procesar si no hay fallo intencional
      if (!shouldFail) {
        // Procesar la solicitud según el nivel actual
        const currentLevel = serviceLevelManager.currentLevel;
        let response;
        
        switch (currentLevel) {
          case 'FULL':
            response = await invokeServiceLevel1(payload);
            break;
            
          case 'DEGRADED':
            response = await invokeServiceLevel2(payload);
            break;
            
          case 'MAINTENANCE':
            response = await invokeServiceLevel3(payload, shouldFail);
            break;
            
          default:
            response = await invokeServiceLevel1(payload);
        }
        
        return response;
      }
    };
    
    // Ejecutar la operación a través del gestor de niveles de servicio
    console.log(`🔍 ANTES de executeOperation: Errores=${serviceLevelManager.errorCount}, Nivel=${serviceLevelManager.currentLevel}`);
    const result = await serviceLevelManager.executeOperation(mainOperation, body);
    console.log(`✅ DESPUÉS de executeOperation: Errores=${serviceLevelManager.errorCount}, Nivel=${serviceLevelManager.currentLevel}`);
    
    const processingTime = Date.now() - startTime;
    
    // Obtener información del nivel de servicio
    const serviceLevelInfo = serviceLevelManager.getServiceLevelInfo();
    
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
      },
      body: JSON.stringify({
        success: true,
        serviceLevel: result.serviceLevel,
        currentLevel: result.currentLevel,
        message: result.result.message,
        response: result.result,
        circuitBreakerState: result.circuitBreakerState,
        health: serviceLevelInfo.metrics,
        processingTime,
        timestamp: new Date().toISOString()
      })
    };
    
  } catch (error) {
    const processingTime = Date.now() - startTime;
    
    // IMPORTANTE: Todos los errores ya pasan por el ServiceLevelManager
    // No necesitamos contabilización manual adicional
    console.log(`🔥 Error procesado: ${error.message} - Nivel actual: ${serviceLevelManager.currentLevel}`);
    console.log(`🔥 CONTADOR DE ERRORES: ${serviceLevelManager.errorCount} errores totales`);
    
    // Obtener información del nivel de servicio
    const serviceLevelInfo = serviceLevelManager.getServiceLevelInfo();
    
    // Determinar el mensaje según el nivel actual
    let message;
    switch (serviceLevelInfo.currentLevel) {
      case 'FULL':
        message = 'Nivel 1: Operación Full con Error';
        break;
      case 'DEGRADED':
        message = 'Nivel 2: Operación Limitada';
        break;
      case 'MAINTENANCE':
        message = 'Nivel 3: Sistema bajo mantenimiento, intente más tarde';
        break;
      default:
        message = 'Nivel 1: Operación Full con Error';
    }
    
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
      },
      body: JSON.stringify({
        success: false,
        error: error.message,
        serviceLevel: serviceLevelInfo.serviceLevel,
        currentLevel: serviceLevelInfo.currentLevel,
        message: message,
        circuitBreakerState: serviceLevelInfo.circuitBreakerState,
        health: serviceLevelInfo.metrics,
        processingTime,
        timestamp: new Date().toISOString()
      })
    };
  }
};

async function invokeServiceLevel1(payload) {
  try {
    // Para simplificar, vamos a procesar directamente en lugar de invocar otra Lambda
    const level1Handler = require('../services/level-1');
    const result = await level1Handler.handler(payload);
    return result;
  } catch (error) {
    console.error('Error procesando nivel 1:', error);
    throw error;
  }
}

async function invokeServiceLevel2(payload) {
  try {
    // Para simplificar, vamos a procesar directamente en lugar de invocar otra Lambda
    const level2Handler = require('../services/level-2');
    const result = await level2Handler.handler(payload);
    return result;
  } catch (error) {
    console.error('Error procesando nivel 2:', error);
    throw error;
  }
}

async function invokeServiceLevel3(payload, shouldFail) {
  try {
    // Para simplificar, vamos a procesar directamente en lugar de invocar otra Lambda
    const level3Handler = require('../services/level-3');
    const result = await level3Handler.handler({ ...payload, shouldFail });
    return result;
  } catch (error) {
    console.error('Error procesando nivel 3:', error);
    throw error;
  }
}
