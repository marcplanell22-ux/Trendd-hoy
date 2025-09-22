import React from 'react';
import { Eye, Target, Zap, TrendingUp, BarChart3, AlertCircle, Clock } from 'lucide-react';

interface ContentAnalyticsDetailProps {
  analytics: any;
  onBack: () => void;
}

const ContentAnalyticsDetail: React.FC<ContentAnalyticsDetailProps> = ({ analytics, onBack }) => {
  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <button 
        onClick={onBack}
        className="text-purple-400 hover:text-purple-300 transition-colors flex items-center space-x-2 mb-6"
      >
        <span>←</span>
        <span>Back to Content List</span>
      </button>

      {/* Header Stats */}
      <div className="bg-gradient-to-r from-purple-900/20 to-pink-900/20 rounded-xl p-6 border border-purple-500/20">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-3xl font-bold text-white mb-1">
              {analytics.retention.averageWatchTime.toFixed(1)}s
            </div>
            <div className="text-purple-400 text-sm">Avg Watch Time</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-white mb-1">
              {analytics.retention.completionRate.toFixed(1)}%
            </div>
            <div className="text-green-400 text-sm">Completion Rate</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-white mb-1">
              {analytics.retention.criticalDropoffPoint}%
            </div>
            <div className="text-red-400 text-sm">Critical Dropoff</div>
          </div>
        </div>
      </div>

      {/* Retention Curve Visualization */}
      <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
        <div className="flex items-center space-x-2 mb-6">
          <BarChart3 className="text-blue-400" size={24} />
          <h2 className="text-xl font-bold text-white">📈 Retention Curve Analysis</h2>
        </div>
        
        <div className="space-y-4">
          {analytics.retention.viewpoints.map((point: any, index: number) => {
            const retentionPercentage = (point.viewers / analytics.retention.totalViews) * 100;
            const isDropoffPoint = point.dropoffRate > 20;
            
            return (
              <div key={point.percentage} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-400 font-medium">{point.percentage}% mark</span>
                  <span className="text-white">{formatNumber(point.viewers)} viewers</span>
                </div>
                
                <div className="flex items-center space-x-4">
                  <div className="w-12 text-white text-sm font-bold">{point.percentage}%</div>
                  <div className="flex-1 bg-gray-800 rounded-full h-8 relative overflow-hidden">
                    <div 
                      className={`h-8 rounded-full transition-all duration-1000 ${
                        isDropoffPoint 
                          ? 'bg-gradient-to-r from-red-500 to-orange-500' 
                          : 'bg-gradient-to-r from-blue-500 to-purple-500'
                      }`}
                      style={{ width: `${retentionPercentage}%` }}
                    ></div>
                    <div className="absolute right-3 top-0 h-8 flex items-center text-sm text-white font-medium">
                      {retentionPercentage.toFixed(1)}% retained
                    </div>
                  </div>
                  {point.dropoffRate > 0 && (
                    <div className={`text-sm font-bold min-w-[70px] text-right ${
                      isDropoffPoint ? 'text-red-400' : 'text-gray-400'
                    }`}>
                      -{point.dropoffRate.toFixed(1)}%
                      {isDropoffPoint && (
                        <div className="text-xs text-red-300">⚠️ High Drop</div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Discovery Sources */}
      <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
        <div className="flex items-center space-x-2 mb-6">
          <Target className="text-green-400" size={24} />
          <h2 className="text-xl font-bold text-white">🚀 Discovery Sources</h2>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {Object.entries(analytics.discovery.sources).map(([source, count]) => {
            const percentage = ((count as number) / analytics.retention.totalViews * 100);
            
            return (
              <div key={source} className="bg-gray-800/30 rounded-lg p-4 border border-gray-700/50">
                <div className="text-center">
                  <div className="text-2xl font-bold text-white mb-1">
                    {formatNumber(count as number)}
                  </div>
                  <div className="text-gray-400 text-sm capitalize mb-2">
                    {source.replace(/([A-Z])/g, ' $1').trim()}
                  </div>
                  <div className="text-xs text-purple-400 font-medium">
                    {percentage.toFixed(1)}% of traffic
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Trend Vectors */}
      <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
        <div className="flex items-center space-x-2 mb-6">
          <TrendingUp className="text-pink-400" size={24} />
          <h2 className="text-xl font-bold text-white">🧬 Trend Vectors Detected</h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {analytics.trendVectors.slice(0, 6).map((vector: any, index: number) => {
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

            return (
              <div key={index} className={`p-4 rounded-lg border ${getTrendColor(vector.trendDirection)} transition-all hover:scale-105`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold">
                    {getTrendIcon(vector.trendDirection)} {vector.value}
                  </span>
                  <span className="text-sm font-bold">
                    {vector.trendStrength.toFixed(0)}%
                  </span>
                </div>
                
                <div className="text-xs space-y-1">
                  <div className="text-gray-300">
                    Platform: {formatNumber(vector.platformUsage)} uses
                  </div>
                  <div className="text-gray-300">
                    Your score: {vector.effectivenessScore.toFixed(0)}%
                  </div>
                  <div className="text-gray-400">
                    Lifespan: {vector.estimatedLifespan}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Actionable Insights */}
      <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
        <div className="flex items-center space-x-2 mb-6">
          <Zap className="text-yellow-400" size={24} />
          <h2 className="text-xl font-bold text-white">⚡ Actionable Insights</h2>
        </div>
        
        <div className="space-y-4">
          {analytics.actionableInsights.map((insight: string, index: number) => (
            <div key={index} className="flex items-start space-x-3 p-4 bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border border-yellow-500/20 rounded-lg">
              <AlertCircle className="text-yellow-400 flex-shrink-0 mt-0.5" size={18} />
              <div>
                <p className="text-gray-200 leading-relaxed font-medium">{insight}</p>
                <div className="mt-2 text-xs text-gray-400">
                  AI-generated recommendation based on your content patterns
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ContentAnalyticsDetail;