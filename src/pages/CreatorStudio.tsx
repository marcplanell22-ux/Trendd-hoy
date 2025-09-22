import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Eye, Heart, Share, MessageCircle, Users, Clock, Target, Zap, Award, AlertCircle, Plus, UserPlus, CheckCircle, X, Send, DollarSign, CreditCard, Calendar, TrendingDown } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { apiClient } from '../services/apiClient';

const CreatorStudio: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'analytics' | 'collaborations' | 'monetization'>('analytics');
  const [analyticsTab, setAnalyticsTab] = useState<'overview' | 'content' | 'trends'>('overview');
  const [collabTab, setCollabTab] = useState<'projects' | 'invites'>('projects');
  
  // Analytics state
  const [period, setPeriod] = useState<'7d' | '30d'>('7d');
  const [summary, setSummary] = useState<any>(null);
  const [selectedContent, setSelectedContent] = useState<any>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  // Collaboration state
  const [projects, setProjects] = useState<any[]>([]);
  const [invites, setInvites] = useState<any[]>([]);
  const [collabLoading, setCollabLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState<string | null>(null);
  
  // Monetization state
  const [monetizationData, setMonetizationData] = useState<any>(null);
  const [monetizationLoading, setMonetizationLoading] = useState(true);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joiningProgram, setJoiningProgram] = useState(false);
  
  // Form states
  const [newProject, setNewProject] = useState({ title: '', description: '' });
  const [inviteForm, setInviteForm] = useState({ userId: '', role: '' });

  useEffect(() => {
    if (user) {
      loadAnalyticsSummary();
      loadCollaborationData();
      loadMonetizationData();
    }
  }, [user, period]);

  const loadAnalyticsSummary = async () => {
    if (!user) return;
    
    setAnalyticsLoading(true);
    try {
      const response = await apiClient.getCreatorSummary(user.id, period);
      if (response.success && response.data) {
        setSummary(response.data);
      }
    } catch (error) {
      console.error('Error loading creator summary:', error);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const loadCollaborationData = async () => {
    if (!user) return;
    
    setCollabLoading(true);
    try {
      // Cargar proyectos del usuario
      const projectsResponse = await apiClient.getUserProjects();
      if (projectsResponse.success && projectsResponse.data) {
        setProjects(projectsResponse.data);
      }
      
      // Cargar invitaciones pendientes
      const invitesResponse = await apiClient.getUserInvites();
      if (invitesResponse.success && invitesResponse.data) {
        setInvites(invitesResponse.data);
      }
    } catch (error) {
      console.error('Error loading collaboration data:', error);
    } finally {
      setCollabLoading(false);
    }
  };

  const loadMonetizationData = async () => {
    if (!user) return;
    
    setMonetizationLoading(true);
    try {
      // Simular datos de monetización
      await new Promise(resolve => setTimeout(resolve, 800));
      
      setMonetizationData({
        partnerStatus: 'eligible', // 'eligible', 'pending', 'active', 'rejected'
        eligibilityScore: 87.5,
        currentMonthEstimatedEarnings: 1247.83,
        pendingBalance: 892.45,
        totalLifetimeEarnings: 15678.90,
        lastPayoutAmount: 1456.78,
        lastPayoutDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
        nextPayoutDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        monthlyPayouts: [
          { month: new Date(2024, 11, 1), amount: 1456.78, viewsCount: 287500, status: 'paid', paidAt: new Date(2024, 11, 15) },
          { month: new Date(2024, 10, 1), amount: 1289.34, viewsCount: 245600, status: 'paid', paidAt: new Date(2024, 10, 15) },
          { month: new Date(2024, 9, 1), amount: 1678.92, viewsCount: 312800, status: 'paid', paidAt: new Date(2024, 9, 15) },
          { month: new Date(2024, 8, 1), amount: 945.67, viewsCount: 189300, status: 'paid', paidAt: new Date(2024, 8, 15) }
        ],
        eligibilityRequirements: {
          minimumFollowers: 1000,
          minimumMonthlyViews: 10000,
          minimumEngagementRate: 0.03,
          currentScore: 87.5,
          meetsRequirements: true
        },
        stripeConnectStatus: {
          accountId: 'acct_stripe_demo_123',
          isFullyOnboarded: true,
          requiresAction: false
        }
      });
    } catch (error) {
      console.error('Error loading monetization data:', error);
    } finally {
      setMonetizationLoading(false);
    }
  };

  const loadContentAnalytics = async (contentId: string) => {
    try {
      const response = await apiClient.getContentAnalytics(contentId);
      if (response.success && response.data) {
        setSelectedContent(response.data);
      }
    } catch (error) {
      console.error('Error loading content analytics:', error);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newProject.title.trim()) return;

    try {
      const response = await apiClient.createCollabProject({
        title: newProject.title.trim(),
        description: newProject.description.trim() || undefined
      });
      
      if (response.success) {
        setNewProject({ title: '', description: '' });
        setShowCreateModal(false);
        loadCollaborationData(); // Recargar datos
      }
    } catch (error) {
      console.error('Error creating project:', error);
    }
  };

  const handleInviteUser = async (projectId: string) => {
    if (!inviteForm.userId.trim() || !inviteForm.role.trim()) return;

    try {
      const response = await apiClient.inviteToProject(projectId, {
        userId: inviteForm.userId.trim(),
        role: inviteForm.role.trim()
      });
      
      if (response.success) {
        setInviteForm({ userId: '', role: '' });
        setShowInviteModal(null);
        loadCollaborationData(); // Recargar datos
      }
    } catch (error) {
      console.error('Error inviting user:', error);
    }
  };

  const handleRespondInvite = async (projectId: string, action: 'accept' | 'decline') => {
    try {
      const response = await apiClient.respondToInvite(projectId, { action });
      
      if (response.success) {
        loadCollaborationData(); // Recargar datos
      }
    } catch (error) {
      console.error('Error responding to invite:', error);
    }
  };

  const handleJoinProgram = async () => {
    if (!user) return;
    
    setJoiningProgram(true);
    try {
      // Simular proceso de unión
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // En producción, esto redirigiría a Stripe Connect onboarding
      setMonetizationData(prev => ({
        ...prev,
        partnerStatus: 'pending'
      }));
      
      setShowJoinModal(false);
      
      // Simular URL de Stripe onboarding
      alert('Redirecting to Stripe Connect onboarding...');
      
    } catch (error) {
      console.error('Error joining program:', error);
    } finally {
      setJoiningProgram(false);
    }
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const getTrendIcon = (direction: string) => {
    switch (direction) {
      case 'emerging': return '🚀';
      case 'peak': return '🔥';
      case 'declining': return '📉';
      default: return '📊';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'paid': return <CheckCircle className="text-green-400" size={16} />;
      case 'pending': return <Clock className="text-yellow-400" size={16} />;
      case 'processing': return <CreditCard className="text-blue-400" size={16} />;
      case 'failed': return <X className="text-red-400" size={16} />;
      case 'open': return <Clock className="text-yellow-400" size={16} />;
      case 'in_progress': return <Users className="text-blue-400" size={16} />;
      case 'completed': return <CheckCircle className="text-green-400" size={16} />;
      default: return <Clock className="text-gray-400" size={16} />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'text-green-400';
      case 'pending': return 'text-yellow-400';
      case 'processing': return 'text-blue-400';
      case 'failed': return 'text-red-400';
      case 'open': return 'text-yellow-400';
      case 'in_progress': return 'text-blue-400';
      case 'completed': return 'text-green-400';
      default: return 'text-gray-400';
    }
  };

  if (analyticsLoading && collabLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading Creator Studio...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <div className="sticky top-16 bg-black/90 backdrop-blur-lg border-b border-gray-800 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <BarChart3 className="text-purple-400" size={28} />
              <div>
                <h1 className="text-2xl font-bold text-white">Creator Studio</h1>
                <p className="text-gray-400">Discover trends, create together</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* Period Selector (only for analytics) */}
              {activeTab === 'analytics' && (
                <select 
                  value={period}
                  onChange={(e) => setPeriod(e.target.value as '7d' | '30d')}
                  className="bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="7d">Last 7 days</option>
                  <option value="30d">Last 30 days</option>
                </select>
              )}
              
              {/* Create Project Button (only for collaborations) */}
              {activeTab === 'collaborations' && (
                <button 
                  onClick={() => setShowCreateModal(true)}
                  className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full hover:from-purple-700 hover:to-pink-700 transition-all duration-200"
                >
                  <Plus size={20} />
                  <span>New Project</span>
                </button>
              )}
            </div>
          </div>

          {/* Main Navigation Tabs */}
          <div className="flex items-center space-x-1 mt-4">
            {[
              { id: 'analytics', label: 'Laboratorio', icon: BarChart3, description: 'Decode trends' },
              { id: 'collaborations', label: 'Colaboratorio', icon: Users, description: 'Create together' },
              { id: 'monetization', label: 'Monetización', icon: DollarSign, description: 'Earn money' }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center space-x-2 px-6 py-3 rounded-xl transition-all ${
                    activeTab === tab.id
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg'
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

          {/* Sub Navigation for Analytics */}
          {activeTab === 'analytics' && (
            <div className="flex items-center space-x-1 mt-4">
              {[
                { id: 'overview', label: 'Overview', icon: BarChart3 },
                { id: 'content', label: 'Content Analysis', icon: Target },
                { id: 'trends', label: 'Trend Vectors', icon: TrendingUp }
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setAnalyticsTab(tab.id as any)}
                    className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                      analyticsTab === tab.id
                        ? 'bg-purple-600 text-white'
                        : 'text-gray-400 hover:text-white hover:bg-gray-800'
                    }`}
                  >
                    <Icon size={16} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Sub Navigation for Collaborations */}
          {activeTab === 'collaborations' && (
            <div className="flex items-center space-x-1 mt-4">
              {[
                { id: 'projects', label: `My Projects (${projects.length})`, icon: Users },
                { id: 'invites', label: `Invitations (${invites.length})`, icon: UserPlus }
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setCollabTab(tab.id as any)}
                    className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                      collabTab === tab.id
                        ? 'bg-purple-600 text-white'
                        : 'text-gray-400 hover:text-white hover:bg-gray-800'
                    }`}
                  >
                    <Icon size={16} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Sub Navigation for Monetization */}
          {activeTab === 'monetization' && !monetizationLoading && (
            <div className="flex items-center space-x-1 mt-4">
              <div className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg">
                <DollarSign size={16} />
                <span>Partner Program</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-6">
        {/* ANALYTICS TAB */}
        {activeTab === 'analytics' && (
          <>
            {/* Analytics Overview */}
            {analyticsTab === 'overview' && summary && (
              <div className="space-y-6">
                {/* Key Metrics */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { 
                      label: 'Total Views', 
                      value: summary.overview.totalViews, 
                      icon: Eye, 
                      color: 'blue',
                      change: summary.overview.growthRate 
                    },
                    { 
                      label: 'Total Likes', 
                      value: summary.overview.totalLikes, 
                      icon: Heart, 
                      color: 'red',
                      change: summary.overview.growthRate * 1.2 
                    },
                    { 
                      label: 'Total Shares', 
                      value: summary.overview.totalShares, 
                      icon: Share, 
                      color: 'green',
                      change: summary.overview.growthRate * 0.8 
                    },
                    { 
                      label: 'New Followers', 
                      value: summary.overview.totalFollowers, 
                      icon: Users, 
                      color: 'purple',
                      change: summary.overview.growthRate * 1.5 
                    }
                  ].map((metric) => {
                    const Icon = metric.icon;
                    const isPositive = metric.change >= 0;
                    return (
                      <div key={metric.label} className="bg-gray-900/50 rounded-xl p-6 border border-gray-700 hover:border-gray-600 transition-colors">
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
                        <div className="text-2xl font-bold text-white mb-1">
                          {formatNumber(metric.value)}
                        </div>
                        <div className="text-gray-400 text-sm">{metric.label}</div>
                      </div>
                    );
                  })}
                </div>

                {/* Top Performing Content */}
                <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                  <div className="flex items-center space-x-2 mb-6">
                    <Award className="text-yellow-400" size={24} />
                    <h2 className="text-xl font-bold text-white">Top Performing Content</h2>
                  </div>
                  
                  <div className="grid gap-4">
                    {summary.topPerformingContent.slice(0, 3).map((content: any, index: number) => (
                      <div 
                        key={content.contentId}
                        onClick={() => {
                          loadContentAnalytics(content.contentId);
                          setAnalyticsTab('content');
                        }}
                        className="flex items-center space-x-4 p-4 bg-gray-800/30 rounded-lg hover:bg-gray-800/50 cursor-pointer transition-all duration-200 hover:scale-[1.02]"
                      >
                        <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-pink-600 rounded-lg flex items-center justify-center text-white font-bold text-xl">
                          #{index + 1}
                        </div>
                        
                        <div className="flex-1">
                          <h3 className="text-white font-medium mb-2">Content Analysis #{index + 1}</h3>
                          <div className="flex items-center space-x-4 text-sm text-gray-400">
                            <div className="flex items-center space-x-1">
                              <Eye size={14} />
                              <span>{formatNumber(content.retention.totalViews)}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Clock size={14} />
                              <span>{content.retention.averageWatchTime.toFixed(1)}s avg</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Target size={14} />
                              <span>{content.retention.completionRate.toFixed(1)}% completion</span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="text-right">
                          <div className="text-2xl font-bold text-white">
                            {content.retention.completionRate.toFixed(0)}%
                          </div>
                          <div className="text-gray-400 text-sm">Completion</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Audience Insights */}
                <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                  <div className="flex items-center space-x-2 mb-6">
                    <Users className="text-blue-400" size={24} />
                    <h2 className="text-xl font-bold text-white">Audience Insights</h2>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h3 className="text-white font-medium mb-3">⏰ Peak Activity Hours</h3>
                      <div className="flex items-center space-x-2 flex-wrap">
                        {summary.audienceInsights.peakActivityHours.map((hour: number) => (
                          <div key={hour} className="bg-purple-600 text-white px-3 py-1 rounded-full text-sm mb-2">
                            {hour}:00
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <div>
                      <h3 className="text-white font-medium mb-3">🌍 Top Geographies</h3>
                      <div className="space-y-2">
                        {summary.audienceInsights.topGeographies.slice(0, 3).map((geo: string, index: number) => (
                          <div key={geo} className="flex items-center justify-between">
                            <span className="text-gray-300">{geo}</span>
                            <div className="bg-gray-700 rounded-full h-2 w-20">
                              <div 
                                className="bg-blue-400 h-2 rounded-full transition-all duration-500"
                                style={{ width: `${90 - (index * 20)}%` }}
                              ></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Content Analysis Tab */}
            {analyticsTab === 'content' && (
              <div className="space-y-6">
                {selectedContent ? (
                  <div className="space-y-6">
                    {/* Back Button */}
                    <button 
                      onClick={() => setSelectedContent(null)}
                      className="text-purple-400 hover:text-purple-300 transition-colors flex items-center space-x-2"
                    >
                      <span>←</span>
                      <span>Back to Overview</span>
                    </button>

                    {/* Retention Analysis */}
                    <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                      <div className="flex items-center space-x-2 mb-6">
                        <Eye className="text-blue-400" size={24} />
                        <h2 className="text-xl font-bold text-white">Retention Curve Analysis</h2>
                      </div>
                      
                      <div className="space-y-4">
                        {selectedContent.retention.viewpoints.map((point: any) => (
                          <div key={point.percentage} className="flex items-center space-x-4">
                            <div className="w-12 text-gray-400 text-sm font-medium">{point.percentage}%</div>
                            <div className="flex-1 bg-gray-800 rounded-full h-6 relative overflow-hidden">
                              <div 
                                className="bg-gradient-to-r from-blue-500 to-purple-500 h-6 rounded-full transition-all duration-1000"
                                style={{ width: `${(point.viewers / selectedContent.retention.totalViews) * 100}%` }}
                              ></div>
                              <div className="absolute right-3 top-0 h-6 flex items-center text-xs text-white font-medium">
                                {formatNumber(point.viewers)} viewers
                              </div>
                            </div>
                            {point.dropoffRate > 0 && (
                              <div className="text-red-400 text-sm font-medium min-w-[60px] text-right">
                                -{point.dropoffRate.toFixed(1)}% drop
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                      
                      <div className="mt-6 grid grid-cols-3 gap-4 text-center">
                        <div className="bg-gray-800/50 rounded-lg p-4">
                          <div className="text-2xl font-bold text-blue-400">
                            {selectedContent.retention.averageWatchTime.toFixed(1)}s
                          </div>
                          <div className="text-gray-400 text-sm">Avg Watch Time</div>
                        </div>
                        <div className="bg-gray-800/50 rounded-lg p-4">
                          <div className="text-2xl font-bold text-green-400">
                            {selectedContent.retention.completionRate.toFixed(1)}%
                          </div>
                          <div className="text-gray-400 text-sm">Completion Rate</div>
                        </div>
                        <div className="bg-gray-800/50 rounded-lg p-4">
                          <div className="text-2xl font-bold text-red-400">
                            {selectedContent.retention.criticalDropoffPoint}%
                          </div>
                          <div className="text-gray-400 text-sm">Critical Dropoff</div>
                        </div>
                      </div>
                    </div>

                    {/* Discovery Sources */}
                    <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                      <div className="flex items-center space-x-2 mb-6">
                        <Target className="text-green-400" size={24} />
                        <h2 className="text-xl font-bold text-white">Discovery Sources</h2>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        {Object.entries(selectedContent.discovery.sources).map(([source, count]) => (
                          <div key={source} className="text-center bg-gray-800/30 rounded-lg p-4">
                            <div className="text-2xl font-bold text-white mb-1">
                              {formatNumber(count as number)}
                            </div>
                            <div className="text-gray-400 text-sm capitalize">
                              {source.replace(/([A-Z])/g, ' $1').trim()}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Actionable Insights */}
                    <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                      <div className="flex items-center space-x-2 mb-6">
                        <Zap className="text-yellow-400" size={24} />
                        <h2 className="text-xl font-bold text-white">🎯 Actionable Insights</h2>
                      </div>
                      
                      <div className="space-y-3">
                        {selectedContent.actionableInsights.map((insight: string, index: number) => (
                          <div key={index} className="flex items-start space-x-3 p-4 bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border border-yellow-500/20 rounded-lg">
                            <Zap className="text-yellow-400 flex-shrink-0 mt-0.5" size={18} />
                            <p className="text-gray-200 leading-relaxed">{insight}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-gray-900/50 rounded-xl p-8 border border-gray-700 text-center">
                    <Target size={48} className="text-gray-600 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-white mb-2">Select Content to Analyze</h3>
                    <p className="text-gray-400">Choose a piece of content from the Overview tab to dive deep into its performance analytics and discover what makes it trend.</p>
                  </div>
                )}
              </div>
            )}

            {/* Trends Tab */}
            {analyticsTab === 'trends' && summary && (
              <div className="space-y-6">
                {/* Trending Elements Cloud */}
                <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                  <div className="flex items-center space-x-2 mb-6">
                    <TrendingUp className="text-pink-400" size={24} />
                    <h2 className="text-xl font-bold text-white">🧬 Your Trend Vector DNA</h2>
                  </div>
                  
                  <div className="flex flex-wrap gap-3">
                    {summary.trendingElements.map((trend: any, index: number) => {
                      const sizeClass = trend.trendStrength > 80 ? 'text-2xl px-6 py-4' : 
                                       trend.trendStrength > 60 ? 'text-xl px-5 py-3' : 'text-lg px-4 py-2';
                      const colorClass = trend.trendDirection === 'emerging' ? 'text-green-400 border-green-400/50 bg-green-400/10' :
                                        trend.trendDirection === 'peak' ? 'text-yellow-400 border-yellow-400/50 bg-yellow-400/10' : 
                                        'text-red-400 border-red-400/50 bg-red-400/10';
                      
                      return (
                        <div 
                          key={index}
                          className={`${sizeClass} ${colorClass} font-bold rounded-2xl border-2 hover:scale-105 transition-all duration-300 cursor-pointer`}
                          title={`Trend Strength: ${trend.trendStrength.toFixed(1)}% | Platform Usage: ${formatNumber(trend.platformUsage)} | Your Effectiveness: ${trend.effectivenessScore.toFixed(1)}% | Lifespan: ${trend.estimatedLifespan}`}
                        >
                          {getTrendIcon(trend.trendDirection)} {trend.value}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Trend Analysis */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                    <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
                      <span>🚀</span>
                      <span>Emerging Trends (Ride the Wave)</span>
                    </h3>
                    <div className="space-y-3">
                      {summary.trendingElements
                        .filter((t: any) => t.trendDirection === 'emerging')
                        .slice(0, 5)
                        .map((trend: any, index: number) => (
                          <div key={index} className="flex items-center justify-between p-3 bg-gradient-to-r from-green-900/20 to-emerald-900/20 border border-green-500/20 rounded-lg">
                            <div>
                              <div className="text-white font-medium">{trend.value}</div>
                              <div className="text-gray-400 text-sm">
                                {formatNumber(trend.platformUsage)} uses • {trend.estimatedLifespan}
                              </div>
                            </div>
                            <div className="text-green-400 font-bold text-lg">
                              {trend.trendStrength.toFixed(0)}%
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                  
                  <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                    <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
                      <span>🔥</span>
                      <span>Peak Trends (Act Now)</span>
                    </h3>
                    <div className="space-y-3">
                      {summary.trendingElements
                        .filter((t: any) => t.trendDirection === 'peak')
                        .slice(0, 5)
                        .map((trend: any, index: number) => (
                          <div key={index} className="flex items-center justify-between p-3 bg-gradient-to-r from-yellow-900/20 to-orange-900/20 border border-yellow-500/20 rounded-lg">
                            <div>
                              <div className="text-white font-medium">{trend.value}</div>
                              <div className="text-gray-400 text-sm">
                                Your effectiveness: {trend.effectivenessScore.toFixed(0)}%
                              </div>
                            </div>
                            <div className="text-yellow-400 font-bold text-lg">
                              {trend.trendStrength.toFixed(0)}%
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>

                {/* Recommendations */}
                <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                  <div className="flex items-center space-x-2 mb-6">
                    <Target className="text-purple-400" size={24} />
                    <h2 className="text-xl font-bold text-white">🎯 AI-Powered Recommendations</h2>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div>
                      <h3 className="text-white font-medium mb-3 flex items-center space-x-2">
                        <span>💡</span>
                        <span>Suggested Hashtags</span>
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {summary.recommendations.suggestedHashtags.map((tag: string) => (
                          <div key={tag} className="bg-purple-600/20 text-purple-300 px-3 py-1 rounded-full text-sm border border-purple-500/30 hover:bg-purple-600/30 transition-colors cursor-pointer">
                            {tag}
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <div>
                      <h3 className="text-white font-medium mb-3 flex items-center space-x-2">
                        <span>⏰</span>
                        <span>Optimal Post Times</span>
                      </h3>
                      <div className="space-y-2">
                        {summary.recommendations.suggestedPostTimes.map((time: string) => (
                          <div key={time} className="bg-blue-600/20 text-blue-300 px-3 py-2 rounded-lg text-sm border border-blue-500/30">
                            {time}
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <div>
                      <h3 className="text-white font-medium mb-3 flex items-center space-x-2">
                        <span>🎯</span>
                        <span>Content Optimizations</span>
                      </h3>
                      <div className="space-y-2">
                        {summary.recommendations.contentOptimizations.map((opt: string, index: number) => (
                          <div key={index} className="text-gray-300 text-sm flex items-start space-x-2 p-2 bg-gray-800/30 rounded-lg">
                            <span className="text-green-400 flex-shrink-0 mt-0.5">•</span>
                            <span>{opt}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* COLLABORATIONS TAB */}
        {activeTab === 'collaborations' && (
          <>
            {/* Projects Tab */}
            {collabTab === 'projects' && (
              <div className="space-y-6">
                {projects.length === 0 ? (
                  <div className="text-center py-12">
                    <Users size={64} className="text-gray-600 mx-auto mb-4" />
                    <h2 className="text-xl text-gray-400 mb-2">No collaboration projects yet</h2>
                    <p className="text-gray-500 mb-6">Start creating together with other talented creators</p>
                    <button 
                      onClick={() => setShowCreateModal(true)}
                      className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full hover:from-purple-700 hover:to-pink-700 transition-all duration-200 flex items-center space-x-2 mx-auto"
                    >
                      <Plus size={20} />
                      <span>Create Your First Project</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid gap-6">
                    {projects.map((project) => (
                      <div key={project.id} className="bg-gray-900/50 rounded-xl p-6 border border-gray-700 hover:border-gray-600 transition-all">
                        {/* Project Header */}
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <h3 className="text-xl font-bold text-white">{project.title}</h3>
                              <div className="flex items-center space-x-1">
                                {getStatusIcon(project.status)}
                                <span className={`text-sm font-medium capitalize ${getStatusColor(project.status)}`}>
                                  {project.status.replace('_', ' ')}
                                </span>
                              </div>
                            </div>
                            {project.description && (
                              <p className="text-gray-300 mb-3 leading-relaxed">{project.description}</p>
                            )}
                            <div className="flex items-center space-x-4 text-sm text-gray-400">
                              <span>Created {new Date(project.createdAt).toLocaleDateString()}</span>
                              <span>•</span>
                              <span>{project.memberCount} member{project.memberCount !== 1 ? 's' : ''}</span>
                              <span>•</span>
                              <span className="text-purple-400">You: Owner</span>
                            </div>
                          </div>
                          
                          {project.ownerUserId === user?.id && project.status === 'open' && (
                            <button 
                              onClick={() => setShowInviteModal(project.id)}
                              className="px-4 py-2 bg-purple-600 text-white rounded-full text-sm hover:bg-purple-700 transition-colors flex items-center space-x-2"
                            >
                              <UserPlus size={16} />
                              <span>Invite Creator</span>
                            </button>
                          )}
                        </div>

                        {/* Project Members */}
                        {project.members && project.members.length > 0 && (
                          <div>
                            <h4 className="text-sm font-medium text-gray-300 mb-3">Team Members</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {project.members.map((member: any) => (
                                <div key={`${member.projectId}-${member.userId}`} className="flex items-center space-x-3 p-3 bg-gray-800/30 rounded-lg border border-gray-700/50">
                                  <img
                                    src={member.userAvatar}
                                    alt={member.username}
                                    className="w-10 h-10 rounded-full object-cover"
                                  />
                                  <div className="flex-1">
                                    <div className="flex items-center space-x-2">
                                      <p className="font-medium text-white">{member.username}</p>
                                      <span className="text-xs text-purple-400 bg-purple-400/20 px-2 py-1 rounded-full">
                                        {member.role}
                                      </span>
                                    </div>
                                    <p className={`text-xs ${
                                      member.status === 'accepted' ? 'text-green-400' :
                                      member.status === 'declined' ? 'text-red-400' : 'text-yellow-400'
                                    }`}>
                                      {member.status === 'accepted' ? '✓ Active Member' :
                                       member.status === 'declined' ? '✗ Declined' : '⏱ Invitation Pending'}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Invitations Tab */}
            {collabTab === 'invites' && (
              <div className="space-y-6">
                {invites.length === 0 ? (
                  <div className="text-center py-12">
                    <UserPlus size={64} className="text-gray-600 mx-auto mb-4" />
                    <h2 className="text-xl text-gray-400 mb-2">No pending invitations</h2>
                    <p className="text-gray-500">When other creators invite you to collaborate, they'll appear here</p>
                  </div>
                ) : (
                  <div className="grid gap-4">
                    {invites.map((invite) => (
                      <div key={invite.projectId} className="bg-gray-900/50 rounded-xl p-6 border border-gray-700 hover:border-gray-600 transition-all">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-4">
                            <img
                              src={invite.ownerAvatar}
                              alt={invite.ownerUsername}
                              className="w-12 h-12 rounded-full object-cover"
                            />
                            <div>
                              <div className="flex items-center space-x-2 mb-1">
                                <h3 className="text-lg font-bold text-white">{invite.projectTitle}</h3>
                                <span className="text-xs text-purple-400 bg-purple-400/20 px-2 py-1 rounded-full">
                                  {invite.role}
                                </span>
                              </div>
                              <p className="text-gray-300">
                                <span className="text-purple-400">@{invite.ownerUsername}</span> invited you to collaborate
                              </p>
                              <p className="text-sm text-gray-500">
                                {new Date(invite.invitedAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                          
                          <div className="flex items-center space-x-3">
                            <button 
                              onClick={() => handleRespondInvite(invite.projectId, 'decline')}
                              className="px-4 py-2 bg-gray-700 text-white rounded-full hover:bg-gray-600 transition-colors flex items-center space-x-1"
                            >
                              <X size={16} />
                              <span>Decline</span>
                            </button>
                            <button 
                              onClick={() => handleRespondInvite(invite.projectId, 'accept')}
                              className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-full hover:from-purple-700 hover:to-pink-700 transition-all duration-200 flex items-center space-x-1"
                            >
                              <CheckCircle size={16} />
                              <span>Accept</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* MONETIZATION TAB */}
        {activeTab === 'monetization' && (
          <>
            {monetizationLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto mb-4"></div>
                  <p className="text-gray-400">Loading monetization data...</p>
                </div>
              </div>
            ) : monetizationData ? (
              <div className="space-y-6">
                {/* Status Overview */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                    <div className="flex items-center justify-between mb-4">
                      <DollarSign className="text-green-400" size={24} />
                      <div className={`text-sm font-medium px-2 py-1 rounded-full ${
                        monetizationData.partnerStatus === 'active' ? 'text-green-400 bg-green-400/20' :
                        monetizationData.partnerStatus === 'pending' ? 'text-yellow-400 bg-yellow-400/20' :
                        'text-blue-400 bg-blue-400/20'
                      }`}>
                        {monetizationData.partnerStatus === 'active' ? 'Active Partner' :
                         monetizationData.partnerStatus === 'pending' ? 'Application Pending' :
                         'Eligible to Join'}
                      </div>
                    </div>
                    <div className="text-3xl font-bold text-white mb-1">
                      {formatCurrency(monetizationData.currentMonthEstimatedEarnings)}
                    </div>
                    <div className="text-gray-400 text-sm">This Month (Estimated)</div>
                  </div>

                  <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                    <div className="flex items-center justify-between mb-4">
                      <Clock className="text-yellow-400" size={24} />
                      <div className="text-sm text-yellow-400 bg-yellow-400/20 px-2 py-1 rounded-full">
                        Pending
                      </div>
                    </div>
                    <div className="text-3xl font-bold text-white mb-1">
                      {formatCurrency(monetizationData.pendingBalance)}
                    </div>
                    <div className="text-gray-400 text-sm">Pending Balance</div>
                  </div>

                  <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                    <div className="flex items-center justify-between mb-4">
                      <TrendingUp className="text-purple-400" size={24} />
                      <div className="text-sm text-purple-400 bg-purple-400/20 px-2 py-1 rounded-full">
                        All Time
                      </div>
                    </div>
                    <div className="text-3xl font-bold text-white mb-1">
                      {formatCurrency(monetizationData.totalLifetimeEarnings)}
                    </div>
                    <div className="text-gray-400 text-sm">Total Earned</div>
                  </div>

                  <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                    <div className="flex items-center justify-between mb-4">
                      <Calendar className="text-blue-400" size={24} />
                      <div className="text-sm text-blue-400 bg-blue-400/20 px-2 py-1 rounded-full">
                        Next Payout
                      </div>
                    </div>
                    <div className="text-lg font-bold text-white mb-1">
                      {new Date(monetizationData.nextPayoutDate).toLocaleDateString('en-US', { 
                        month: 'short', 
                        day: 'numeric' 
                      })}
                    </div>
                    <div className="text-gray-400 text-sm">
                      {Math.ceil((new Date(monetizationData.nextPayoutDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))} days
                    </div>
                  </div>
                </div>

                {/* Join Program Section */}
                {monetizationData.partnerStatus === 'eligible' && (
                  <div className="bg-gradient-to-r from-green-900/30 to-emerald-900/30 rounded-xl p-6 border border-green-500/30">
                    <div className="flex items-center space-x-2 mb-4">
                      <DollarSign className="text-green-400" size={28} />
                      <h2 className="text-2xl font-bold text-white">🎉 You're Eligible for the Partner Program!</h2>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      <div>
                        <h3 className="text-white font-semibold mb-3">💰 Earnings Potential</h3>
                        <ul className="text-gray-300 text-sm space-y-2">
                          <li>• Earn from your content views</li>
                          <li>• 5% revenue share from ad impressions</li>
                          <li>• Monthly payouts via Stripe</li>
                          <li>• Minimum payout: $50</li>
                        </ul>
                      </div>
                      
                      <div>
                        <h3 className="text-white font-semibold mb-3">📊 Your Score</h3>
                        <div className="flex items-center space-x-3 mb-2">
                          <div className="text-3xl font-bold text-green-400">
                            {monetizationData.eligibilityScore.toFixed(1)}
                          </div>
                          <div className="text-gray-400">/100</div>
                        </div>
                        <div className="w-full bg-gray-700 rounded-full h-3">
                          <div 
                            className="bg-gradient-to-r from-green-500 to-emerald-500 h-3 rounded-full transition-all duration-1000"
                            style={{ width: `${monetizationData.eligibilityScore}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                    
                    <button 
                      onClick={() => setShowJoinModal(true)}
                      className="w-full py-4 bg-gradient-to-r from-green-600 to-emerald-600 text-white font-bold rounded-full hover:from-green-700 hover:to-emerald-700 transition-all duration-200 flex items-center justify-center space-x-2 text-lg"
                    >
                      <DollarSign size={24} />
                      <span>Join Partner Program</span>
                    </button>
                  </div>
                )}

                {/* Program Status */}
                {monetizationData.partnerStatus === 'pending' && (
                  <div className="bg-gradient-to-r from-yellow-900/30 to-orange-900/30 rounded-xl p-6 border border-yellow-500/30">
                    <div className="flex items-center space-x-2 mb-4">
                      <Clock className="text-yellow-400" size={24} />
                      <h2 className="text-xl font-bold text-white">⏱️ Application Under Review</h2>
                    </div>
                    <p className="text-gray-300 mb-4">
                      Your application is being reviewed. Complete your Stripe onboarding to speed up the process.
                    </p>
                    <button className="px-6 py-3 bg-yellow-600 text-white rounded-full hover:bg-yellow-700 transition-colors">
                      Complete Stripe Setup
                    </button>
                  </div>
                )}

                {/* Active Partner Dashboard */}
                {monetizationData.partnerStatus === 'active' && (
                  <>
                    {/* Payment History */}
                    <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                      <div className="flex items-center space-x-2 mb-6">
                        <CreditCard className="text-blue-400" size={24} />
                        <h2 className="text-xl font-bold text-white">💳 Payment History</h2>
                      </div>
                      
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="border-b border-gray-700">
                            <tr className="text-left">
                              <th className="pb-3 text-gray-300 font-medium">Month</th>
                              <th className="pb-3 text-gray-300 font-medium">Amount</th>
                              <th className="pb-3 text-gray-300 font-medium">Views</th>
                              <th className="pb-3 text-gray-300 font-medium">Status</th>
                              <th className="pb-3 text-gray-300 font-medium">Paid Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            {monetizationData.monthlyPayouts.map((payout: any, index: number) => (
                              <tr key={index} className="border-t border-gray-700">
                                <td className="py-4 text-white">
                                  {new Date(payout.month).toLocaleDateString('en-US', { 
                                    year: 'numeric', 
                                    month: 'long' 
                                  })}
                                </td>
                                <td className="py-4 text-white font-bold">
                                  {formatCurrency(payout.amount)}
                                </td>
                                <td className="py-4 text-gray-300">
                                  {formatNumber(payout.viewsCount)}
                                </td>
                                <td className="py-4">
                                  <div className="flex items-center space-x-2">
                                    {getStatusIcon(payout.status)}
                                    <span className={`text-sm font-medium capitalize ${getStatusColor(payout.status)}`}>
                                      {payout.status}
                                    </span>
                                  </div>
                                </td>
                                <td className="py-4 text-gray-400">
                                  {payout.paidAt ? new Date(payout.paidAt).toLocaleDateString() : '-'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Program Benefits */}
                    <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                      <div className="flex items-center space-x-2 mb-6">
                        <Award className="text-purple-400" size={24} />
                        <h2 className="text-xl font-bold text-white">🏆 Partner Benefits</h2>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <h3 className="text-white font-medium mb-3">💰 Revenue Streams</h3>
                          <ul className="text-gray-300 text-sm space-y-2">
                            <li className="flex items-center space-x-2">
                              <span className="w-2 h-2 bg-green-400 rounded-full"></span>
                              <span>5% share of ad revenue from your content</span>
                            </li>
                            <li className="flex items-center space-x-2">
                              <span className="w-2 h-2 bg-blue-400 rounded-full"></span>
                              <span>Performance bonuses for viral content</span>
                            </li>
                            <li className="flex items-center space-x-2">
                              <span className="w-2 h-2 bg-purple-400 rounded-full"></span>
                              <span>Brand collaboration opportunities</span>
                            </li>
                          </ul>
                        </div>
                        
                        <div>
                          <h3 className="text-white font-medium mb-3">🎯 Exclusive Features</h3>
                          <ul className="text-gray-300 text-sm space-y-2">
                            <li className="flex items-center space-x-2">
                              <span className="w-2 h-2 bg-yellow-400 rounded-full"></span>
                              <span>Priority in trending algorithms</span>
                            </li>
                            <li className="flex items-center space-x-2">
                              <span className="w-2 h-2 bg-pink-400 rounded-full"></span>
                              <span>Advanced analytics and insights</span>
                            </li>
                            <li className="flex items-center space-x-2">
                              <span className="w-2 h-2 bg-cyan-400 rounded-full"></span>
                              <span>Direct brand partnership matching</span>
                            </li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* Eligibility Requirements (for non-partners) */}
                {monetizationData.partnerStatus === 'eligible' && (
                  <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                    <div className="flex items-center space-x-2 mb-6">
                      <Target className="text-blue-400" size={24} />
                      <h2 className="text-xl font-bold text-white">📋 Program Requirements</h2>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        {[
                          { 
                            requirement: `${monetizationData.eligibilityRequirements.minimumFollowers.toLocaleString()} followers minimum`,
                            met: true,
                            icon: '👥'
                          },
                          { 
                            requirement: `${monetizationData.eligibilityRequirements.minimumMonthlyViews.toLocaleString()} monthly views`,
                            met: true,
                            icon: '👀'
                          },
                          { 
                            requirement: `${(monetizationData.eligibilityRequirements.minimumEngagementRate * 100).toFixed(1)}% engagement rate`,
                            met: true,
                            icon: '📈'
                          },
                          { 
                            requirement: 'Consistent content uploads',
                            met: true,
                            icon: '📅'
                          }
                        ].map((req, index) => (
                          <div key={index} className="flex items-center space-x-3 p-3 bg-gray-800/30 rounded-lg">
                            <span className="text-xl">{req.icon}</span>
                            <span className="text-gray-300 flex-1">{req.requirement}</span>
                            {req.met ? (
                              <CheckCircle className="text-green-400" size={20} />
                            ) : (
                              <X className="text-red-400" size={20} />
                            )}
                          </div>
                        ))}
                      </div>
                      
                      <div className="space-y-4">
                        <div className="text-center">
                          <h3 className="text-white font-medium mb-3">Your Eligibility Score</h3>
                          <div className="relative">
                            <div className="text-4xl font-bold text-green-400 mb-2">
                              {monetizationData.eligibilityScore.toFixed(1)}
                            </div>
                            <div className="text-gray-400 text-sm mb-4">/100 points</div>
                            <div className="w-full bg-gray-700 rounded-full h-4">
                              <div 
                                className="bg-gradient-to-r from-green-500 to-emerald-500 h-4 rounded-full transition-all duration-1000"
                                style={{ width: `${monetizationData.eligibilityScore}%` }}
                              ></div>
                            </div>
                            <div className="mt-2 text-green-400 text-sm font-medium">
                              ✅ Exceeds minimum score (60.0)
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-12">
                <DollarSign size={64} className="text-gray-600 mx-auto mb-4" />
                <h2 className="text-xl text-gray-400 mb-2">Monetization not available</h2>
                <p className="text-gray-500">Complete your profile to check eligibility</p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Join Program Modal */}
      {showJoinModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-2xl w-full max-w-lg">
            <div className="p-6">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center space-x-2">
                <DollarSign className="text-green-400" size={28} />
                <span>🎉 Join the Partner Program</span>
              </h2>
              
              <div className="space-y-4 mb-6">
                <div className="bg-gradient-to-r from-green-900/30 to-emerald-900/30 border border-green-500/30 rounded-xl p-4">
                  <h3 className="text-green-400 font-semibold mb-2">💰 How it works:</h3>
                  <ul className="text-gray-300 text-sm space-y-1">
                    <li>• Earn 5% of ad revenue from your content</li>
                    <li>• Monthly payouts on the 15th of each month</li>
                    <li>• Secure payments via Stripe Connect</li>
                    <li>• Minimum payout threshold: $50</li>
                  </ul>
                </div>
                
                <div className="bg-gray-800/30 rounded-xl p-4">
                  <h3 className="text-white font-medium mb-2">📋 Next steps:</h3>
                  <ol className="text-gray-300 text-sm space-y-1">
                    <li>1. Accept the Partner Program terms</li>
                    <li>2. Complete Stripe Connect onboarding</li>
                    <li>3. Start earning from your content!</li>
                  </ol>
                </div>
              </div>
              
              <div className="flex items-center space-x-3">
                <button 
                  onClick={() => setShowJoinModal(false)}
                  className="flex-1 py-3 bg-gray-700 text-white rounded-xl hover:bg-gray-600 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleJoinProgram}
                  disabled={joiningProgram}
                  className="flex-1 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white font-semibold rounded-xl hover:from-green-700 hover:to-emerald-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                >
                  {joiningProgram ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  ) : (
                    <>
                      <CreditCard size={18} />
                      <span>Accept & Continue</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Project Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-2xl w-full max-w-md">
            <div className="p-6">
              <h2 className="text-xl font-bold text-white mb-4 flex items-center space-x-2">
                <Plus className="text-purple-400" size={24} />
                <span>Create New Collaboration</span>
              </h2>
              <form onSubmit={handleCreateProject} className="space-y-4">
                <div>
                  <label htmlFor="title" className="block text-sm font-medium text-gray-300 mb-2">
                    Project Title *
                  </label>
                  <input
                    type="text"
                    id="title"
                    value={newProject.title}
                    onChange={(e) => setNewProject(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="e.g., 'Epic Dance Collaboration'"
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                    required
                    maxLength={100}
                  />
                </div>
                
                <div>
                  <label htmlFor="description" className="block text-sm font-medium text-gray-300 mb-2">
                    Description
                  </label>
                  <textarea
                    id="description"
                    value={newProject.description}
                    onChange={(e) => setNewProject(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Describe your collaboration vision..."
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 resize-none h-24"
                  />
                </div>
                
                <div className="flex items-center space-x-3 pt-4">
                  <button 
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="flex-1 py-3 bg-gray-700 text-white rounded-xl hover:bg-gray-600 transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={!newProject.title.trim()}
                    className="flex-1 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl hover:from-purple-700 hover:to-pink-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Create Project
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Invite User Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-2xl w-full max-w-md">
            <div className="p-6">
              <h2 className="text-xl font-bold text-white mb-4 flex items-center space-x-2">
                <UserPlus className="text-purple-400" size={24} />
                <span>Invite Collaborator</span>
              </h2>
              <div className="space-y-4">
                <div>
                  <label htmlFor="userId" className="block text-sm font-medium text-gray-300 mb-2">
                    Username *
                  </label>
                  <input
                    type="text"
                    id="userId"
                    value={inviteForm.userId}
                    onChange={(e) => setInviteForm(prev => ({ ...prev, userId: e.target.value }))}
                    placeholder="@username"
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                    required
                  />
                </div>
                
                <div>
                  <label htmlFor="role" className="block text-sm font-medium text-gray-300 mb-2">
                    Role *
                  </label>
                  <select
                    id="role"
                    value={inviteForm.role}
                    onChange={(e) => setInviteForm(prev => ({ ...prev, role: e.target.value }))}
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                    required
                  >
                    <option value="">Select role...</option>
                    <option value="Editor">🎬 Editor</option>
                    <option value="Musician">🎵 Musician</option>
                    <option value="Dancer">💃 Dancer</option>
                    <option value="Artist">🎨 Artist</option>
                    <option value="Cameraman">📹 Cameraman</option>
                    <option value="Voice Actor">🎙️ Voice Actor</option>
                    <option value="Writer">✍️ Writer</option>
                    <option value="Collaborator">🤝 General Collaborator</option>
                  </select>
                </div>
                
                <div className="flex items-center space-x-3 pt-4">
                  <button 
                    onClick={() => setShowInviteModal(null)}
                    className="flex-1 py-3 bg-gray-700 text-white rounded-xl hover:bg-gray-600 transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={() => handleInviteUser(showInviteModal)}
                    disabled={!inviteForm.userId.trim() || !inviteForm.role.trim()}
                    className="flex-1 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl hover:from-purple-700 hover:to-pink-700 transition-all duration-200 flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Send size={16} />
                    <span>Send Invite</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CreatorStudio;