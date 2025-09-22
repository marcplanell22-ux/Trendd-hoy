import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Target, Plus, DollarSign, Eye, MousePointer, Calendar, Zap, Users, Play, Upload, ArrowLeft, Check, X, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Link } from 'react-router-dom';

interface Campaign {
  id: string;
  name: string;
  status: 'draft' | 'active' | 'paused' | 'completed';
  dailyBudget: number;
  spentBudget: number;
  impressions: number;
  clicks: number;
  ctr: number;
  startDate: Date;
  endDate: Date;
  trendTargeting: string[];
}

interface TrendingItem {
  type: 'hashtag' | 'audio' | 'topic' | 'visual';
  value: string;
  trendStrength: number;
  trendDirection: 'emerging' | 'peak' | 'declining';
  platformUsage: number;
  estimatedReach: number;
  costMultiplier: number;
  lifespanEstimate: string;
}

interface DashboardStats {
  totalCampaigns: number;
  activeCampaigns: number;
  totalSpend: number;
  totalImpressions: number;
  totalClicks: number;
  averageCtr: number;
}

const BrandDashboard: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'campaigns' | 'create'>('dashboard');
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [emergingTrends, setEmergingTrends] = useState<TrendingItem[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Campaign creation state
  const [currentStep, setCurrentStep] = useState(1);
  const [newCampaign, setNewCampaign] = useState({
    name: '',
    description: '',
    dailyBudget: 100,
    totalBudget: 1000,
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    selectedTrends: [] as string[]
  });
  const [creative, setCreative] = useState({
    title: '',
    description: '',
    callToAction: 'Learn More',
    destinationUrl: '',
    selectedVideo: null as string | null
  });

  useEffect(() => {
    loadDashboardData();
    loadEmergingTrends();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      // Simular datos de campañas
      const sampleCampaigns: Campaign[] = [
        {
          id: 'camp_1',
          name: 'Summer Tech Launch',
          status: 'active',
          dailyBudget: 500,
          spentBudget: 2340.50,
          impressions: 45670,
          clicks: 1234,
          ctr: 2.7,
          startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          endDate: new Date(Date.now() + 23 * 24 * 60 * 60 * 1000),
          trendTargeting: ['#AI2024', '#TechReview', '#Innovation']
        },
        {
          id: 'camp_2',
          name: 'Fitness Challenge Campaign',
          status: 'paused',
          dailyBudget: 300,
          spentBudget: 1567.80,
          impressions: 28940,
          clicks: 892,
          ctr: 3.1,
          startDate: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
          endDate: new Date(Date.now() + 16 * 24 * 60 * 60 * 1000),
          trendTargeting: ['#Fitness2024', '#HealthGoals']
        }
      ];
      
      setCampaigns(sampleCampaigns);
      
      // Calcular estadísticas
      const totalSpend = sampleCampaigns.reduce((sum, c) => sum + c.spentBudget, 0);
      const totalImpressions = sampleCampaigns.reduce((sum, c) => sum + c.impressions, 0);
      const totalClicks = sampleCampaigns.reduce((sum, c) => sum + c.clicks, 0);
      
      setStats({
        totalCampaigns: sampleCampaigns.length,
        activeCampaigns: sampleCampaigns.filter(c => c.status === 'active').length,
        totalSpend,
        totalImpressions,
        totalClicks,
        averageCtr: totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0
      });
      
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadEmergingTrends = async () => {
    try {
      // Simular tendencias emergentes
      const trends: TrendingItem[] = [
        {
          type: 'hashtag',
          value: '#AI2024',
          trendStrength: 95.2,
          trendDirection: 'emerging',
          platformUsage: 15420,
          estimatedReach: 2500000,
          costMultiplier: 1.8,
          lifespanEstimate: 'weeks'
        },
        {
          type: 'hashtag',
          value: '#TechReview',
          trendStrength: 87.5,
          trendDirection: 'peak',
          platformUsage: 34567,
          estimatedReach: 5600000,
          costMultiplier: 2.2,
          lifespanEstimate: 'days'
        },
        {
          type: 'audio',
          value: 'Viral Beat 2024',
          trendStrength: 78.9,
          trendDirection: 'emerging',
          platformUsage: 8934,
          estimatedReach: 1200000,
          costMultiplier: 1.5,
          lifespanEstimate: 'weeks'
        },
        {
          type: 'topic',
          value: 'Sustainable Living',
          trendStrength: 71.3,
          trendDirection: 'emerging',
          platformUsage: 12789,
          estimatedReach: 1800000,
          costMultiplier: 1.4,
          lifespanEstimate: 'months'
        },
        {
          type: 'hashtag',
          value: '#Fitness2024',
          trendStrength: 82.1,
          trendDirection: 'peak',
          platformUsage: 23456,
          estimatedReach: 3400000,
          costMultiplier: 1.9,
          lifespanEstimate: 'days'
        }
      ];
      
      setEmergingTrends(trends);
    } catch (error) {
      console.error('Error loading trends:', error);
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-green-400 bg-green-400/20';
      case 'paused': return 'text-yellow-400 bg-yellow-400/20';
      case 'completed': return 'text-blue-400 bg-blue-400/20';
      case 'draft': return 'text-gray-400 bg-gray-400/20';
      default: return 'text-gray-400 bg-gray-400/20';
    }
  };

  const getTrendIcon = (direction: string) => {
    switch (direction) {
      case 'emerging': return '🚀';
      case 'peak': return '🔥';
      case 'declining': return '📉';
      default: return '📊';
    }
  };

  const getTrendColor = (direction: string) => {
    switch (direction) {
      case 'emerging': return 'border-green-400/50 bg-green-400/10 text-green-400';
      case 'peak': return 'border-yellow-400/50 bg-yellow-400/10 text-yellow-400';
      case 'declining': return 'border-red-400/50 bg-red-400/10 text-red-400';
      default: return 'border-gray-400/50 bg-gray-400/10 text-gray-400';
    }
  };

  const handleTrendSelect = (trendValue: string) => {
    setNewCampaign(prev => ({
      ...prev,
      selectedTrends: prev.selectedTrends.includes(trendValue)
        ? prev.selectedTrends.filter(t => t !== trendValue)
        : [...prev.selectedTrends, trendValue]
    }));
  };

  const handleCreateCampaign = () => {
    // Simular creación de campaña
    const campaign: Campaign = {
      id: `camp_${Date.now()}`,
      name: newCampaign.name,
      status: 'draft',
      dailyBudget: newCampaign.dailyBudget,
      spentBudget: 0,
      impressions: 0,
      clicks: 0,
      ctr: 0,
      startDate: new Date(newCampaign.startDate),
      endDate: new Date(newCampaign.endDate),
      trendTargeting: newCampaign.selectedTrends
    };
    
    setCampaigns(prev => [campaign, ...prev]);
    
    // Reset form
    setNewCampaign({
      name: '',
      description: '',
      dailyBudget: 100,
      totalBudget: 1000,
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      selectedTrends: []
    });
    setCreative({
      title: '',
      description: '',
      callToAction: 'Learn More',
      destinationUrl: '',
      selectedVideo: null
    });
    setCurrentStep(1);
    setActiveTab('campaigns');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading Brand Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <div className="sticky top-16 bg-black/90 backdrop-blur-lg border-b border-gray-800 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Target className="text-purple-400" size={32} />
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent mb-1">
                  Trend Marketplace
                </h1>
                <p className="text-gray-400">🎯 Catch culture as it's born, not after it's mainstream</p>
                <p className="text-xs text-purple-400">Autoservicio completo para marcas de todos los tamaños</p>
              </div>
            </div>
            
            <button 
              onClick={() => setActiveTab('create')}
              className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full hover:from-purple-700 hover:to-pink-700 transition-all duration-200"
            >
              <Plus size={20} />
              <span>Create Campaign</span>
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center space-x-1 mt-6">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: BarChart3, description: 'Performance overview' },
              { id: 'campaigns', label: 'Campaigns', icon: Target, description: 'Manage campaigns' },
              { id: 'create', label: 'Create', icon: Plus, description: 'Campaign wizard' }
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
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* DASHBOARD TAB */}
        {activeTab === 'dashboard' && stats && (
          <div className="space-y-6">
            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                <div className="flex items-center justify-between mb-4">
                  <DollarSign className="text-green-400" size={24} />
                  <div className="text-sm text-green-400 bg-green-400/20 px-2 py-1 rounded-full">
                    Active
                  </div>
                </div>
                <div className="text-3xl font-bold text-white mb-1">
                  {formatCurrency(stats.totalSpend)}
                </div>
                <div className="text-gray-400 text-sm">Total Spend</div>
              </div>

              <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                <div className="flex items-center justify-between mb-4">
                  <Eye className="text-blue-400" size={24} />
                  <div className="text-sm text-blue-400 bg-blue-400/20 px-2 py-1 rounded-full">
                    +12.5%
                  </div>
                </div>
                <div className="text-3xl font-bold text-white mb-1">
                  {formatNumber(stats.totalImpressions)}
                </div>
                <div className="text-gray-400 text-sm">Impressions</div>
              </div>

              <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                <div className="flex items-center justify-between mb-4">
                  <MousePointer className="text-purple-400" size={24} />
                  <div className="text-sm text-purple-400 bg-purple-400/20 px-2 py-1 rounded-full">
                    +8.2%
                  </div>
                </div>
                <div className="text-3xl font-bold text-white mb-1">
                  {formatNumber(stats.totalClicks)}
                </div>
                <div className="text-gray-400 text-sm">Clicks</div>
              </div>

              <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                <div className="flex items-center justify-between mb-4">
                  <Target className="text-yellow-400" size={24} />
                  <div className="text-sm text-yellow-400 bg-yellow-400/20 px-2 py-1 rounded-full">
                    Industry avg: 1.2%
                  </div>
                </div>
                <div className="text-3xl font-bold text-white mb-1">
                  {stats.averageCtr.toFixed(1)}%
                </div>
                <div className="text-gray-400 text-sm">Click-through Rate</div>
              </div>
            </div>

            {/* Campaign Performance Table */}
            <div className="bg-gray-900/50 rounded-xl border border-gray-700">
              <div className="p-6 border-b border-gray-700">
                <h2 className="text-xl font-bold text-white flex items-center space-x-2">
                  <BarChart3 className="text-purple-400" size={24} />
                  <span>Campaign Performance</span>
                </h2>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-800/50">
                    <tr className="text-left">
                      <th className="p-4 text-gray-300 font-medium">Campaign</th>
                      <th className="p-4 text-gray-300 font-medium">Status</th>
                      <th className="p-4 text-gray-300 font-medium">Budget</th>
                      <th className="p-4 text-gray-300 font-medium">Spent</th>
                      <th className="p-4 text-gray-300 font-medium">Impressions</th>
                      <th className="p-4 text-gray-300 font-medium">CTR</th>
                      <th className="p-4 text-gray-300 font-medium">Trends</th>
                    </tr>
                  </thead>
                  <tbody>
                    {campaigns.map((campaign) => (
                      <tr key={campaign.id} className="border-t border-gray-700 hover:bg-gray-800/30">
                        <td className="p-4">
                          <div>
                            <h3 className="text-white font-medium">{campaign.name}</h3>
                            <p className="text-gray-400 text-sm">
                              {campaign.startDate.toLocaleDateString()} - {campaign.endDate.toLocaleDateString()}
                            </p>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className={`px-3 py-1 rounded-full text-sm font-medium capitalize ${getStatusColor(campaign.status)}`}>
                            {campaign.status}
                          </span>
                        </td>
                        <td className="p-4 text-white">{formatCurrency(campaign.dailyBudget)}/day</td>
                        <td className="p-4 text-white">{formatCurrency(campaign.spentBudget)}</td>
                        <td className="p-4 text-white">{formatNumber(campaign.impressions)}</td>
                        <td className="p-4">
                          <span className={`font-medium ${
                            campaign.ctr > 2 ? 'text-green-400' : 
                            campaign.ctr > 1 ? 'text-yellow-400' : 'text-red-400'
                          }`}>
                            {campaign.ctr.toFixed(1)}%
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex flex-wrap gap-1">
                            {campaign.trendTargeting.slice(0, 2).map((trend) => (
                              <span key={trend} className="text-xs text-purple-400 bg-purple-400/20 px-2 py-1 rounded-full">
                                {trend}
                              </span>
                            ))}
                            {campaign.trendTargeting.length > 2 && (
                              <span className="text-xs text-gray-400">+{campaign.trendTargeting.length - 2}</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Emerging Trends Preview */}
            <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-white flex items-center space-x-2">
                  <Zap className="text-yellow-400" size={24} />
                  <span>🚀 Emerging Trends (Next 24h)</span>
                </h2>
                <button 
                  onClick={() => setActiveTab('create')}
                  className="text-purple-400 hover:text-purple-300 transition-colors text-sm"
                >
                  Target these trends →
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {emergingTrends.slice(0, 6).map((trend, index) => (
                  <div key={index} className={`p-4 rounded-lg border transition-all hover:scale-105 cursor-pointer ${getTrendColor(trend.trendDirection)}`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold">
                        {getTrendIcon(trend.trendDirection)} {trend.value}
                      </span>
                      <span className="text-sm font-bold">
                        {trend.trendStrength.toFixed(0)}%
                      </span>
                    </div>
                    
                    <div className="text-xs space-y-1">
                      <div>Est. reach: {formatNumber(trend.estimatedReach)}</div>
                      <div>Cost: {trend.costMultiplier.toFixed(1)}x multiplier</div>
                      <div className="text-gray-400">Lifespan: {trend.lifespanEstimate}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* CAMPAIGNS TAB */}
        {activeTab === 'campaigns' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-white">Your Campaigns</h2>
              <button 
                onClick={() => setActiveTab('create')}
                className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full hover:from-purple-700 hover:to-pink-700 transition-all duration-200"
              >
                <Plus size={18} />
                <span>New Campaign</span>
              </button>
            </div>

            {campaigns.length === 0 ? (
              <div className="text-center py-12">
                <Target size={64} className="text-gray-600 mx-auto mb-4" />
                <h3 className="text-xl text-gray-400 mb-2">No campaigns yet</h3>
                <p className="text-gray-500 mb-6">Start your first trend-targeted campaign today</p>
                <button 
                  onClick={() => setActiveTab('create')}
                  className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full hover:from-purple-700 hover:to-pink-700 transition-all duration-200"
                >
                  Create First Campaign
                </button>
              </div>
            ) : (
              <div className="grid gap-6">
                {campaigns.map((campaign) => (
                  <div key={campaign.id} className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="text-xl font-bold text-white">{campaign.name}</h3>
                          <span className={`px-3 py-1 rounded-full text-sm font-medium capitalize ${getStatusColor(campaign.status)}`}>
                            {campaign.status}
                          </span>
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                          <div>
                            <div className="text-gray-400 text-sm">Daily Budget</div>
                            <div className="text-white font-bold">{formatCurrency(campaign.dailyBudget)}</div>
                          </div>
                          <div>
                            <div className="text-gray-400 text-sm">Spent</div>
                            <div className="text-white font-bold">{formatCurrency(campaign.spentBudget)}</div>
                          </div>
                          <div>
                            <div className="text-gray-400 text-sm">Impressions</div>
                            <div className="text-white font-bold">{formatNumber(campaign.impressions)}</div>
                          </div>
                          <div>
                            <div className="text-gray-400 text-sm">CTR</div>
                            <div className={`font-bold ${
                              campaign.ctr > 2 ? 'text-green-400' : 
                              campaign.ctr > 1 ? 'text-yellow-400' : 'text-red-400'
                            }`}>
                              {campaign.ctr.toFixed(1)}%
                            </div>
                          </div>
                        </div>

                        {/* Trend Targeting */}
                        <div>
                          <h4 className="text-gray-300 font-medium mb-2">🎯 Trend Targeting</h4>
                          <div className="flex flex-wrap gap-2">
                            {campaign.trendTargeting.map((trend) => (
                              <span key={trend} className="text-purple-400 bg-purple-400/20 px-3 py-1 rounded-full text-sm border border-purple-400/30">
                                {trend}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* CREATE CAMPAIGN TAB */}
        {activeTab === 'create' && (
          <div className="max-w-2xl mx-auto">
            {/* Progress Indicator */}
            <div className="flex items-center justify-center mb-8">
              <div className="flex items-center space-x-4">
                {[1, 2, 3].map((step) => (
                  <React.Fragment key={step}>
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                      currentStep >= step 
                        ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white' 
                        : 'bg-gray-700 text-gray-400'
                    }`}>
                      {step}
                    </div>
                    {step < 3 && (
                      <div className={`w-12 h-1 rounded ${
                        currentStep > step ? 'bg-gradient-to-r from-purple-600 to-pink-600' : 'bg-gray-700'
                      }`}></div>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Step Content */}
            <div className="bg-gray-900/50 rounded-xl p-8 border border-gray-700">
              {/* Step 1: Define Campaign */}
              {currentStep === 1 && (
                <div className="space-y-6">
                  <div className="text-center mb-6">
                    <Target className="text-purple-400 mx-auto mb-4" size={48} />
                    <h2 className="text-2xl font-bold text-white mb-2">Define Your Campaign</h2>
                    <p className="text-gray-400">Set up the basics for your trend-targeted campaign</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label htmlFor="name" className="block text-sm font-medium text-gray-300 mb-2">
                        Campaign Name *
                      </label>
                      <input
                        type="text"
                        id="name"
                        value={newCampaign.name}
                        onChange={(e) => setNewCampaign(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="e.g., Summer Product Launch"
                        className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="dailyBudget" className="block text-sm font-medium text-gray-300 mb-2">
                        Daily Budget *
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">$</span>
                        <input
                          type="number"
                          id="dailyBudget"
                          value={newCampaign.dailyBudget}
                          onChange={(e) => setNewCampaign(prev => ({ ...prev, dailyBudget: Number(e.target.value) }))}
                          placeholder="100"
                          min="10"
                          className="w-full pl-8 pr-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="startDate" className="block text-sm font-medium text-gray-300 mb-2">
                        Start Date *
                      </label>
                      <input
                        type="date"
                        id="startDate"
                        value={newCampaign.startDate}
                        onChange={(e) => setNewCampaign(prev => ({ ...prev, startDate: e.target.value }))}
                        className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white focus:outline-none focus:border-purple-500"
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="endDate" className="block text-sm font-medium text-gray-300 mb-2">
                        End Date *
                      </label>
                      <input
                        type="date"
                        id="endDate"
                        value={newCampaign.endDate}
                        onChange={(e) => setNewCampaign(prev => ({ ...prev, endDate: e.target.value }))}
                        className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white focus:outline-none focus:border-purple-500"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="description" className="block text-sm font-medium text-gray-300 mb-2">
                      Description
                    </label>
                    <textarea
                      id="description"
                      value={newCampaign.description}
                      onChange={(e) => setNewCampaign(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Describe your campaign goals and target audience..."
                      className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 resize-none h-24"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button 
                      onClick={() => setCurrentStep(2)}
                      disabled={!newCampaign.name.trim()}
                      className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full hover:from-purple-700 hover:to-pink-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Next: Upload Creative
                    </button>
                  </div>
                </div>
              )}

              {/* Step 2: Upload Creative */}
              {currentStep === 2 && (
                <div className="space-y-6">
                  <div className="text-center mb-6">
                    <Upload className="text-pink-400 mx-auto mb-4" size={48} />
                    <h2 className="text-2xl font-bold text-white mb-2">Upload Your Creative</h2>
                    <p className="text-gray-400">Add the video that will represent your brand</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label htmlFor="title" className="block text-sm font-medium text-gray-300 mb-2">
                        Creative Title *
                      </label>
                      <input
                        type="text"
                        id="title"
                        value={creative.title}
                        onChange={(e) => setCreative(prev => ({ ...prev, title: e.target.value }))}
                        placeholder="e.g., Product Demo Video"
                        className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="callToAction" className="block text-sm font-medium text-gray-300 mb-2">
                        Call to Action *
                      </label>
                      <select
                        id="callToAction"
                        value={creative.callToAction}
                        onChange={(e) => setCreative(prev => ({ ...prev, callToAction: e.target.value }))}
                        className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white focus:outline-none focus:border-purple-500"
                      >
                        <option value="Learn More">Learn More</option>
                        <option value="Shop Now">Shop Now</option>
                        <option value="Download">Download</option>
                        <option value="Sign Up">Sign Up</option>
                        <option value="Get Started">Get Started</option>
                        <option value="Watch Video">Watch Video</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="destinationUrl" className="block text-sm font-medium text-gray-300 mb-2">
                      Destination URL *
                    </label>
                    <input
                      type="url"
                      id="destinationUrl"
                      value={creative.destinationUrl}
                      onChange={(e) => setCreative(prev => ({ ...prev, destinationUrl: e.target.value }))}
                      placeholder="https://your-website.com/landing-page"
                      className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="description" className="block text-sm font-medium text-gray-300 mb-2">
                      Creative Description
                    </label>
                    <textarea
                      id="description"
                      value={creative.description}
                      onChange={(e) => setCreative(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Describe your creative concept..."
                      className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 resize-none h-24"
                    />
                  </div>

                  {/* Video Upload Simulation */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Video Creative *
                    </label>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      {[
                        'https://images.pexels.com/photos/3861969/pexels-photo-3861969.jpeg?w=800',
                        'https://images.pexels.com/photos/1190297/pexels-photo-1190297.jpeg?w=800',
                        'https://images.pexels.com/photos/416778/pexels-photo-416778.jpeg?w=800'
                      ].map((video, index) => (
                        <button
                          key={index}
                          onClick={() => setCreative(prev => ({ ...prev, selectedVideo: video }))}
                          className={`relative aspect-video rounded-xl overflow-hidden border-2 transition-all ${
                            creative.selectedVideo === video 
                              ? 'border-purple-500 scale-105' 
                              : 'border-gray-600 hover:border-gray-500'
                          }`}
                        >
                          <img src={video} alt={`Sample ${index + 1}`} className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                            <Play size={24} className="text-white" />
                          </div>
                          {creative.selectedVideo === video && (
                            <div className="absolute top-2 right-2 bg-purple-500 rounded-full p-1">
                              <Check size={16} className="text-white" />
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center space-x-4">
                    <button 
                      onClick={() => setCurrentStep(1)}
                      className="flex-1 py-3 bg-gray-700 text-white rounded-xl hover:bg-gray-600 transition-colors"
                    >
                      Back
                    </button>
                    <button 
                      onClick={() => setCurrentStep(3)}
                      disabled={!creative.title.trim() || !creative.destinationUrl.trim() || !creative.selectedVideo}
                      className="flex-1 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-xl hover:from-purple-700 hover:to-pink-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Next: Trend Targeting
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3: Trend Targeting (VENTAJA COMPETITIVA) */}
              {currentStep === 3 && (
                <div className="space-y-6">
                  <div className="text-center mb-6">
                    <Zap className="text-yellow-400 mx-auto mb-4" size={48} />
                    <h2 className="text-2xl font-bold text-white mb-2">🚀 Trend Targeting</h2>
                    <p className="text-gray-400">Our secret weapon: Target emerging trends before they go mainstream</p>
                    <div className="mt-2 text-sm text-purple-400 bg-purple-400/20 px-4 py-2 rounded-full inline-block">
                      🎯 This is what makes us different from Facebook & Google Ads
                    </div>
                  </div>

                  <div className="bg-gradient-to-r from-yellow-900/20 to-orange-900/20 border border-yellow-500/30 rounded-xl p-6 mb-6">
                    <div className="flex items-center space-x-2 mb-3">
                      <AlertCircle className="text-yellow-400" size={20} />
                      <h3 className="text-yellow-400 font-bold">How Trend Targeting Works</h3>
                    </div>
                    <ul className="text-gray-300 text-sm space-y-1">
                      <li>• We analyze real-time data to find trends before they explode</li>
                      <li>• Your ads appear to users engaging with these emerging trends</li>
                      <li>• You reach audiences at the perfect moment - when they're most receptive</li>
                      <li>• Much more effective than traditional demographic targeting</li>
                    </ul>
                  </div>

                  {emergingTrends.length > 0 && (
                    <div>
                      <h3 className="text-white font-bold mb-4 flex items-center space-x-2">
                        <span>🔥</span>
                        <span>Select Emerging Trends (Next 24h)</span>
                        <span className="text-sm text-green-400 bg-green-400/20 px-2 py-1 rounded-full">
                          {newCampaign.selectedTrends.length} selected
                        </span>
                      </h3>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                        {emergingTrends.map((trend, index) => {
                          const isSelected = newCampaign.selectedTrends.includes(trend.value);
                          return (
                            <button
                              key={index}
                              onClick={() => handleTrendSelect(trend.value)}
                              className={`p-4 rounded-lg border transition-all duration-200 text-left ${
                                isSelected 
                                  ? 'border-purple-500 bg-purple-500/20 scale-105' 
                                  : `border-gray-600 hover:border-gray-500 ${getTrendColor(trend.trendDirection)}`
                              }`}
                            >
                              <div className="flex items-center justify-between mb-2">
                                <span className="font-bold flex items-center space-x-1">
                                  <span>{getTrendIcon(trend.trendDirection)}</span>
                                  <span>{trend.value}</span>
                                </span>
                                <div className="flex items-center space-x-2">
                                  <span className="text-sm font-bold">
                                    {trend.trendStrength.toFixed(0)}%
                                  </span>
                                  {isSelected && (
                                    <Check size={18} className="text-purple-400" />
                                  )}
                                </div>
                              </div>
                              
                              <div className="text-xs space-y-1">
                                <div>Est. reach: {formatNumber(trend.estimatedReach)}</div>
                                <div>Platform usage: {formatNumber(trend.platformUsage)}</div>
                                <div>Cost: {trend.costMultiplier.toFixed(1)}x multiplier</div>
                                <div className="text-gray-400">Lifespan: {trend.lifespanEstimate}</div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Selected Trends Summary */}
                  {newCampaign.selectedTrends.length > 0 && (
                    <div className="bg-gradient-to-r from-purple-900/30 to-pink-900/30 border border-purple-500/40 rounded-xl p-6">
                      <h4 className="text-purple-400 font-medium mb-4 flex items-center space-x-2">
                        <Target size={20} />
                        <span>🎯 Tu Estrategia de Trend Targeting:</span>
                      </h4>
                      <div className="flex flex-wrap gap-2 mb-3">
                        {newCampaign.selectedTrends.map((trend) => (
                          <div key={trend} className="flex items-center space-x-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white px-4 py-2 rounded-full text-sm font-medium">
                            <span>{trend}</span>
                            <button 
                              onClick={() => handleTrendSelect(trend)}
                              className="hover:bg-white/20 rounded-full p-0.5 transition-colors"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                      
                      <div className="text-sm text-gray-300">
                        🚀 <strong>Reach estimado total:</strong> {formatNumber(
                          emergingTrends
                            .filter(t => newCampaign.selectedTrends.includes(t.value))
                            .reduce((sum, t) => sum + t.estimatedReach, 0)
                        )} users
                        <div className="text-xs text-purple-400 mt-2">
                          📈 Costo promedio: {(
                            emergingTrends
                              .filter(t => newCampaign.selectedTrends.includes(t.value))
                              .reduce((sum, t) => sum + t.costMultiplier, 0) / Math.max(newCampaign.selectedTrends.length, 1)
                          ).toFixed(1)}x multiplier
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center space-x-4">
                    <button 
                      onClick={() => setCurrentStep(2)}
                      className="flex-1 py-3 bg-gray-700 text-white rounded-xl hover:bg-gray-600 transition-colors"
                    >
                      Back
                    </button>
                    <button 
                      onClick={handleCreateCampaign}
                      disabled={newCampaign.selectedTrends.length === 0}
                      className="flex-1 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-xl hover:from-purple-700 hover:to-pink-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                    >
                      <Target size={20} />
                      <span>Launch Campaign</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BrandDashboard;