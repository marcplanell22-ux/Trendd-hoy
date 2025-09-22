import React from 'react';
import { TrendingUp, Zap, Target } from 'lucide-react';

interface TrendVector {
  type: 'audio' | 'hashtag' | 'mention' | 'visual';
  value: string;
  trendStrength: number;
  trendDirection: 'emerging' | 'peak' | 'declining';
  platformUsage: number;
  effectivenessScore: number;
  estimatedLifespan: string;
}

interface TrendVectorsCloudProps {
  trendVectors: TrendVector[];
  title?: string;
}

const TrendVectorsCloud: React.FC<TrendVectorsCloudProps> = ({ 
  trendVectors, 
  title = "🧬 Trend Vector Analysis" 
}) => {
  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const getTrendIcon = (direction: string) => {
    switch (direction) {
      case 'emerging': return '🚀';
      case 'peak': return '🔥';
      case 'declining': return '📉';
      default: return '📊';
    }
  };

  const getTrendSize = (strength: number) => {
    if (strength > 80) return 'text-3xl px-6 py-4';
    if (strength > 60) return 'text-2xl px-5 py-3';
    if (strength > 40) return 'text-xl px-4 py-2';
    return 'text-lg px-3 py-2';
  };

  const getTrendColor = (direction: string, strength: number) => {
    const opacity = Math.min(strength / 100, 1);
    
    switch (direction) {
      case 'emerging':
        return `text-green-400 border-green-400/50 bg-green-400/10 shadow-green-400/20`;
      case 'peak':
        return `text-yellow-400 border-yellow-400/50 bg-yellow-400/10 shadow-yellow-400/20`;
      case 'declining':
        return `text-red-400 border-red-400/50 bg-red-400/10 shadow-red-400/20`;
      default:
        return `text-gray-400 border-gray-400/50 bg-gray-400/10 shadow-gray-400/20`;
    }
  };

  const getTypeEmoji = (type: string) => {
    switch (type) {
      case 'audio': return '🎵';
      case 'hashtag': return '#️⃣';
      case 'mention': return '👤';
      case 'visual': return '🎨';
      default: return '📊';
    }
  };

  // Separar por categorías
  const emergingTrends = trendVectors.filter(t => t.trendDirection === 'emerging');
  const peakTrends = trendVectors.filter(t => t.trendDirection === 'peak');
  const decliningTrends = trendVectors.filter(t => t.trendDirection === 'declining');

  return (
    <div className="space-y-6">
      {/* Main Cloud */}
      <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
        <div className="flex items-center space-x-2 mb-6">
          <TrendingUp className="text-pink-400" size={24} />
          <h2 className="text-xl font-bold text-white">{title}</h2>
        </div>
        
        <div className="flex flex-wrap gap-3 justify-center">
          {trendVectors
            .sort((a, b) => b.trendStrength - a.trendStrength)
            .map((trend, index) => (
              <div 
                key={index}
                className={`
                  ${getTrendSize(trend.trendStrength)} 
                  ${getTrendColor(trend.trendDirection, trend.trendStrength)} 
                  font-bold rounded-2xl border-2 
                  hover:scale-110 transition-all duration-300 cursor-pointer
                  shadow-lg hover:shadow-xl
                `}
                title={`
                  ${getTypeEmoji(trend.type)} ${trend.type.toUpperCase()}
                  Trend Strength: ${trend.trendStrength.toFixed(1)}%
                  Platform Usage: ${formatNumber(trend.platformUsage)}
                  Your Effectiveness: ${trend.effectivenessScore.toFixed(1)}%
                  Estimated Lifespan: ${trend.estimatedLifespan}
                `}
              >
                {getTrendIcon(trend.trendDirection)} {trend.value}
              </div>
            ))}
        </div>
      </div>

      {/* Categorized Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Emerging Trends */}
        <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
            <span>🚀</span>
            <span>Emerging</span>
            <span className="text-sm text-green-400 bg-green-400/20 px-2 py-1 rounded-full">
              Ride the Wave
            </span>
          </h3>
          <div className="space-y-3">
            {emergingTrends.slice(0, 5).map((trend, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gradient-to-r from-green-900/20 to-emerald-900/20 border border-green-500/20 rounded-lg">
                <div>
                  <div className="flex items-center space-x-1">
                    <span>{getTypeEmoji(trend.type)}</span>
                    <span className="text-white font-medium">{trend.value}</span>
                  </div>
                  <div className="text-gray-400 text-xs">
                    {formatNumber(trend.platformUsage)} uses • {trend.estimatedLifespan}
                  </div>
                </div>
                <div className="text-green-400 font-bold">
                  {trend.trendStrength.toFixed(0)}%
                </div>
              </div>
            ))}
          </div>
        </div>
        
        {/* Peak Trends */}
        <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
            <span>🔥</span>
            <span>Peak</span>
            <span className="text-sm text-yellow-400 bg-yellow-400/20 px-2 py-1 rounded-full">
              Act Now
            </span>
          </h3>
          <div className="space-y-3">
            {peakTrends.slice(0, 5).map((trend, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gradient-to-r from-yellow-900/20 to-orange-900/20 border border-yellow-500/20 rounded-lg">
                <div>
                  <div className="flex items-center space-x-1">
                    <span>{getTypeEmoji(trend.type)}</span>
                    <span className="text-white font-medium">{trend.value}</span>
                  </div>
                  <div className="text-gray-400 text-xs">
                    Your effectiveness: {trend.effectivenessScore.toFixed(0)}%
                  </div>
                </div>
                <div className="text-yellow-400 font-bold">
                  {trend.trendStrength.toFixed(0)}%
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Declining Trends */}
        <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
            <span>📉</span>
            <span>Declining</span>
            <span className="text-sm text-red-400 bg-red-400/20 px-2 py-1 rounded-full">
              Avoid
            </span>
          </h3>
          <div className="space-y-3">
            {decliningTrends.slice(0, 5).map((trend, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gradient-to-r from-red-900/20 to-pink-900/20 border border-red-500/20 rounded-lg">
                <div>
                  <div className="flex items-center space-x-1">
                    <span>{getTypeEmoji(trend.type)}</span>
                    <span className="text-white font-medium">{trend.value}</span>
                  </div>
                  <div className="text-gray-400 text-xs">
                    Declining trend, consider alternatives
                  </div>
                </div>
                <div className="text-red-400 font-bold">
                  {trend.trendStrength.toFixed(0)}%
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Trend Insights */}
      <div className="bg-gradient-to-r from-purple-900/30 to-pink-900/30 rounded-xl p-6 border border-purple-500/30">
        <div className="flex items-center space-x-2 mb-4">
          <Zap className="text-purple-400" size={24} />
          <h3 className="text-lg font-bold text-white">🎯 Trend Strategy Recommendations</h3>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <h4 className="text-purple-400 font-medium mb-2">🚀 Next Move:</h4>
            <ul className="space-y-1 text-gray-300">
              {emergingTrends.length > 0 && (
                <li>• Jump on {emergingTrends[0].value} while it's emerging</li>
              )}
              {peakTrends.length > 0 && (
                <li>• Maximize {peakTrends[0].value} usage immediately</li>
              )}
              <li>• Consider creating original audio for uniqueness</li>
            </ul>
          </div>
          <div>
            <h4 className="text-pink-400 font-medium mb-2">⚠️ Avoid:</h4>
            <ul className="space-y-1 text-gray-300">
              {decliningTrends.length > 0 && (
                <li>• {decliningTrends[0].value} is losing momentum</li>
              )}
              <li>• Overused hashtags from last month</li>
              <li>• Audio tracks with copyright issues</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TrendVectorsCloud;