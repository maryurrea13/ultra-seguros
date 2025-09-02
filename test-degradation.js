const axios = require('axios');

const API_URL = 'https://g9x85oo6i6.execute-api.us-east-1.amazonaws.com/prod/service-api';

async function testDegradation() {
  try {
    console.log('🧪 Probando degradación del sistema...');
    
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
    
    // Prueba 2: Enviar 5 errores consecutivos para degradar a nivel 2
    console.log('\n🔥 Enviando 5 errores consecutivos para degradar a nivel 2...');
    
    for (let i = 1; i <= 5; i++) {
      try {
        console.log(`   Enviando error ${i}/5...`);
        const errorResponse = await axios.post(API_URL, {
          message: `Error test ${i}`,
          timestamp: new Date().toISOString(),
          error: true
        });
        
        console.log(`   ❌ Error ${i}: Status ${errorResponse.status}, Level ${errorResponse.data.serviceLevel}`);
        
      } catch (error) {
        console.log(`   ❌ Error ${i}: ${error.response?.data?.error || error.message}`);
        console.log(`   Service Level: ${error.response?.data?.serviceLevel}`);
        console.log(`   Current Level: ${error.response?.data?.currentLevel}`);
      }
      
      // Pequeña pausa entre errores
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    // Prueba 3: Verificar que ahora esté en nivel 2
    console.log('\n📤 Verificando nivel después de 5 errores...');
    const finalResponse = await axios.post(API_URL, {
      message: 'Final test',
      timestamp: new Date().toISOString(),
      error: false
    });
    
    console.log('📊 Estado final del sistema:');
    console.log(`   Status: ${finalResponse.status}`);
    console.log(`   Service Level: ${finalResponse.data.serviceLevel}`);
    console.log(`   Current Level: ${finalResponse.data.currentLevel}`);
    console.log(`   Circuit Breaker: ${finalResponse.data.circuitBreakerState}`);
    
  } catch (error) {
    console.error('❌ Error en la prueba:', error.response?.data || error.message);
  }
}

testDegradation();


