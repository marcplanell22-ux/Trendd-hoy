import React, { useState, useEffect } from 'react';
import { BarChart3, Activity, AlertTriangle, CheckCircle, Clock, TrendingUp, Users, Eye, Target, Brain, Zap, RefreshCw, Server, Database, Cpu, HardDrive } from 'lucide-react';

// Interfaces para métricas
interface ServiceHealth {
  name: string;
  status: 'healthy' | 'degraded' | 'down';
  uptime: string;
  lastCheck: Date;
  responseTime: number;
  errorRate: number;
  requestRate: number;
}

interface BusinessMetric {
  name: string;
  value: number;
  change: number;
  icon: React.ComponentType<any>;
  color: string;
  suffix?: string;
}

interface SystemMetric {
  name: string;
  current: number;
  max: number;
  unit: string;
  status: 'normal' | 'warning' | 'critical';
}

const MonitoringDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'system' | 'business' | 'ml'>('system');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [refreshing, setRefreshing] = useState(false);

  // Estados de métricas
  const [serviceHealth, setServiceHealth] = useState<ServiceHealth[]>([]);
  const [businessMetrics, setBusinessMetrics] = useState<BusinessMetric[]>([]);
  const [systemMetrics, setSystemMetrics] = useState<SystemMetric[]>([]);
  const [mlMetrics, setMLMetrics] = useState<any>(null);

  // Simular datos de monitoreo
  useEffect(() => {
    loadMetrics();
    
    if (autoRefresh) {
      const interval = setInterval(loadMetrics, 30000); // Actualizar cada 30 segundos
      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  const loadMetrics = async () => {
    setRefreshing(true);
    
    // Simular delay de red
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Métricas de salud de servicios
    setServiceHealth([
      {
        name: 'user-service',
        status: 'healthy',
        uptime: '99.97%',
        lastCheck: new Date(),
        responseTime: 45,
        errorRate: 0.02,
        requestRate: 1250
      },
      {
        name: 'content-service',
        status: 'healthy',
        uptime: '99.94%',
        lastCheck: new Date(),
        responseTime: 78,
        errorRate: 0.08,
        requestRate: 890
      },
      {
        name: 'ranking-service',
        status: 'healthy',
        uptime: '99.99%',
        lastCheck: new Date(),
        responseTime: 120,
        errorRate: 0.01,
        requestRate: 2340
      },
      {
        name: 'moderation-service',
        status: 'healthy',
        uptime: '99.95%',
        lastCheck: new Date(),
        responseTime: 234,
        errorRate: 0.05,
        requestRate: 456
      },
      {
        name: 'ad-service',
        status: 'healthy',
        uptime: '99.92%',
        lastCheck: new Date(),
        responseTime: 67,
        errorRate: 0.03,
        requestRate: 178
      },
      {
        name: 'ml-training-service',
        status: 'degraded',
        uptime: '98.84%',
        lastCheck: new Date(),
        responseTime: 15000,
        errorRate: 0.12,
        requestRate: 2
      }
    ]);

    // Métricas de negocio
    setBusinessMetrics([
      {
        name: 'Usuarios Registrados/Hora',
        value: 127,
        change: 15.3,
        icon: Users,
        color: 'purple'
      },
      {
        name: 'Contenido Subido/Hora',
        value: 89,
        change: 8.7,
        icon: Eye,
        color: 'blue'
      },
      {
        name: 'Anuncios Servidos/Hora',
        value: 1247,
        change: 23.5,
        icon: Target,
        color: 'green'
      },
      {
        name: 'Feeds Generados/Hora',
        value: 8934,
        change: 12.1,
        icon: Brain,
        color: 'pink'
      },
      {
        name: 'Moderaciones IA/Hora',
        value: 234,
        change: -4.2,
        icon: CheckCircle,
        color: 'yellow'
      },
      {
        name: 'Revenue/Hora',
        value: 2456,
        change: 31.8,
        icon: TrendingUp,
        color: 'emerald',
        suffix: '$'
      }
    ]);

    // Métricas del sistema
    setSystemMetrics([
      {
        name: 'CPU Usage',
        current: 67,
        max: 100,
        unit: '%',
        status: 'normal'
      },
      {
        name: 'Memory Usage',
        current: 8.4,
        max: 16,
        unit: 'GB',
        status: 'normal'
      },
      {
        name: 'Disk Usage',
        current: 234,
        max: 500,
        unit: 'GB',
        status: 'normal'
      },
      {
        name: 'Redis Memory',
        current: 2.1,
        max: 8,
        unit: 'GB',
        status: 'normal'
      },
      {
        name: 'DB Connections',
        current: 45,
        max: 100,
        unit: 'conn',
        status: 'normal'
      },
      {
        name: 'Kafka Lag',
        current: 12,
        max: 1000,
        unit: 'msgs',
        status: 'normal'
      }
    ]);

    // Métricas de ML
    setMLMetrics({
      modelVersion: 'collaborative_filtering_v2_1735156234',
      lastTraining: new Date(Date.now() - 6 * 60 * 60 * 1000),
      trainingDuration: '8.7 min',
      modelAccuracy: 87.4,
      embeddingDimensions: 64,
      userEmbeddings: 145230,
      contentEmbeddings: 89450,
      recommendationLatency: 23,
      modelSize: '245 MB',
      nextTraining: new Date(Date.now() + 18 * 60 * 60 * 1000)
    });

    setLastUpdate(new Date());
    setRefreshing(false);
  };

  const handleRefresh = () => {
    loadMetrics();
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'text-green-400 bg-green-400/20';
      case 'degraded': return 'text-yellow-400 bg-yellow-400/20';
      case 'down': return 'text-red-400 bg-red-400/20';
      default: return 'text-gray-400 bg-gray-400/20';
    }
  };

  const getSystemStatusColor = (status: string) => {
    switch (status) {
      case 'normal': return 'bg-green-500';
      case 'warning': return 'bg-yellow-500';
      case 'critical': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <div className="sticky top-16 bg-black/90 backdrop-blur-lg border-b border-gray-800 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Activity className="text-green-400" size={32} />
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent">
                  System Observatory
                </h1>
                <p className="text-gray-400">Real-time platform monitoring & analytics</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="text-sm text-gray-400">
                Last updated: {lastUpdate.toLocaleTimeString()}
              </div>
              <button
                onClick={() => setAutoRefresh(!autoRefresh)}
                className={`px-3 py-1 rounded-full text-sm transition-colors ${
                  autoRefresh 
                    ? 'bg-green-600 text-white' 
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                Auto-refresh {autoRefresh ? 'ON' : 'OFF'}
              </button>
              <button 
                onClick={handleRefresh}
                disabled={refreshing}
                className="p-2 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-50"
              >
                <RefreshCw size={20} className={refreshing ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center space-x-1 mt-6">
            {[
              { id: 'system', label: 'System Health', icon: Activity, description: 'Infrastructure & services' },
              { id: 'business', label: 'Business KPIs', icon: TrendingUp, description: 'Growth & engagement' },
              { id: 'ml', label: 'ML Pipeline', icon: Brain, description: 'AI/ML performance' }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center space-x-2 px-6 py-3 rounded-xl transition-all ${
                    activeTab === tab.id
                      ? 'bg-gradient-to-r from-green-600 to-blue-600 text-white shadow-lg'
                      : 'text-gray-400 hover:text-white hover:bg-gray-800'
                  }`}
                >
                  <Icon size={20} />
                  <div className="text-left">
                    <div className="font-semibold">{tab.label}</div>
                    <div className="text-xs opacity-80">{tab.description}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* SYSTEM HEALTH TAB */}
        {activeTab === 'system' && (
          <div className="space-y-6">
            {/* Global Status Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                <div className="flex items-center space-x-3 mb-4">
                  <CheckCircle className="text-green-400" size={24} />
                  <h3 className="text-white font-semibold">System Status</h3>
                </div>
                <div className="text-3xl font-bold text-green-400 mb-1">
                  {serviceHealth.filter(s => s.status === 'healthy').length}/{serviceHealth.length}
                </div>
                <div className="text-gray-400 text-sm">Services Healthy</div>
              </div>

              <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                <div className="flex items-center space-x-3 mb-4">
                  <Clock className="text-blue-400" size={24} />
                  <h3 className="text-white font-semibold">Avg Response</h3>
                </div>
                <div className="text-3xl font-bold text-blue-400 mb-1">
                  {serviceHealth.length > 0 ? 
                    Math.round(serviceHealth.reduce((sum, s) => sum + s.responseTime, 0) / serviceHealth.length) 
                    : 0}ms
                </div>
                <div className="text-gray-400 text-sm">Latency P50</div>
              </div>

              <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                <div className="flex items-center space-x-3 mb-4">
                  <TrendingUp className="text-purple-400" size={24} />
                  <h3 className="text-white font-semibold">Request Rate</h3>
                </div>
                <div className="text-3xl font-bold text-purple-400 mb-1">
                  {formatNumber(serviceHealth.reduce((sum, s) => sum + s.requestRate, 0))}
                </div>
                <div className="text-gray-400 text-sm">Requests/min</div>
              </div>

              <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                <div className="flex items-center space-x-3 mb-4">
                  <AlertTriangle className="text-yellow-400" size={24} />
                  <h3 className="text-white font-semibold">Error Rate</h3>
                </div>
                <div className="text-3xl font-bold text-yellow-400 mb-1">
                  {serviceHealth.length > 0 ? 
                    (serviceHealth.reduce((sum, s) => sum + s.errorRate, 0) / serviceHealth.length * 100).toFixed(2)
                    : 0}%
                </div>
                <div className="text-gray-400 text-sm">Platform Wide</div>
              </div>
            </div>

            {/* Services Status Table */}
            <div className="bg-gray-900/50 rounded-xl border border-gray-700">
              <div className="p-6 border-b border-gray-700">
                <h2 className="text-xl font-bold text-white flex items-center space-x-2">
                  <Server className="text-blue-400" size={24} />
                  <span>Microservices Health</span>
                </h2>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-800/50">
                    <tr className="text-left">
                      <th className="p-4 text-gray-300 font-medium">Service</th>
                      <th className="p-4 text-gray-300 font-medium">Status</th>
                      <th className="p-4 text-gray-300 font-medium">Uptime</th>
                      <th className="p-4 text-gray-300 font-medium">Response Time</th>
                      <th className="p-4 text-gray-300 font-medium">Error Rate</th>
                      <th className="p-4 text-gray-300 font-medium">Request Rate</th>
                      <th className="p-4 text-gray-300 font-medium">Last Check</th>
                    </tr>
                  </thead>
                  <tbody>
                    {serviceHealth.map((service) => (
                      <tr key={service.name} className="border-t border-gray-700 hover:bg-gray-800/30">
                        <td className="p-4">
                          <div className="flex items-center space-x-2">
                            <div className={`w-3 h-3 rounded-full ${
                              service.status === 'healthy' ? 'bg-green-400' :
                              service.status === 'degraded' ? 'bg-yellow-400' : 'bg-red-400'
                            }`}></div>
                            <span className="text-white font-medium">{service.name}</span>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className={`px-3 py-1 rounded-full text-sm font-medium capitalize ${getStatusColor(service.status)}`}>
                            {service.status}
                          </span>
                        </td>
                        <td className="p-4 text-white">{service.uptime}</td>
                        <td className="p-4">
                          <span className={`font-medium ${
                            service.responseTime < 100 ? 'text-green-400' :
                            service.responseTime < 500 ? 'text-yellow-400' : 'text-red-400'
                          }`}>
                            {service.responseTime}ms
                          </span>
                        </td>
                        <td className="p-4">
                          <span className={`font-medium ${
                            service.errorRate < 0.05 ? 'text-green-400' :
                            service.errorRate < 0.1 ? 'text-yellow-400' : 'text-red-400'
                          }`}>
                            {(service.errorRate * 100).toFixed(2)}%
                          </span>
                        </td>
                        <td className="p-4 text-white">{formatNumber(service.requestRate)}/min</td>
                        <td className="p-4 text-gray-400 text-sm">
                          {service.lastCheck.toLocaleTimeString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* System Resources */}
            <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
              <div className="flex items-center space-x-2 mb-6">
                <HardDrive className="text-orange-400" size={24} />
                <h2 className="text-xl font-bold text-white">System Resources</h2>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {systemMetrics.map((metric) => (
                  <div key={metric.name} className="bg-gray-800/30 rounded-lg p-4 border border-gray-700/50">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-white font-medium">{metric.name}</h3>
                      <div className={`w-3 h-3 rounded-full ${getSystemStatusColor(metric.status)}`}></div>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-400">Current</span>
                        <span className="text-white font-bold">
                          {metric.current} {metric.unit}
                        </span>
                      </div>
                      
                      <div className="w-full bg-gray-700 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full transition-all duration-500 ${
                            metric.current / metric.max < 0.7 ? 'bg-green-500' :
                            metric.current / metric.max < 0.85 ? 'bg-yellow-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${(metric.current / metric.max) * 100}%` }}
                        ></div>
                      </div>
                      
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>0 {metric.unit}</span>
                        <span>{metric.max} {metric.unit}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* BUSINESS KPIS TAB */}
        {activeTab === 'business' && (
          <div className="space-y-6">
            {/* Key Business Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {businessMetrics.map((metric) => {
                const Icon = metric.icon;
                const isPositive = metric.change >= 0;
                
                return (
                  <div key={metric.name} className="bg-gray-900/50 rounded-xl p-6 border border-gray-700 hover:border-gray-600 transition-all">
                    <div className="flex items-center justify-between mb-4">
                      <Icon className={`text-${metric.color}-400`} size={24} />
                      <div className={`text-sm font-medium px-2 py-1 rounded-full ${
                        isPositive 
                          ? 'text-green-400 bg-green-400/20' 
                          : 'text-red-400 bg-red-400/20'
                      }`}>
                        {isPositive ? '+' : ''}{metric.change.toFixed(1)}%
                      </div>
                    </div>
                    <div className="text-3xl font-bold text-white mb-1">
                      {metric.suffix || ''}{formatNumber(metric.value)}
                    </div>
                    <div className="text-gray-400 text-sm">{metric.name}</div>
                  </div>
                );
              })}
            </div>

            {/* Growth Trends */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                <h3 className="text-lg font-bold text-white mb-4 flex items-center space-x-2">
                  <Users className="text-purple-400" size={24} />
                  <span>User Growth (Last 7 days)</span>
                </h3>
                
                <div className="space-y-4">
                  {Array.from({ length: 7 }, (_, i) => {
                    const day = new Date(Date.now() - (6 - i) * 24 * 60 * 60 * 1000);
                    const registrations = Math.floor(Math.random() * 200) + 100;
                    
                    return (
                      <div key={i} className="flex items-center space-x-4">
                        <div className="w-16 text-gray-400 text-sm">
                          {day.toLocaleDateString('en-US', { weekday: 'short' })}
                        </div>
                        <div className="flex-1 bg-gray-800 rounded-full h-6 relative overflow-hidden">
                          <div 
                            className="bg-gradient-to-r from-purple-500 to-pink-500 h-6 rounded-full transition-all duration-1000"
                            style={{ width: `${(registrations / 300) * 100}%` }}
                          ></div>
                          <div className="absolute right-3 top-0 h-6 flex items-center text-xs text-white font-medium">
                            {registrations} users
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                <h3 className="text-lg font-bold text-white mb-4 flex items-center space-x-2">
                  <Eye className="text-blue-400" size={24} />
                  <span>Content Upload Rate</span>
                </h3>
                
                <div className="space-y-4">
                  {Array.from({ length: 24 }, (_, i) => {
                    const hour = 23 - i;
                    const uploads = Math.floor(Math.random() * 150) + 50;
                    const maxUploads = 200;
                    
                    return (
                      <div key={i} className="flex items-center space-x-4">
                        <div className="w-12 text-gray-400 text-sm">
                          {hour}:00
                        </div>
                        <div className="flex-1 bg-gray-800 rounded-full h-4 relative overflow-hidden">
                          <div 
                            className="bg-gradient-to-r from-blue-500 to-cyan-500 h-4 rounded-full"
                            style={{ width: `${(uploads / maxUploads) * 100}%` }}
                          ></div>
                        </div>
                        <div className="w-16 text-white text-sm text-right">
                          {uploads}
                        </div>
                      </div>
                    );
                  }).slice(0, 12)}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* BUSINESS KPIS TAB */}
        {activeTab === 'business' && (
          <div className="space-y-6">
            {/* Revenue & Ad Performance */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                <h3 className="text-lg font-bold text-white mb-4 flex items-center space-x-2">
                  <TrendingUp className="text-green-400" size={24} />
                  <span>Revenue Stream (Last 24h)</span>
                </h3>
                
                <div className="space-y-4">
                  {[
                    { source: 'Trend Targeting Ads', amount: 12456, color: 'purple' },
                    { source: 'Premium Subscriptions', amount: 3429, color: 'blue' },
                    { source: 'Creator Fund', amount: 1876, color: 'green' },
                    { source: 'Brand Partnerships', amount: 8234, color: 'pink' }
                  ].map((revenue) => (
                    <div key={revenue.source} className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg">
                      <span className="text-gray-300">{revenue.source}</span>
                      <span className={`text-${revenue.color}-400 font-bold`}>
                        ${formatNumber(revenue.amount)}
                      </span>
                    </div>
                  ))}
                </div>
                
                <div className="mt-4 pt-4 border-t border-gray-700">
                  <div className="flex justify-between items-center">
                    <span className="text-white font-semibold">Total Revenue</span>
                    <span className="text-2xl font-bold text-green-400">
                      ${formatNumber(12456 + 3429 + 1876 + 8234)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                <h3 className="text-lg font-bold text-white mb-4 flex items-center space-x-2">
                  <Target className="text-orange-400" size={24} />
                  <span>Ad Performance Metrics</span>
                </h3>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center bg-gray-800/30 rounded-lg p-4">
                    <div className="text-2xl font-bold text-white mb-1">2.8%</div>
                    <div className="text-gray-400 text-sm">Platform CTR</div>
                    <div className="text-xs text-green-400 mt-1">+0.3% vs industry</div>
                  </div>
                  
                  <div className="text-center bg-gray-800/30 rounded-lg p-4">
                    <div className="text-2xl font-bold text-white mb-1">$1.24</div>
                    <div className="text-gray-400 text-sm">Avg CPC</div>
                    <div className="text-xs text-green-400 mt-1">-15% vs competitors</div>
                  </div>
                  
                  <div className="text-center bg-gray-800/30 rounded-lg p-4">
                    <div className="text-2xl font-bold text-white mb-1">1.2M</div>
                    <div className="text-gray-400 text-sm">Daily Impressions</div>
                    <div className="text-xs text-blue-400 mt-1">24h growth</div>
                  </div>
                  
                  <div className="text-center bg-gray-800/30 rounded-lg p-4">
                    <div className="text-2xl font-bold text-white mb-1">89.3%</div>
                    <div className="text-gray-400 text-sm">Content Approval</div>
                    <div className="text-xs text-green-400 mt-1">AI moderation</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Platform Engagement */}
            <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
              <h3 className="text-lg font-bold text-white mb-6 flex items-center space-x-2">
                <Zap className="text-yellow-400" size={24} />
                <span>Platform Engagement Metrics</span>
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-white mb-2">23.4M</div>
                  <div className="text-gray-400 text-sm mb-1">Video Views/Day</div>
                  <div className="text-green-400 text-xs">+18.5% vs yesterday</div>
                </div>
                
                <div className="text-center">
                  <div className="text-3xl font-bold text-white mb-2">2.1M</div>
                  <div className="text-gray-400 text-sm mb-1">Likes/Day</div>
                  <div className="text-green-400 text-xs">+12.3% vs yesterday</div>
                </div>
                
                <div className="text-center">
                  <div className="text-3xl font-bold text-white mb-2">456K</div>
                  <div className="text-gray-400 text-sm mb-1">Comments/Day</div>
                  <div className="text-blue-400 text-xs">+8.7% vs yesterday</div>
                </div>
                
                <div className="text-center">
                  <div className="text-3xl font-bold text-white mb-2">89K</div>
                  <div className="text-gray-400 text-sm mb-1">Shares/Day</div>
                  <div className="text-purple-400 text-xs">+25.1% vs yesterday</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ML PIPELINE TAB */}
        {activeTab === 'ml' && mlMetrics && (
          <div className="space-y-6">
            {/* ML Model Status */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                <div className="flex items-center space-x-3 mb-4">
                  <Brain className="text-purple-400" size={24} />
                  <h3 className="text-white font-semibold">Model Accuracy</h3>
                </div>
                <div className="text-3xl font-bold text-purple-400 mb-1">
                  {mlMetrics.modelAccuracy.toFixed(1)}%
                </div>
                <div className="text-gray-400 text-sm">F1 Score</div>
              </div>

              <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                <div className="flex items-center space-x-3 mb-4">
                  <Clock className="text-blue-400" size={24} />
                  <h3 className="text-white font-semibold">Inference Time</h3>
                </div>
                <div className="text-3xl font-bold text-blue-400 mb-1">
                  {mlMetrics.recommendationLatency}ms
                </div>
                <div className="text-gray-400 text-sm">P99 Latency</div>
              </div>

              <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                <div className="flex items-center space-x-3 mb-4">
                  <Database className="text-green-400" size={24} />
                  <h3 className="text-white font-semibold">Embeddings</h3>
                </div>
                <div className="text-3xl font-bold text-green-400 mb-1">
                  {formatNumber(mlMetrics.userEmbeddings + mlMetrics.contentEmbeddings)}
                </div>
                <div className="text-gray-400 text-sm">Total Vectors</div>
              </div>

              <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                <div className="flex items-center space-x-3 mb-4">
                  <Cpu className="text-orange-400" size={24} />
                  <h3 className="text-white font-semibold">Model Size</h3>
                </div>
                <div className="text-3xl font-bold text-orange-400 mb-1">
                  {mlMetrics.modelSize}
                </div>
                <div className="text-gray-400 text-sm">In Memory</div>
              </div>
            </div>

            {/* ML Pipeline Details */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                <h3 className="text-lg font-bold text-white mb-4 flex items-center space-x-2">
                  <Brain className="text-purple-400" size={24} />
                  <span>Current Model Info</span>
                </h3>
                
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Version</span>
                    <span className="text-white font-mono text-sm">{mlMetrics.modelVersion}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Last Training</span>
                    <span className="text-white">{mlMetrics.lastTraining.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Training Duration</span>
                    <span className="text-white">{mlMetrics.trainingDuration}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Embedding Dims</span>
                    <span className="text-purple-400 font-bold">{mlMetrics.embeddingDimensions}D</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Next Training</span>
                    <span className="text-yellow-400">{mlMetrics.nextTraining.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                <h3 className="text-lg font-bold text-white mb-4 flex items-center space-x-2">
                  <Database className="text-green-400" size={24} />
                  <span>Training Data Statistics</span>
                </h3>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center bg-gray-800/30 rounded-lg p-4">
                    <div className="text-2xl font-bold text-white mb-1">
                      {formatNumber(mlMetrics.userEmbeddings)}
                    </div>
                    <div className="text-gray-400 text-sm">User Embeddings</div>
                  </div>
                  
                  <div className="text-center bg-gray-800/30 rounded-lg p-4">
                    <div className="text-2xl font-bold text-white mb-1">
                      {formatNumber(mlMetrics.contentEmbeddings)}
                    </div>
                    <div className="text-gray-400 text-sm">Content Embeddings</div>
                  </div>
                </div>
                
                <div className="mt-4 pt-4 border-t border-gray-700">
                  <h4 className="text-white font-medium mb-2">Pipeline Health</h4>
                  <div className="flex items-center space-x-3">
                    <div className="w-3 h-3 rounded-full bg-green-400"></div>
                    <span className="text-gray-300 text-sm">Data ingestion: Real-time</span>
                  </div>
                  <div className="flex items-center space-x-3 mt-1">
                    <div className="w-3 h-3 rounded-full bg-green-400"></div>
                    <span className="text-gray-300 text-sm">Feature store: Redis cache active</span>
                  </div>
                  <div className="flex items-center space-x-3 mt-1">
                    <div className="w-3 h-3 rounded-full bg-blue-400"></div>
                    <span className="text-gray-300 text-sm">Model serving: Optimized</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Moderation AI Stats */}
            <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center space-x-2">
                <CheckCircle className="text-yellow-400" size={24} />
                <span>🤖 AI Moderation Performance</span>
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-400 mb-2">89.3%</div>
                  <div className="text-gray-400 text-sm mb-1">Auto-Approval Rate</div>
                  <div className="text-xs text-gray-500">Content passed AI checks</div>
                </div>
                
                <div className="text-center">
                  <div className="text-3xl font-bold text-yellow-400 mb-2">8.2%</div>
                  <div className="text-gray-400 text-sm mb-1">Manual Review</div>
                  <div className="text-xs text-gray-500">Flagged for human review</div>
                </div>
                
                <div className="text-center">
                  <div className="text-3xl font-bold text-red-400 mb-2">2.5%</div>
                  <div className="text-gray-400 text-sm mb-1">Auto-Rejected</div>
                  <div className="text-xs text-gray-500">High-risk content blocked</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MonitoringDashboard;