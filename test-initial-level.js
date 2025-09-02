const axios = require('axios');

const API_URL = 'https://g9x85oo6i6.execute-api.us-east-1.amazonaws.com/prod/service-api';

async function testInitialLevel() {
  try {
    console.log('🧪 Probando nivel inicial del sistema...');
    
    // Prueba 1: Solicitud sin error (debe ser nivel 1)
    console.log('\n📤 Enviando solicitud sin error...');
    const response1 = await axios.post(API_URL, {
      message: 'Test message',
      timestamp: new Date().toISOString(),
      error: false
    });
    
    console.log('✅ Respuesta exitosa:');
    console.log(`   Status: ${response1.status}`);
    console.log(`   Service Level: ${response1.data.serviceLevel}`);
    console.log(`   Current Level: ${response1.data.currentLevel}`);
    console.log(`   Circuit Breaker: ${response1.data.circuitBreakerState}`);
    
    // Prueba 2: Solicitud con error (debe seguir siendo nivel 1 inicialmente)
    console.log('\n📤 Enviando solicitud con error...');
    const response2 = await axios.post(API_URL, {
      message: 'Test error message',
      timestamp: new Date().toISOString(),
      error: true
    });
    
    console.log('❌ Respuesta con error:');
    console.log(`   Status: ${response2.status}`);
    console.log(`   Service Level: ${response2.data.serviceLevel}`);
    console.log(`   Current Level: ${response2.data.currentLevel}`);
    console.log(`   Circuit Breaker: ${response2.data.circuitBreakerState}`);
    console.log(`   Error: ${response2.data.error}`);
    
  } catch (error) {
    console.error('❌ Error en la prueba:', error.response?.data || error.message);
  }
}

testInitialLevel();


