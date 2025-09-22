import React from 'react';
import { TrendingUp, Eye, Heart, Share, Users, ArrowUp, ArrowDown } from 'lucide-react';

interface MetricCardProps {
  label: string;
  value: number;
  change: number;
  icon: React.ComponentType<any>;
  color: 'blue' | 'red' | 'green' | 'purple';
}

const MetricCard: React.FC<MetricCardProps> = ({ label, value, change, icon: Icon, color }) => {
  const isPositive = change >= 0;
  
  const colorClasses = {
    blue: 'text-blue-400',
    red: 'text-red-400', 
    green: 'text-green-400',
    purple: 'text-purple-400'
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  return (
    <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700 hover:border-gray-600 transition-all duration-200 hover:scale-[1.02]">
      <div className="flex items-center justify-between mb-4">
        <Icon className={colorClasses[color]} size={24} />
        <div className={`flex items-center space-x-1 text-sm font-medium px-2 py-1 rounded-full ${
          isPositive 
            ? 'text-green-400 bg-green-400/20' 
            : 'text-red-400 bg-red-400/20'
        }`}>
          {isPositive ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
          <span>{isPositive ? '+' : ''}{Math.abs(change).toFixed(1)}%</span>
        </div>
      </div>
      
      <div className="text-3xl font-bold text-white mb-2">
        {formatNumber(value)}
      </div>
      
      <div className="text-gray-400 text-sm">
        {label}
      </div>
      
      <div className="mt-3 text-xs text-gray-500">
        vs previous period
      </div>
    </div>
  );
};

interface AnalyticsSummaryProps {
  summary: any;
  period: '7d' | '30d';
  onContentSelect: (contentId: string) => void;
}

const AnalyticsSummary: React.FC<AnalyticsSummaryProps> = ({ summary, period, onContentSelect }) => {
  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  return (
    <div className="space-y-6">
      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Total Views"
          value={summary.overview.totalViews}
          change={summary.overview.growthRate}
          icon={Eye}
          color="blue"
        />
        <MetricCard
          label="Total Likes"
          value={summary.overview.totalLikes}
          change={summary.overview.growthRate * 1.2}
          icon={Heart}
          color="red"
        />
        <MetricCard
          label="Total Shares"
          value={summary.overview.totalShares}
          change={summary.overview.growthRate * 0.8}
          icon={Share}
          color="green"
        />
        <MetricCard
          label="New Followers"
          value={summary.overview.totalFollowers}
          change={summary.overview.growthRate * 1.5}
          icon={Users}
          color="purple"
        />
      </div>

      {/* Performance Leaderboard */}
      <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
        <div className="flex items-center space-x-2 mb-6">
          <TrendingUp className="text-yellow-400" size={24} />
          <h2 className="text-xl font-bold text-white">🏆 Performance Leaderboard</h2>
          <div className="text-sm text-gray-400 ml-auto">
            Click to analyze in detail
          </div>
        </div>
        
        <div className="grid gap-4">
          {summary.topPerformingContent.slice(0, 5).map((content: any, index: number) => (
            <div 
              key={content.contentId}
              onClick={() => onContentSelect(content.contentId)}
              className="flex items-center space-x-4 p-4 bg-gradient-to-r from-gray-800/50 to-gray-800/30 rounded-lg hover:from-gray-800/70 hover:to-gray-800/50 cursor-pointer transition-all duration-200 hover:scale-[1.01] border border-gray-700/50 hover:border-gray-600"
            >
              {/* Rank Badge */}
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-white font-bold text-lg ${
                index === 0 ? 'bg-gradient-to-br from-yellow-500 to-orange-500' :
                index === 1 ? 'bg-gradient-to-br from-gray-400 to-gray-500' :
                index === 2 ? 'bg-gradient-to-br from-orange-600 to-yellow-700' :
                'bg-gradient-to-br from-purple-600 to-pink-600'
              }`}>
                #{index + 1}
              </div>
              
              <div className="flex-1">
                <h3 className="text-white font-medium mb-2">Content Analysis #{index + 1}</h3>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div className="flex items-center space-x-1 text-blue-400">
                    <Eye size={14} />
                    <span>{formatNumber(content.retention.totalViews)}</span>
                  </div>
                  <div className="flex items-center space-x-1 text-green-400">
                    <span>⏱</span>
                    <span>{content.retention.averageWatchTime.toFixed(1)}s</span>
                  </div>
                  <div className="flex items-center space-x-1 text-purple-400">
                    <span>🎯</span>
                    <span>{content.retention.completionRate.toFixed(1)}%</span>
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

      {/* Quick Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
            <span>📊</span>
            <span>Audience Behavior</span>
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-gray-300">Average Session Time</span>
              <span className="text-white font-bold">
                {summary.audienceInsights.averageSessionTime.toFixed(1)} min
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-300">Peak Activity</span>
              <span className="text-purple-400 font-bold">
                {summary.audienceInsights.peakActivityHours[0]}:00 - {summary.audienceInsights.peakActivityHours[summary.audienceInsights.peakActivityHours.length - 1]}:00
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-300">Retention Trend</span>
              <div className="flex items-center space-x-1">
                <TrendingUp size={16} className="text-green-400" />
                <span className="text-green-400 font-bold">
                  +{summary.audienceInsights.retentionTrends[summary.audienceInsights.retentionTrends.length - 1]}%
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
            <span>🎯</span>
            <span>Quick Wins</span>
          </h3>
          <div className="space-y-3">
            {summary.recommendations.contentOptimizations.slice(0, 3).map((tip: string, index: number) => (
              <div key={index} className="flex items-start space-x-2 text-sm">
                <span className="text-yellow-400 flex-shrink-0 mt-0.5">💡</span>
                <span className="text-gray-300">{tip}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsSummary;