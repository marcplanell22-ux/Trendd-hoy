#!/bin/bash
"""
Trend Platform Monitoring Setup Script
Configura el stack completo de observabilidad en Kubernetes
"""

set -euo pipefail

# Colores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
NC='\033[0m'

log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
log_warning() { echo -e "${YELLOW}[WARNING]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }
log_header() { echo -e "${PURPLE}[TREND]${NC} $1"; }

# Configuración
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
ENVIRONMENT=${1:-staging}

main() {
    log_header "🚀 Setting up Trend Platform Monitoring Stack"
    log_info "Environment: $ENVIRONMENT"
    
    # Verificar prerequisitos
    check_prerequisites
    
    # Setup namespace
    setup_monitoring_namespace
    
    # Deploy Prometheus Operator
    deploy_prometheus_operator
    
    # Deploy Prometheus
    deploy_prometheus
    
    # Deploy Grafana
    deploy_grafana
    
    # Deploy AlertManager
    deploy_alertmanager
    
    # Deploy EFK Stack
    deploy_efk_stack
    
    # Setup RBAC
    setup_rbac
    
    # Configure Service Monitors
    setup_service_monitors
    
    # Import Grafana Dashboards
    import_grafana_dashboards
    
    # Setup Alerts
    setup_alerts
    
    # Verify deployment
    verify_monitoring_stack
    
    log_success "🎉 Monitoring stack deployment completed!"
    show_access_info
}

check_prerequisites() {
    log_info "Checking prerequisites..."
    
    if ! command -v kubectl &> /dev/null; then
        log_error "kubectl is required but not installed"
        exit 1
    fi
    
    if ! command -v helm &> /dev/null; then
        log_error "Helm is required but not installed"
        exit 1
    fi
    
    # Verify cluster access
    if ! kubectl cluster-info &> /dev/null; then
        log_error "Cannot access Kubernetes cluster"
        exit 1
    fi
    
    log_success "Prerequisites verified"
}

setup_monitoring_namespace() {
    log_info "Setting up monitoring namespace..."
    
    kubectl create namespace trend-monitoring --dry-run=client -o yaml | kubectl apply -f -
    
    # Labels para network policies
    kubectl label namespace trend-monitoring monitoring=enabled --overwrite
    kubectl label namespace trend-monitoring environment=$ENVIRONMENT --overwrite
    
    log_success "Monitoring namespace configured"
}

deploy_prometheus_operator() {
    log_info "Deploying Prometheus Operator..."
    
    # Añadir repo de Prometheus Community
    helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
    helm repo update
    
    # Instalar Prometheus Operator
    helm upgrade --install prometheus-operator prometheus-community/kube-prometheus-stack \
        --namespace trend-monitoring \
        --set prometheus.prometheusSpec.serviceMonitorSelectorNilUsesHelmValues=false \
        --set prometheus.prometheusSpec.retention=30d \
        --set prometheus.prometheusSpec.storageSpec.volumeClaimTemplate.spec.resources.requests.storage=100Gi \
        --set grafana.enabled=false \
        --set alertmanager.enabled=false \
        --wait
    
    log_success "Prometheus Operator deployed"
}

deploy_prometheus() {
    log_info "Configuring Prometheus for Trend Platform..."
    
    # Aplicar configuración custom de Prometheus
    kubectl apply -f "$PROJECT_ROOT/k8s/monitoring/prometheus-config.yaml"
    
    log_success "Prometheus configured"
}

deploy_grafana() {
    log_info "Deploying Grafana..."
    
    # Añadir repo de Grafana
    helm repo add grafana https://grafana.github.io/helm-charts
    helm repo update
    
    # Crear secret para admin password
    kubectl create secret generic grafana-admin-secret \
        --from-literal=admin-user=admin \
        --from-literal=admin-password=trend2024 \
        --namespace trend-monitoring \
        --dry-run=client -o yaml | kubectl apply -f -
    
    # Instalar Grafana
    helm upgrade --install grafana grafana/grafana \
        --namespace trend-monitoring \
        --set admin.existingSecret=grafana-admin-secret \
        --set persistence.enabled=true \
        --set persistence.size=50Gi \
        --set service.type=LoadBalancer \
        --set plugins="grafana-clock-panel,grafana-simple-json-datasource,grafana-piechart-panel" \
        --wait
    
    log_success "Grafana deployed"
}

deploy_alertmanager() {
    log_info "Deploying AlertManager..."
    
    # Crear ConfigMap con configuración de AlertManager
    kubectl create configmap alertmanager-config \
        --from-file="$PROJECT_ROOT/monitoring/alertmanager-production.yml" \
        --namespace trend-monitoring \
        --dry-run=client -o yaml | kubectl apply -f -
    
    # Desplegar AlertManager
    kubectl apply -f - <<EOF
apiVersion: apps/v1
kind: Deployment
metadata:
  name: alertmanager
  namespace: trend-monitoring
spec:
  replicas: 2
  selector:
    matchLabels:
      app: alertmanager
  template:
    metadata:
      labels:
        app: alertmanager
    spec:
      containers:
      - name: alertmanager
        image: prom/alertmanager:latest
        ports:
        - containerPort: 9093
        args:
          - --config.file=/etc/alertmanager/alertmanager.yml
          - --storage.path=/alertmanager
          - --web.external-url=http://alertmanager.trend.app
        volumeMounts:
        - name: config
          mountPath: /etc/alertmanager
        - name: storage
          mountPath: /alertmanager
        resources:
          requests:
            memory: "256Mi"
            cpu: "100m"
          limits:
            memory: "512Mi"
            cpu: "500m"
      volumes:
      - name: config
        configMap:
          name: alertmanager-config
      - name: storage
        emptyDir: {}
---
apiVersion: v1
kind: Service
metadata:
  name: alertmanager
  namespace: trend-monitoring
spec:
  selector:
    app: alertmanager
  ports:
  - port: 9093
    targetPort: 9093
  type: LoadBalancer
EOF
    
    log_success "AlertManager deployed"
}

deploy_efk_stack() {
    log_info "Deploying EFK logging stack..."
    
    # Aplicar EFK stack
    kubectl apply -f "$PROJECT_ROOT/k8s/monitoring/efk-stack.yaml"
    
    # Esperar a que Elasticsearch esté listo
    log_info "Waiting for Elasticsearch cluster..."
    kubectl wait --for=condition=ready pod -l app=elasticsearch -n trend-monitoring --timeout=600s
    
    # Esperar a que Kibana esté listo
    log_info "Waiting for Kibana..."
    kubectl rollout status deployment/kibana -n trend-monitoring --timeout=300s
    
    log_success "EFK stack deployed"
}

setup_rbac() {
    log_info "Setting up RBAC for monitoring..."
    
    # ServiceAccount para Prometheus
    kubectl apply -f - <<EOF
apiVersion: v1
kind: ServiceAccount
metadata:
  name: prometheus
  namespace: trend-monitoring
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: prometheus
rules:
- apiGroups: [""]
  resources: ["nodes", "nodes/proxy", "services", "endpoints", "pods"]
  verbs: ["get", "list", "watch"]
- apiGroups: ["extensions"]
  resources: ["ingresses"]
  verbs: ["get", "list", "watch"]
- nonResourceURLs: ["/metrics"]
  verbs: ["get"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: prometheus
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: prometheus
subjects:
- kind: ServiceAccount
  name: prometheus
  namespace: trend-monitoring
EOF
    
    log_success "RBAC configured"
}

setup_service_monitors() {
    log_info "Setting up ServiceMonitors for automatic discovery..."
    
    # ServiceMonitor para todos los microservicios de Trend
    kubectl apply -f - <<EOF
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: trend-microservices
  namespace: trend-monitoring
  labels:
    app: trend-platform
spec:
  selector:
    matchLabels:
      prometheus.io/scrape: "true"
  namespaceSelector:
    matchNames:
    - trend-production
    - trend-staging
    - trend-development
  endpoints:
  - port: metrics
    path: /metrics
    interval: 15s
    scrapeTimeout: 10s
---
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: trend-api-gateway
  namespace: trend-monitoring
spec:
  selector:
    matchLabels:
      app: api-gateway
  namespaceSelector:
    matchNames:
    - trend-production
    - trend-staging
  endpoints:
  - port: metrics
    path: /metrics
    interval: 15s
EOF
    
    log_success "ServiceMonitors configured"
}

import_grafana_dashboards() {
    log_info "Importing Grafana dashboards..."
    
    # Obtener Grafana admin password
    local grafana_password=$(kubectl get secret grafana-admin-secret -n trend-monitoring -o jsonpath="{.data.admin-password}" | base64 --decode)
    local grafana_url=$(kubectl get service grafana -n trend-monitoring -o jsonpath='{.status.loadBalancer.ingress[0].hostname}')
    
    # Esperar a que Grafana esté disponible
    log_info "Waiting for Grafana to be available..."
    timeout 300 bash -c "until curl -f http://$grafana_url:3000/api/health; do sleep 10; done"
    
    # Importar dashboards
    curl -X POST \
        -H "Content-Type: application/json" \
        -u "admin:$grafana_password" \
        -d @"$PROJECT_ROOT/grafana/dashboards/system_health.json" \
        "http://$grafana_url:3000/api/dashboards/db"
    
    curl -X POST \
        -H "Content-Type: application/json" \
        -u "admin:$grafana_password" \
        -d @"$PROJECT_ROOT/grafana/dashboards/business_kpis.json" \
        "http://$grafana_url:3000/api/dashboards/db"
    
    log_success "Grafana dashboards imported"
}

setup_alerts() {
    log_info "Setting up alerting rules..."
    
    # Aplicar reglas de alertas
    kubectl create configmap trend-alerts \
        --from-file="$PROJECT_ROOT/monitoring/trend-alerts-production.yml" \
        --namespace trend-monitoring \
        --dry-run=client -o yaml | kubectl apply -f -
    
    log_success "Alerting rules configured"
}

verify_monitoring_stack() {
    log_info "Verifying monitoring stack deployment..."
    
    # Verificar que todos los pods estén corriendo
    kubectl get pods -n trend-monitoring
    
    # Health checks
    local prometheus_url=$(kubectl get service prometheus-operated -n trend-monitoring -o jsonpath='{.spec.clusterIP}')
    local grafana_url=$(kubectl get service grafana -n trend-monitoring -o jsonpath='{.status.loadBalancer.ingress[0].hostname}')
    
    # Test Prometheus
    if kubectl exec -n trend-monitoring deployment/prometheus-operator-prometheus -- wget -qO- http://localhost:9090/-/healthy; then
        log_success "✅ Prometheus is healthy"
    else
        log_error "❌ Prometheus health check failed"
    fi
    
    # Test Grafana
    if curl -f "http://$grafana_url:3000/api/health" &> /dev/null; then
        log_success "✅ Grafana is healthy"
    else
        log_error "❌ Grafana health check failed"
    fi
    
    log_success "Monitoring stack verification completed"
}

show_access_info() {
    log_header "📊 Monitoring Access Information"
    
    local grafana_url=$(kubectl get service grafana -n trend-monitoring -o jsonpath='{.status.loadBalancer.ingress[0].hostname}')
    local kibana_url=$(kubectl get service kibana -n trend-monitoring -o jsonpath='{.status.loadBalancer.ingress[0].hostname}')
    
    echo
    echo "🎛️  GRAFANA DASHBOARD:"
    echo "   URL: http://$grafana_url:3000"
    echo "   Username: admin"
    echo "   Password: trend2024"
    echo
    echo "📈 PRE-CONFIGURED DASHBOARDS:"
    echo "   - System Health & RED Metrics"
    echo "   - Business KPIs & Growth"
    echo "   - ML Pipeline Performance"
    echo "   - Content Moderation Stats"
    echo
    echo "📋 KIBANA LOGS:"
    echo "   URL: http://$kibana_url:5601"
    echo "   Index Pattern: trend-logs-*"
    echo
    echo "🚨 ALERTING:"
    echo "   - Slack: #ops-alerts, #critical-alerts"
    echo "   - Email: ops-team@trend.app"
    echo "   - PagerDuty: Critical alerts only"
    echo
    echo "🔍 KEY METRICS TO MONITOR:"
    echo "   - Feed generation latency (target: <2s)"
    echo "   - Content moderation rate (target: >90% auto-approved)"
    echo "   - User registration rate (target: >100/hour)"
    echo "   - Ad revenue rate (target: >$1000/hour)"
    echo "   - Error rate (target: <1%)"
    echo
    log_success "🎯 Your platform is now fully observable!"
}

# Manejo de errores
trap 'log_error "Setup failed at line $LINENO"' ERR

# Ejecutar función principal
main "$@"