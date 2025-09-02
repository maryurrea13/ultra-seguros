const axios = require('axios');

// Configuración para pruebas locales
const LOCAL_URL = 'http://localhost:3000';
const TEST_ENDPOINT = '/service-api';

// Simular diferentes escenarios de prueba
const testScenarios = [
  {
    name: 'Prueba Normal - Sin Errores',
    payload: { message: 'Test normal', timestamp: new Date().toISOString(), error: false },
    expectedLevel: 1
  },
  {
    name: 'Prueba con Error Intencional',
    payload: { message: 'Test con error', timestamp: new Date().toISOString(), error: true },
    expectedLevel: 1 // Inicialmente nivel 1
  },
  {
    name: 'Prueba de Recuperación',
    payload: { message: 'Test recuperación', timestamp: new Date().toISOString(), error: false },
    expectedLevel: 1
  }
];

async function runTest(scenario) {
  try {
    console.log(`\n🧪 Ejecutando: ${scenario.name}`);
    console.log(`📤 Payload: ${JSON.stringify(scenario.payload)}`);
    
    const startTime = Date.now();
    const response = await axios.post(`${LOCAL_URL}${TEST_ENDPOINT}`, scenario.payload, {
      headers: { 'Content-Type': 'application/json' }
    });
    const processingTime = Date.now() - startTime;
    
    console.log(`✅ Respuesta recibida en ${processingTime}ms`);
    console.log(`📊 Estado: ${response.data.currentLevel}`);
    console.log(`🔢 Nivel de Servicio: ${response.data.serviceLevel}`);
    console.log(`📈 Métricas: ${JSON.stringify(response.data.health)}`);
    
    // Validar que la respuesta sea exitosa
    if (response.status === 200 && response.data.success) {
      console.log(`✅ Prueba exitosa`);
      return true;
    } else {
      console.log(`❌ Prueba falló: ${response.data.error || 'Error desconocido'}`);
      return false;
    }
    
  } catch (error) {
    console.error(`❌ Error en la prueba: ${error.message}`);
    if (error.response) {
      console.error(`📊 Status: ${error.response.status}`);
      console.error(`📄 Respuesta: ${JSON.stringify(error.response.data)}`);
    }
    return false;
  }
}

async function runAllTests() {
  console.log('🚀 Iniciando pruebas locales del Sistema Resiliente UltraSeguros...');
  console.log(`🌐 URL local: ${LOCAL_URL}`);
  
  let passedTests = 0;
  let totalTests = testScenarios.length;
  
  for (const scenario of testScenarios) {
    const result = await runTest(scenario);
    if (result) passedTests++;
    
    // Pausa entre pruebas
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  console.log('\n📊 Resumen de Pruebas');
  console.log(`✅ Pruebas exitosas: ${passedTests}/${totalTests}`);
  console.log(`❌ Pruebas fallidas: ${totalTests - passedTests}/${totalTests}`);
  
  if (passedTests === totalTests) {
    console.log('🎉 ¡Todas las pruebas pasaron exitosamente!');
    console.log('🚀 El sistema está listo para despliegue en AWS.');
  } else {
    console.log('⚠️ Algunas pruebas fallaron. Revisar logs antes del despliegue.');
  }
}

// Función principal
async function main() {
  try {
    // Verificar que el servidor local esté ejecutándose
    try {
      await axios.get(LOCAL_URL);
      console.log('✅ Servidor local detectado');
    } catch (error) {
      console.log('❌ Servidor local no está ejecutándose');
      console.log('💡 Ejecuta: npm run start:local');
      process.exit(1);
    }
    
    await runAllTests();
    
  } catch (error) {
    console.error('💥 Error fatal en las pruebas:', error.message);
    process.exit(1);
  }
}

// Ejecutar si es llamado directamente
if (require.main === module) {
  main();
}

module.exports = { runTest, runAllTests };



