const HealthMonitor = require('../utils/health-monitor');

exports.handler = async (event) => {
  try {
    console.log('🔍 Ejecutando monitor de salud programado...');
    
    const healthMonitor = new HealthMonitor();
    
    // Obtener el estado actual del sistema
    const systemHealth = await healthMonitor.getSystemHealth();
    
    console.log(`📊 Estado actual del sistema: ${JSON.stringify(systemHealth)}`);
    
    // Verificar si es necesario realizar alguna acción de recuperación
    if (systemHealth.currentLevel !== 'FULL') {
      console.log(`⚠️ Sistema en nivel ${systemHealth.currentLevel}, verificando recuperación...`);
      
      // Si el sistema está en modo degradado o mantenimiento, verificar si puede recuperarse
      if (systemHealth.errorCount < 3 && systemHealth.successCount >= 5) {
        console.log('🔄 Condiciones de recuperación detectadas, iniciando transición...');
        
        // Forzar una verificación de recuperación
        await healthMonitor.recordRequest(true, false);
      }
    }
    
    // Publicar métricas de salud en CloudWatch
    await healthMonitor.publishCloudWatchMetrics();
    
    console.log('✅ Monitor de salud completado exitosamente');
    
    return {
      success: true,
      timestamp: new Date().toISOString(),
      systemHealth,
      action: 'health_check_completed'
    };
    
  } catch (error) {
    console.error('❌ Error en el monitor de salud:', error);
    
    return {
      success: false,
      error: error.message,
      timestamp: new Date().toISOString(),
      action: 'health_check_failed'
    };
  }
};


