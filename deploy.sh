#!/bin/bash

echo "🚀 Desplegando Sistema Resiliente UltraSeguros..."

# Verificar que AWS CLI esté configurado
if ! command -v aws &> /dev/null; then
    echo "❌ AWS CLI no está instalado. Por favor instálalo primero."
    exit 1
fi

# Verificar que las credenciales estén configuradas
if ! aws sts get-caller-identity &> /dev/null; then
    echo "❌ AWS CLI no está configurado. Por favor ejecuta 'aws configure' primero."
    exit 1
fi

echo "✅ AWS CLI configurado correctamente"

# Verificar que Node.js esté instalado
if ! command -v node &> /dev/null; then
    echo "❌ Node.js no está instalado. Por favor instálalo primero."
    exit 1
fi

echo "✅ Node.js instalado: $(node --version)"

# Verificar que npm esté instalado
if ! command -v npm &> /dev/null; then
    echo "❌ npm no está instalado. Por favor instálalo primero."
    exit 1
fi

echo "✅ npm instalado: $(npm --version)"

# Instalar dependencias
echo "📦 Instalando dependencias..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Error instalando dependencias"
    exit 1
fi

echo "✅ Dependencias instaladas correctamente"

# Verificar que Serverless Framework esté instalado
if ! command -v serverless &> /dev/null; then
    echo "📦 Instalando Serverless Framework globalmente..."
    npm install -g serverless
    
    if [ $? -ne 0 ]; then
        echo "❌ Error instalando Serverless Framework"
        exit 1
    fi
fi

echo "✅ Serverless Framework instalado: $(serverless --version)"

# Desplegar en AWS
echo "☁️ Desplegando en AWS..."
serverless deploy --verbose

if [ $? -ne 0 ]; then
    echo "❌ Error en el despliegue"
    exit 1
fi

echo "✅ Despliegue completado exitosamente!"

# Obtener la URL del API Gateway
echo "🔗 Obteniendo URL del API Gateway..."
API_URL=$(serverless info --verbose | grep "ServiceApiUrl" | awk '{print $3}')

if [ -n "$API_URL" ]; then
    echo "✅ API Gateway URL: $API_URL"
    
    # Actualizar el archivo de pruebas con la nueva URL
    if [ -f "reto3.js" ]; then
        echo "📝 Actualizando URL en reto3.js..."
        sed -i "s|https://.*\.execute-api\.us-east-1\.amazonaws\.com/prod/service-api|$API_URL|g" reto3.js
        echo "✅ URL actualizada en reto3.js"
    fi
else
    echo "⚠️ No se pudo obtener la URL del API Gateway"
fi

echo ""
echo "🎉 ¡Sistema desplegado exitosamente!"
echo ""
echo "📋 Próximos pasos:"
echo "1. Ejecutar pruebas: npm run test"
echo "2. Ver logs: npm run logs"
echo "3. Monitorear en AWS Console"
echo "4. Ver métricas en CloudWatch"
echo ""
echo "🔍 Para ver información del despliegue: serverless info"
echo "🗑️ Para eliminar el despliegue: serverless remove"


