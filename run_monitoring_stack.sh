#!/bin/bash
"""
Script para iniciar el stack completo de monitoreo de Trend
Incluye Prometheus, Grafana, AlertManager y todos los exporters
"""

echo "🚀 Starting Trend Platform Monitoring Stack..."

# Verificar que Docker esté corriendo
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker first."
    exit 1
fi

# Crear red de monitoreo si no existe
docker network create trend-monitoring 2>/dev/null || true

echo "📊 Starting Prometheus..."
docker-compose -f docker-compose.monitoring.yml up -d prometheus

echo "📈 Starting Grafana..."
docker-compose -f docker-compose.monitoring.yml up -d grafana

echo "🚨 Starting AlertManager..."
docker-compose -f docker-compose.monitoring.yml up -d alertmanager

echo "💾 Starting Node Exporter..."
docker-compose -f docker-compose.monitoring.yml up -d node-exporter

echo "🔴 Starting Redis Exporter..."
docker-compose -f docker-compose.monitoring.yml up -d redis-exporter

# Esperar a que los servicios estén listos
echo "⏳ Waiting for services to start..."
sleep 10

# Verificar estado de los servicios
echo "🔍 Checking service status..."

echo "Prometheus: http://localhost:9090"
curl -f http://localhost:9090/-/healthy > /dev/null 2>&1 && echo "✅ Prometheus is healthy" || echo "❌ Prometheus is not responding"

echo "Grafana: http://localhost:3001 (admin/trend2024)"
curl -f http://localhost:3001/api/health > /dev/null 2>&1 && echo "✅ Grafana is healthy" || echo "❌ Grafana is not responding"

echo "AlertManager: http://localhost:9093"
curl -f http://localhost:9093/-/healthy > /dev/null 2>&1 && echo "✅ AlertManager is healthy" || echo "❌ AlertManager is not responding"

echo ""
echo "🎉 Monitoring stack is running!"
echo ""
echo "📊 Access Points:"
echo "  - Prometheus: http://localhost:9090"
echo "  - Grafana: http://localhost:3001 (admin/trend2024)"
echo "  - AlertManager: http://localhost:9093"
echo ""
echo "📈 Pre-configured Dashboards:"
echo "  - System Health: ID 1"
echo "  - Business KPIs: ID 2"
echo ""
echo "🚨 To stop the monitoring stack:"
echo "  docker-compose -f docker-compose.monitoring.yml down"
echo ""
echo "✅ Happy monitoring! 🔍"