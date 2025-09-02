# Sistema Resiliente UltraSeguros

## Descripción

Sistema de arquitectura resiliente que implementa degradación progresiva y recuperación automática para mantener servicios críticos operativos incluso en condiciones adversas.

## Características Principales

- **Degradación Progresiva**: El sistema transiciona automáticamente entre 3 niveles de servicio
- **Recuperación Automática**: Recuperación inteligente cuando las condiciones mejoran
- **Monitoreo en Tiempo Real**: Métricas y logs detallados del estado del sistema
- **Tolerancia a Fallos**: Respuesta apropiada durante picos de carga y errores

## Niveles de Servicio

### Nivel 1: Full Service 🚀
- Todas las capacidades activas
- Procesamiento completo de transacciones
- Análisis de datos en tiempo real
- Monitoreo completo de infraestructura

### Nivel 2: Degraded Service ⚠️
- Capacidades esenciales únicamente
- Procesamiento básico de transacciones
- Monitoreo crítico
- Funcionalidades avanzadas deshabilitadas

### Nivel 3: Maintenance Mode 🚧
- Operación mínima
- Respuesta con mensajes de mantenimiento
- Solo servicios críticos del sistema
- Mensajes específicos según el estado

## Arquitectura

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   API Gateway   │───▶│  Health Monitor  │───▶│  DynamoDB      │
│   (Entry Point) │    │  (State Machine) │    │  (Metrics)      │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│  Service Level  │    │  CloudWatch      │    │  Lambda         │
│  Router         │    │  (Metrics)       │    │  Functions      │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │
         ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│  Level 1        │    │  Level 2        │    │  Level 3        │
│  (Full)         │    │  (Degraded)     │    │  (Maintenance)  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## Transiciones de Estado

### Degradación
- **5+ errores** → Nivel 2 (Degraded)
- **10+ errores** → Nivel 3 (Maintenance)

### Recuperación
- **3+ éxitos consecutivos** → Nivel 2 (Degraded)
- **5+ éxitos consecutivos** → Nivel 1 (Full)

## Instalación y Despliegue

### Prerrequisitos
- Node.js 18.x o superior
- AWS CLI configurado
- Permisos de AWS para Lambda, API Gateway, DynamoDB y CloudWatch

### Instalación Local
```bash
npm install
```

### Configuración
1. Copiar `env.example` a `.env`
2. Configurar variables de entorno
3. Configurar credenciales de AWS

### Despliegue
```bash
# Desplegar en AWS
npm run deploy

# Ver logs
npm run logs

# Eliminar despliegue
npm run remove
```

## Pruebas

### Ejecutar Pruebas K6
```bash
npm run test
```

### Escenario de Pruebas
- **Minuto 1**: 5 de 20 peticiones con error (degradación a Nivel 2)
- **Minuto 2**: Todas las peticiones exitosas (recuperación)
- **Minuto 3**: 15 de 20 peticiones con error (degradación a Nivel 3)
- **Minuto 4**: Todas las peticiones exitosas (recuperación gradual)
- **Minuto 5**: 15 de 20 peticiones con error (mantenimiento)
- **Minuto 6**: Todas las peticiones exitosas (recuperación completa)

## Monitoreo y Métricas

### CloudWatch Metrics
- `ServiceLevel`: Nivel actual del servicio (1-3)
- `ErrorCount`: Conteo de errores
- `SuccessCount`: Conteo de éxitos

### Logs
- Transiciones de estado
- Métricas de rendimiento
- Errores y recuperaciones

### DynamoDB
- Estado del sistema
- Historial de transiciones
- Métricas detalladas

## Estructura del Proyecto

```
├── src/
│   ├── handlers/           # Manejadores Lambda
│   │   ├── service-api.js  # API Gateway principal
│   │   └── health-monitor.js # Monitor programado
│   ├── services/           # Servicios por nivel
│   │   ├── level-1.js      # Servicio completo
│   │   ├── level-2.js      # Servicio degradado
│   │   └── level-3.js      # Servicio de mantenimiento
│   └── utils/              # Utilidades
│       └── health-monitor.js # Lógica de monitoreo
├── serverless.yml          # Configuración Serverless
├── package.json            # Dependencias
├── reto3.js               # Script de pruebas K6
└── README.md              # Documentación
```

## Decisiones de Arquitectura

### Componentes Seleccionados
- **AWS Lambda**: Computación serverless escalable
- **API Gateway**: Enrutamiento y gestión de API
- **DynamoDB**: Base de datos NoSQL para métricas
- **CloudWatch**: Monitoreo y alertas
- **Serverless Framework**: Despliegue y gestión

### Atributo de Calidad Priorizado
**Disponibilidad**: El sistema debe mantenerse operativo incluso durante fallos, implementando degradación progresiva y recuperación automática.

### Tácticas Implementadas
1. **Redundancia**: Múltiples niveles de servicio
2. **Circuit Breaker**: Detección automática de fallos
3. **Degradación**: Reducción progresiva de funcionalidades
4. **Recuperación**: Restauración automática de servicios
5. **Monitoreo**: Observabilidad completa del sistema

## Contribución

1. Fork del repositorio
2. Crear rama para feature (`git checkout -b feature/nueva-funcionalidad`)
3. Commit de cambios (`git commit -am 'Agregar nueva funcionalidad'`)
4. Push a la rama (`git push origin feature/nueva-funcionalidad`)
5. Crear Pull Request

## Licencia

MIT License - ver archivo LICENSE para detalles.

## Soporte

Para soporte técnico, contactar al equipo de arquitectura de UltraSeguros S.A.


