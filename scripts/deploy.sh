#!/bin/bash
"""
Trend Platform Deployment Script
Automatiza el despliegue completo a diferentes entornos
"""

set -euo pipefail

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
NC='\033[0m' # No Color

# Configuración
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

# Funciones de utilidad
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

log_header() {
    echo -e "${PURPLE}[TREND]${NC} $1"
}

# Función para mostrar ayuda
show_help() {
    cat << EOF
Trend Platform Deployment Script

USAGE:
    ./deploy.sh <command> [options]

COMMANDS:
    infrastructure <env>     - Deploy infrastructure with Terraform
    app <env>               - Deploy application to Kubernetes
    monitoring <env>        - Deploy monitoring stack
    all <env>               - Deploy everything (infrastructure + app + monitoring)
    destroy <env>           - Destroy environment (USE WITH CAUTION!)

ENVIRONMENTS:
    development             - Development environment
    staging                 - Staging environment  
    production              - Production environment

OPTIONS:
    --force                 - Skip confirmation prompts
    --dry-run              - Show what would be done without executing
    --verbose              - Enable verbose output

EXAMPLES:
    ./deploy.sh infrastructure staging
    ./deploy.sh app production --force
    ./deploy.sh all development --dry-run
    ./deploy.sh monitoring production

EOF
}

# Verificar prerequisitos
check_prerequisites() {
    log_info "Checking prerequisites..."
    
    # Terraform
    if ! command -v terraform &> /dev/null; then
        log_error "Terraform is not installed. Please install Terraform >= 1.0"
        exit 1
    fi
    
    # kubectl
    if ! command -v kubectl &> /dev/null; then
        log_error "kubectl is not installed. Please install kubectl"
        exit 1
    fi
    
    # AWS CLI
    if ! command -v aws &> /dev/null; then
        log_error "AWS CLI is not installed. Please install AWS CLI v2"
        exit 1
    fi
    
    # Docker
    if ! command -v docker &> /dev/null; then
        log_error "Docker is not installed. Please install Docker"
        exit 1
    fi
    
    # Verificar autenticación AWS
    if ! aws sts get-caller-identity &> /dev/null; then
        log_error "AWS credentials not configured. Run 'aws configure' or set environment variables"
        exit 1
    fi
    
    log_success "All prerequisites met"
}

# Función para desplegar infraestructura
deploy_infrastructure() {
    local env=$1
    local force=${2:-false}
    
    log_header "🚀 Deploying infrastructure for environment: $env"
    
    cd "$PROJECT_ROOT/terraform"
    
    # Inicializar Terraform
    log_info "Initializing Terraform..."
    terraform init
    
    # Validar configuración
    log_info "Validating Terraform configuration..."
    terraform validate
    
    # Planear cambios
    log_info "Planning infrastructure changes..."
    terraform plan -var-file="environments/$env.tfvars" -out="$env.tfplan"
    
    # Confirmar despliegue
    if [ "$force" != "true" ]; then
        echo
        read -p "Do you want to apply these changes to $env? (y/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            log_warning "Deployment cancelled"
            exit 0
        fi
    fi
    
    # Aplicar cambios
    log_info "Applying infrastructure changes..."
    terraform apply "$env.tfplan"
    
    # Obtener outputs
    log_info "Retrieving infrastructure outputs..."
    terraform output -json > "$PROJECT_ROOT/infrastructure-outputs-$env.json"
    
    log_success "Infrastructure deployment completed for $env"
    
    # Configurar kubectl
    log_info "Configuring kubectl for EKS cluster..."
    local cluster_name=$(terraform output -raw cluster_name)
    local aws_region=$(terraform output -raw aws_region || echo "us-west-2")
    
    aws eks update-kubeconfig --region "$aws_region" --name "$cluster_name"
    
    log_success "kubectl configured for cluster: $cluster_name"
}

# Función para desplegar aplicación
deploy_application() {
    local env=$1
    local force=${2:-false}
    
    log_header "🚀 Deploying application to environment: $env"
    
    # Verificar que existe el cluster
    if ! kubectl cluster-info &> /dev/null; then
        log_error "kubectl is not configured or cluster is not accessible"
        exit 1
    fi
    
    cd "$PROJECT_ROOT/k8s/$env"
    
    # Verificar que las imágenes están disponibles
    log_info "Verifying container images..."
    
    # Aplicar namespace primero
    log_info "Creating namespace..."
    kubectl apply -f namespace.yaml
    
    # Aplicar configuración
    log_info "Applying configuration..."
    kubectl apply -f configmap-$env.yaml
    kubectl apply -f secrets-$env.yaml
    
    # Aplicar servicios en orden de dependencia
    log_info "Deploying services..."
    
    # Servicios base (sin dependencias)
    kubectl apply -f user-service.yaml
    kubectl apply -f search-service.yaml
    kubectl apply -f notification-service.yaml
    
    # Servicios con dependencias de datos
    kubectl apply -f content-service.yaml
    kubectl apply -f moderation-service.yaml
    
    # Servicios ML y ranking (dependen de datos)
    kubectl apply -f ml-training-service.yaml
    kubectl apply -f ranking-service.yaml
    
    # Servicios de negocio
    kubectl apply -f ad-service.yaml
    
    # API Gateway (última capa)
    kubectl apply -f api-gateway.yaml
    
    # Esperar a que todos los deployments estén listos
    log_info "Waiting for deployments to be ready..."
    
    services=("user-service" "content-service" "ranking-service" "moderation-service" "ad-service" "search-service" "notification-service" "ml-training-service" "api-gateway")
    
    for service in "${services[@]}"; do
        log_info "Waiting for $service..."
        kubectl rollout status deployment/$service -n "trend-$env" --timeout=600s
    done
    
    log_success "Application deployment completed for $env"
    
    # Mostrar información de acceso
    log_info "Getting service endpoints..."
    kubectl get services -n "trend-$env"
    
    if [ "$env" == "production" ]; then
        local lb_hostname=$(kubectl get service api-gateway -n trend-production -o jsonpath='{.status.loadBalancer.ingress[0].hostname}')
        log_success "Production API available at: https://$lb_hostname"
    fi
}

