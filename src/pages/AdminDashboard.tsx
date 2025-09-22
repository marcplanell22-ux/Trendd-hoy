import React, { useState, useEffect } from 'react';
import { Shield, BarChart3, Activity, Users, Eye, Target, Brain, Settings, ExternalLink, TrendingUp, AlertTriangle, CheckCircle, Clock, Server, Database, Cpu } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Navigate } from 'react-router-dom';

// Admin-only metrics interface
interface AdminMetrics {
  totalUsers: number;
  activeUsers: number;
  totalContent: number;
  moderationQueue: number;
  systemHealth: 'healthy' | 'degraded' | 'critical';
  lastSync: Date;
}

const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  // Basic admin check - in production this would be more robust
  const isAdmin = user?.username === 'demo_user' || user?.email?.includes('admin');

  useEffect(() => {
    if (isAdmin) {
      loadAdminMetrics();
    }
  }, [isAdmin]);

  // Redirect non-admin users
  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  const loadAdminMetrics = async () => {
    setLoading(true);
    // Simulate loading admin metrics
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setMetrics({
      totalUsers: 145230,
      activeUsers: 23894,
      totalContent: 89450,
      moderationQueue: 127,
      systemHealth: 'healthy',
      lastSync: new Date()
    });
    
    setLoading(false);
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const openGrafana = () => {
    window.open('http://localhost:3001', '_blank', 'noopener,noreferrer');
  };

  const openPrometheus = () => {
    window.open('http://localhost:9090', '_blank', 'noopener,noreferrer');
  };

  const openKibana = () => {
    window.open('http://localhost:5601', '_blank', 'noopener,noreferrer');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading Admin Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <div className="sticky top-16 bg-black/90 backdrop-blur-lg border-b border-gray-800 z-10">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-gradient-to-r from-red-600 to-purple-600 rounded-xl">
              <Shield className="text-white" size={32} />
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-red-400 to-purple-400 bg-clip-text text-transparent">
                Administration Panel
              </h1>
              <p className="text-gray-400">Platform management and monitoring tools</p>
              <div className="flex items-center space-x-2 mt-1">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                <span className="text-green-400 text-sm font-medium">Admin Access Granted</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Quick Stats Overview */}
        {metrics && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <Users className="text-blue-400" size={24} />
                <div className="text-xs text-blue-400 bg-blue-400/20 px-2 py-1 rounded-full">
                  Live
                </div>
              </div>
              <div className="text-3xl font-bold text-white mb-1">
                {formatNumber(metrics.totalUsers)}
              </div>
              <div className="text-gray-400 text-sm">Total Users</div>
              <div className="text-green-400 text-xs mt-1">
                {formatNumber(metrics.activeUsers)} active now
              </div>
            </div>

            <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <Eye className="text-purple-400" size={24} />
                <div className={`text-xs px-2 py-1 rounded-full ${
                  metrics.systemHealth === 'healthy' ? 'text-green-400 bg-green-400/20' :
                  metrics.systemHealth === 'degraded' ? 'text-yellow-400 bg-yellow-400/20' :
                  'text-red-400 bg-red-400/20'
                }`}>
                  {metrics.systemHealth}
                </div>
              </div>
              <div className="text-3xl font-bold text-white mb-1">
                {formatNumber(metrics.totalContent)}
              </div>
              <div className="text-gray-400 text-sm">Total Content</div>
            </div>

            <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <Shield className="text-yellow-400" size={24} />
                <div className={`text-xs px-2 py-1 rounded-full ${
                  metrics.moderationQueue < 100 ? 'text-green-400 bg-green-400/20' :
                  metrics.moderationQueue < 500 ? 'text-yellow-400 bg-yellow-400/20' :
                  'text-red-400 bg-red-400/20'
                }`}>
                  {metrics.moderationQueue < 100 ? 'Normal' : 'High'}
                </div>
              </div>
              <div className="text-3xl font-bold text-white mb-1">
                {formatNumber(metrics.moderationQueue)}
              </div>
              <div className="text-gray-400 text-sm">Moderation Queue</div>
            </div>

            <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <Activity className="text-green-400" size={24} />
                <div className="text-xs text-gray-400">
                  {metrics.lastSync.toLocaleTimeString()}
                </div>
              </div>
              <div className="text-3xl font-bold text-green-400 mb-1">
                99.9%
              </div>
              <div className="text-gray-400 text-sm">System Uptime</div>
            </div>
          </div>
        )}

        {/* Admin Tools Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {/* System Observatory */}
          <div className="bg-gradient-to-br from-blue-900/20 to-purple-900/20 rounded-xl p-6 border border-blue-500/30 hover:border-blue-500/50 transition-all hover:scale-[1.02]">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-3 bg-blue-500/20 rounded-xl">
                <BarChart3 className="text-blue-400" size={28} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">System Observatory</h2>
                <p className="text-blue-300 text-sm">Grafana Dashboards</p>
              </div>
            </div>
            
            <p className="text-gray-300 mb-6 leading-relaxed">
              Real-time platform monitoring with pre-built dashboards for system health, 
              performance metrics, and business KPIs.
            </p>
            
            <div className="space-y-3 mb-6">
              <div className="flex items-center space-x-2 text-sm text-gray-400">
                <CheckCircle size={16} className="text-green-400" />
                <span>RED Metrics (Rate, Errors, Duration)</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-gray-400">
                <CheckCircle size={16} className="text-green-400" />
                <span>Business KPIs & Growth Analytics</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-gray-400">
                <CheckCircle size={16} className="text-green-400" />
                <span>ML Pipeline Performance</span>
              </div>
            </div>
            
            <button 
              onClick={openGrafana}
              className="w-full flex items-center justify-center space-x-2 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all duration-200"
            >
              <ExternalLink size={18} />
              <span>Open Grafana Dashboard</span>
            </button>
          </div>

          {/* Metrics & Prometheus */}
          <div className="bg-gradient-to-br from-orange-900/20 to-red-900/20 rounded-xl p-6 border border-orange-500/30 hover:border-orange-500/50 transition-all hover:scale-[1.02]">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-3 bg-orange-500/20 rounded-xl">
                <Activity className="text-orange-400" size={28} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Prometheus Metrics</h2>
                <p className="text-orange-300 text-sm">Raw Metrics & Alerting</p>
              </div>
            </div>
            
            <p className="text-gray-300 mb-6 leading-relaxed">
              Access raw metrics data, configure alerts, and explore time-series data 
              directly from our Prometheus instance.
            </p>
            
            <div className="space-y-3 mb-6">
              <div className="flex items-center space-x-2 text-sm text-gray-400">
                <CheckCircle size={16} className="text-green-400" />
                <span>Real-time metrics scraping</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-gray-400">
                <CheckCircle size={16} className="text-green-400" />
                <span>Custom PromQL queries</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-gray-400">
                <CheckCircle size={16} className="text-green-400" />
                <span>Alert rule configuration</span>
              </div>
            </div>
            
            <button 
              onClick={openPrometheus}
              className="w-full flex items-center justify-center space-x-2 py-3 bg-gradient-to-r from-orange-600 to-red-600 text-white font-semibold rounded-xl hover:from-orange-700 hover:to-red-700 transition-all duration-200"
            >
              <ExternalLink size={18} />
              <span>Open Prometheus</span>
            </button>
          </div>

          {/* Logs & Kibana */}
          <div className="bg-gradient-to-br from-green-900/20 to-teal-900/20 rounded-xl p-6 border border-green-500/30 hover:border-green-500/50 transition-all hover:scale-[1.02]">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-3 bg-green-500/20 rounded-xl">
                <Database className="text-green-400" size={28} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Log Analytics</h2>
                <p className="text-green-300 text-sm">Kibana & Elasticsearch</p>
              </div>
            </div>
            
            <p className="text-gray-300 mb-6 leading-relaxed">
              Centralized logging with powerful search capabilities. Analyze logs 
              across all microservices and troubleshoot issues.
            </p>
            
            <div className="space-y-3 mb-6">
              <div className="flex items-center space-x-2 text-sm text-gray-400">
                <CheckCircle size={16} className="text-green-400" />
                <span>Centralized log aggregation</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-gray-400">
                <CheckCircle size={16} className="text-green-400" />
                <span>Advanced search & filtering</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-gray-400">
                <CheckCircle size={16} className="text-green-400" />
                <span>Error pattern detection</span>
              </div>
            </div>
            
            <button 
              onClick={openKibana}
              className="w-full flex items-center justify-center space-x-2 py-3 bg-gradient-to-r from-green-600 to-teal-600 text-white font-semibold rounded-xl hover:from-green-700 hover:to-teal-700 transition-all duration-200"
            >
              <ExternalLink size={18} />
              <span>Open Kibana Logs</span>
            </button>
          </div>

          {/* User Management */}
          <div className="bg-gradient-to-br from-purple-900/20 to-pink-900/20 rounded-xl p-6 border border-purple-500/30">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-3 bg-purple-500/20 rounded-xl">
                <Users className="text-purple-400" size={28} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">User Management</h2>
                <p className="text-purple-300 text-sm">Coming Soon</p>
              </div>
            </div>
            
            <p className="text-gray-300 mb-6 leading-relaxed">
              Manage user accounts, handle support requests, and moderate platform activity.
            </p>
            
            <div className="space-y-2 mb-6">
              <div className="text-sm text-gray-500">• User verification system</div>
              <div className="text-sm text-gray-500">• Bulk moderation tools</div>
              <div className="text-sm text-gray-500">• Support ticket management</div>
            </div>
            
            <button 
              disabled
              className="w-full py-3 bg-gray-700 text-gray-400 rounded-xl cursor-not-allowed"
            >
              Coming in v2.1
            </button>
          </div>

          {/* Content Moderation */}
          <div className="bg-gradient-to-br from-yellow-900/20 to-orange-900/20 rounded-xl p-6 border border-yellow-500/30">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-3 bg-yellow-500/20 rounded-xl">
                <Shield className="text-yellow-400" size={28} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Content Moderation</h2>
                <p className="text-yellow-300 text-sm">AI + Human Review</p>
              </div>
            </div>
            
            <p className="text-gray-300 mb-6 leading-relaxed">
              Review AI-flagged content, manage moderation policies, and ensure platform safety.
            </p>
            
            {metrics && (
              <div className="mb-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-gray-400 text-sm">Queue Status</span>
                  <span className={`text-sm font-bold ${
                    metrics.moderationQueue < 100 ? 'text-green-400' :
                    metrics.moderationQueue < 500 ? 'text-yellow-400' : 'text-red-400'
                  }`}>
                    {metrics.moderationQueue} items
                  </span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full transition-all ${
                      metrics.moderationQueue < 100 ? 'bg-green-500' :
                      metrics.moderationQueue < 500 ? 'bg-yellow-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${Math.min((metrics.moderationQueue / 1000) * 100, 100)}%` }}
                  ></div>
                </div>
              </div>
            )}
            
            <button 
              disabled
              className="w-full py-3 bg-gray-700 text-gray-400 rounded-xl cursor-not-allowed"
            >
              Coming in v2.1
            </button>
          </div>

          {/* System Configuration */}
          <div className="bg-gradient-to-br from-gray-900/20 to-slate-900/20 rounded-xl p-6 border border-gray-500/30">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-3 bg-gray-500/20 rounded-xl">
                <Settings className="text-gray-400" size={28} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">System Config</h2>
                <p className="text-gray-300 text-sm">Platform Settings</p>
              </div>
            </div>
            
            <p className="text-gray-300 mb-6 leading-relaxed">
              Configure platform settings, feature flags, and system-wide parameters.
            </p>
            
            <div className="space-y-2 mb-6">
              <div className="text-sm text-gray-500">• Feature flags management</div>
              <div className="text-sm text-gray-500">• API rate limiting</div>
              <div className="text-sm text-gray-500">• System maintenance mode</div>
            </div>
            
            <button 
              disabled
              className="w-full py-3 bg-gray-700 text-gray-400 rounded-xl cursor-not-allowed"
            >
              Coming in v2.1
            </button>
          </div>
        </div>

        {/* Platform Health Status */}
        <div className="mt-8 bg-gray-900/50 rounded-xl p-6 border border-gray-700">
          <h2 className="text-xl font-bold text-white mb-6 flex items-center space-x-2">
            <Server className="text-blue-400" size={24} />
            <span>Platform Health Status</span>
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { service: 'API Gateway', status: 'healthy', uptime: '99.99%', responseTime: '45ms' },
              { service: 'User Service', status: 'healthy', uptime: '99.97%', responseTime: '23ms' },
              { service: 'Content Service', status: 'healthy', uptime: '99.94%', responseTime: '67ms' },
              { service: 'Ranking Service', status: 'healthy', uptime: '99.99%', responseTime: '120ms' },
              { service: 'Moderation Service', status: 'healthy', uptime: '99.95%', responseTime: '234ms' },
              { service: 'Ad Service', status: 'healthy', uptime: '99.92%', responseTime: '56ms' },
              { service: 'Search Service', status: 'healthy', uptime: '99.96%', responseTime: '89ms' },
              { service: 'ML Training', status: 'degraded', uptime: '98.84%', responseTime: '15s' }
            ].map((service) => (
              <div key={service.service} className="bg-gray-800/30 rounded-lg p-4 border border-gray-700/50">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-white font-medium text-sm">{service.service}</h3>
                  <div className={`w-3 h-3 rounded-full ${
                    service.status === 'healthy' ? 'bg-green-400' :
                    service.status === 'degraded' ? 'bg-yellow-400' : 'bg-red-400'
                  }`}></div>
                </div>
                
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Uptime</span>
                    <span className="text-white font-medium">{service.uptime}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Response</span>
                    <span className={`font-medium ${
                      parseInt(service.responseTime) < 100 ? 'text-green-400' :
                      parseInt(service.responseTime) < 500 ? 'text-yellow-400' : 'text-red-400'
                    }`}>
                      {service.responseTime}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-8 bg-gray-900/50 rounded-xl p-6 border border-gray-700">
          <h2 className="text-xl font-bold text-white mb-6 flex items-center space-x-2">
            <Cpu className="text-purple-400" size={24} />
            <span>Quick Admin Actions</span>
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <button className="flex flex-col items-center p-4 bg-gray-800/30 rounded-xl hover:bg-gray-800/50 transition-colors border border-gray-600">
              <TrendingUp className="text-green-400 mb-2" size={24} />
              <span className="text-white font-medium text-sm">Platform Stats</span>
              <span className="text-gray-400 text-xs">View real-time</span>
            </button>
            
            <button className="flex flex-col items-center p-4 bg-gray-800/30 rounded-xl hover:bg-gray-800/50 transition-colors border border-gray-600">
              <AlertTriangle className="text-yellow-400 mb-2" size={24} />
              <span className="text-white font-medium text-sm">Active Alerts</span>
              <span className="text-gray-400 text-xs">Manage incidents</span>
            </button>
            
            <button className="flex flex-col items-center p-4 bg-gray-800/30 rounded-xl hover:bg-gray-800/50 transition-colors border border-gray-600">
              <Brain className="text-purple-400 mb-2" size={24} />
              <span className="text-white font-medium text-sm">ML Pipeline</span>
              <span className="text-gray-400 text-xs">Model status</span>
            </button>
            
            <button className="flex flex-col items-center p-4 bg-gray-800/30 rounded-xl hover:bg-gray-800/50 transition-colors border border-gray-600">
              <Target className="text-blue-400 mb-2" size={24} />
              <span className="text-white font-medium text-sm">Ad Performance</span>
              <span className="text-gray-400 text-xs">Revenue metrics</span>
            </button>
          </div>
        </div>

        {/* Recent Activity Log */}
        <div className="mt-8 bg-gray-900/50 rounded-xl p-6 border border-gray-700">
          <h2 className="text-xl font-bold text-white mb-6 flex items-center space-x-2">
            <Clock className="text-gray-400" size={24} />
            <span>Recent System Activity</span>
          </h2>
          
          <div className="space-y-3">
            {[
              { time: '2 min ago', action: 'ML model retrained successfully', severity: 'success', icon: Brain },
              { time: '15 min ago', action: 'Content batch processed (234 items)', severity: 'info', icon: Eye },
              { time: '32 min ago', action: 'Ad campaign activated: Summer Tech Launch', severity: 'info', icon: Target },
              { time: '1 hour ago', action: 'System backup completed', severity: 'success', icon: Database },
              { time: '2 hours ago', action: 'High latency alert resolved', severity: 'warning', icon: AlertTriangle }
            ].map((activity, index) => {
              const Icon = activity.icon;
              return (
                <div key={index} className="flex items-center space-x-4 p-3 bg-gray-800/20 rounded-lg">
                  <div className={`p-2 rounded-lg ${
                    activity.severity === 'success' ? 'bg-green-500/20' :
                    activity.severity === 'warning' ? 'bg-yellow-500/20' :
                    activity.severity === 'error' ? 'bg-red-500/20' : 'bg-blue-500/20'
                  }`}>
                    <Icon className={
                      activity.severity === 'success' ? 'text-green-400' :
                      activity.severity === 'warning' ? 'text-yellow-400' :
                      activity.severity === 'error' ? 'text-red-400' : 'text-blue-400'
                    } size={16} />
                  </div>
                  <div className="flex-1">
                    <p className="text-white text-sm">{activity.action}</p>
                    <p className="text-gray-400 text-xs">{activity.time}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;