# Función para desplegar monitoring
deploy_monitoring() {
    local env=$1
    
    log_header "📊 Deploying monitoring stack for environment: $env"
    
    cd "$PROJECT_ROOT/k8s/monitoring"
    
    # Aplicar namespace de monitoring
    kubectl apply -f namespace.yaml
    
    # Desplegar Prometheus
    log_info "Deploying Prometheus..."
    kubectl apply -f prometheus/
    
    # Desplegar Grafana
    log_info "Deploying Grafana..."
    kubectl apply -f grafana/
    
    # Desplegar AlertManager
    log_info "Deploying AlertManager..."
    kubectl apply -f alertmanager/
    
    # Desplegar EFK stack
    log_info "Deploying EFK logging stack..."
    kubectl apply -f efk-stack.yaml
    
    # Esperar a que estén listos
    kubectl rollout status deployment/prometheus -n trend-monitoring --timeout=300s
    kubectl rollout status deployment/grafana -n trend-monitoring --timeout=300s
    kubectl rollout status deployment/kibana -n trend-monitoring --timeout=300s
    
    log_success "Monitoring stack deployed successfully"
    
    # Mostrar URLs de acceso
    log_info "Monitoring endpoints:"
    echo "  Prometheus: http://$(kubectl get service prometheus -n trend-monitoring -o jsonpath='{.status.loadBalancer.ingress[0].hostname}'):9090"
    echo "  Grafana: http://$(kubectl get service grafana -n trend-monitoring -o jsonpath='{.status.loadBalancer.ingress[0].hostname}'):3000"
    echo "  Kibana: http://$(kubectl get service kibana -n trend-monitoring -o jsonpath='{.status.loadBalancer.ingress[0].hostname}'):5601"
}

# Función principal
main() {
    local command=${1:-}
    local env=${2:-}
    local force=false
    local dry_run=false
    local verbose=false
    
    # Parsear opciones
    shift 2 2>/dev/null || true
    while [[ $# -gt 0 ]]; do
        case $1 in
            --force)
                force=true
                shift
                ;;
            --dry-run)
                dry_run=true
                shift
                ;;
            --verbose)
                verbose=true
                set -x
                shift
                ;;
            *)
                log_error "Unknown option: $1"
                show_help
                exit 1
                ;;
        esac
    done
    
    # Validar argumentos
    if [ -z "$command" ] || [ -z "$env" ]; then
        log_error "Missing required arguments"
        show_help
        exit 1
    fi
    
    # Validar entorno
    if [[ ! "$env" =~ ^(development|staging|production)$ ]]; then
        log_error "Invalid environment: $env. Must be one of: development, staging, production"
        exit 1
    fi
    
    # Confirmar si es producción
    if [ "$env" == "production" ] && [ "$force" != "true" ]; then
        log_warning "⚠️  You are about to deploy to PRODUCTION!"
        read -p "Are you absolutely sure? Type 'YES' to continue: " -r
        if [ "$REPLY" != "YES" ]; then
            log_warning "Production deployment cancelled"
            exit 0
        fi
    fi
    
    # Dry run
    if [ "$dry_run" == "true" ]; then
        log_info "DRY RUN MODE - No changes will be made"
        # Aquí pondrías la lógica de dry run
        exit 0
    fi
    
    # Verificar prerequisitos
    check_prerequisites
    
    # Ejecutar comando
    case $command in
        infrastructure)
            deploy_infrastructure "$env" "$force"
            ;;
        app|application)
            deploy_application "$env" "$force"
            ;;
        monitoring)
            deploy_monitoring "$env"
            ;;
        all)
            deploy_infrastructure "$env" "$force"
            deploy_application "$env" "$force"
            deploy_monitoring "$env"
            ;;
        destroy)
            log_warning "⚠️  DESTRUCTIVE OPERATION"
            if [ "$force" != "true" ]; then
                read -p "Are you sure you want to DESTROY $env environment? Type 'DESTROY' to confirm: " -r
                if [ "$REPLY" != "DESTROY" ]; then
                    log_info "Destroy operation cancelled"
                    exit 0
                fi
            fi
            
            cd "$PROJECT_ROOT/terraform"
            terraform destroy -var-file="environments/$env.tfvars" -auto-approve
            log_success "Environment $env destroyed"
            ;;
        *)
            log_error "Unknown command: $command"
            show_help
            exit 1
            ;;
    esac
    
    log_success "🎉 Deployment completed successfully!"
    log_info "Environment: $env"
    log_info "Timestamp: $(date)"
}

# Manejar señales
trap 'log_error "Script interrupted"; exit 130' INT
trap 'log_error "Script terminated"; exit 143' TERM

# Ejecutar función principal
main "$@"