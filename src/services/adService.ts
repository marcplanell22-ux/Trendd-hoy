// Ad Service V1 - Frontend para Trend Marketplace
export interface Campaign {
  id: string;
  advertiserId: string;
  name: string;
  description?: string;
  dailyBudget: number;
  totalBudget?: number;
  spentBudget: number;
  startDate: Date;
  endDate: Date;
  status: 'draft' | 'active' | 'paused' | 'completed' | 'cancelled';
  targetAudience: any;
  trendTargeting: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Creative {
  id: string;
  campaignId: string;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl: string;
  callToAction: string;
  destinationUrl: string;
  status: 'processing' | 'approved' | 'rejected' | 'pending_review';
  createdAt: Date;
}

export interface DashboardStats {
  advertiserId: string;
  totalCampaigns: number;
  activeCampaigns: number;
  totalSpend: number;
  totalImpressions: number;
  totalClicks: number;
  averageCtr: number;
  campaigns: Campaign[];
  recentMetrics: any[];
}

export interface TrendingItem {
  type: 'hashtag' | 'audio' | 'topic' | 'visual';
  value: string;
  trendStrength: number;
  trendDirection: 'emerging' | 'peak' | 'declining';
  platformUsage: number;
  estimatedReach: number;
  costMultiplier: number;
  lifespanEstimate: string;
}

export interface CreateCampaignRequest {
  name: string;
  description?: string;
  dailyBudget: number;
  totalBudget?: number;
  startDate: string;
  endDate: string;
  targetAudience?: any;
  trendTargeting: string[];
}

export interface UploadCreativeRequest {
  campaignId: string;
  title: string;
  description: string;
  callToAction: string;
  destinationUrl: string;
  videoFile: File;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// Simulación del ad-service (Python FastAPI)
class AdService {
  private campaigns: Map<string, Campaign> = new Map();
  private creatives: Map<string, Creative> = new Map();
  private advertiserId: string = 'advertiser_demo';

  constructor() {
    this.seedSampleData();
  }

  // ===== GESTIÓN DE CAMPAÑAS =====

  async createCampaign(request: CreateCampaignRequest): Promise<ApiResponse<Campaign>> {
    console.log(`[AD-SERVICE] Creating campaign:`, request);
    
    try {
      // Simular delay de red
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const campaign: Campaign = {
        id: `camp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        advertiserId: this.advertiserId,
        name: request.name,
        description: request.description,
        dailyBudget: request.dailyBudget,
        totalBudget: request.totalBudget,
        spentBudget: 0,
        startDate: new Date(request.startDate),
        endDate: new Date(request.endDate),
        status: 'draft',
        targetAudience: request.targetAudience || {},
        trendTargeting: request.trendTargeting,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      this.campaigns.set(campaign.id, campaign);
      
      console.log(`[AD-SERVICE] Campaign created: ${campaign.id} - ${campaign.name}`);
      console.log(`[AD-SERVICE] Trend targeting: [${campaign.trendTargeting.join(', ')}]`);
      
      return { success: true, data: campaign };
    } catch (error) {
      console.error('[AD-SERVICE] Failed to create campaign:', error);
      return { success: false, error: 'Failed to create campaign' };
    }
  }

  async uploadCreative(request: UploadCreativeRequest): Promise<ApiResponse<Creative>> {
    console.log(`[AD-SERVICE] Uploading creative for campaign ${request.campaignId}:`, request.title);
    
    try {
      // Simular delay de procesamiento
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Simular URL de video subido
      const videoUrl = `https://trend-ad-creatives.s3.amazonaws.com/creatives/${request.campaignId}/${Date.now()}.mp4`;
      const thumbnailUrl = videoUrl.replace('.mp4', '_thumb.jpg');
      
      const creative: Creative = {
        id: `creative_${Date.now()}`,
        campaignId: request.campaignId,
        title: request.title,
        description: request.description,
        videoUrl,
        thumbnailUrl,
        callToAction: request.callToAction,
        destinationUrl: request.destinationUrl,
        status: 'processing',
        createdAt: new Date()
      };
      
      this.creatives.set(creative.id, creative);
      
      // Simular aprobación después de 3 segundos
      setTimeout(() => {
        creative.status = 'approved';
        console.log(`[AD-SERVICE] Creative approved: ${creative.id}`);
      }, 3000);
      
      return { success: true, data: creative };
    } catch (error) {
      console.error('[AD-SERVICE] Failed to upload creative:', error);
      return { success: false, error: 'Failed to upload creative' };
    }
  }

  async getDashboard(advertiserId: string): Promise<ApiResponse<DashboardStats>> {
    console.log(`[AD-SERVICE] Loading dashboard for advertiser ${advertiserId}`);
    
    try {
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const advertiserCampaigns = Array.from(this.campaigns.values())
        .filter(c => c.advertiserId === advertiserId);
      
      const totalSpend = advertiserCampaigns.reduce((sum, c) => sum + c.spentBudget, 0);
      const totalImpressions = advertiserCampaigns.reduce((sum, c) => sum + Math.floor(Math.random() * 50000), 0);
      const totalClicks = advertiserCampaigns.reduce((sum, c) => sum + Math.floor(Math.random() * 2000), 0);
      
      const dashboard: DashboardStats = {
        advertiserId,
        companyName: 'Demo Company', // En producción vendría de la BD
        totalCampaigns: advertiserCampaigns.length,
        activeCampaigns: advertiserCampaigns.filter(c => c.status === 'active').length,
        completedCampaigns: advertiserCampaigns.filter(c => c.status === 'completed').length,
        totalSpend,
        totalImpressions,
        totalClicks,
        averageCtr: totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0, 
        conversionRate: 2.8 + Math.random() * 1.5, // Simular conversion rate
        campaigns: advertiserCampaigns,
        recentMetrics: [],
        trendPerformance: {
          bestPerformingTrends: [
            { trend: '#AI2024', ctr: 3.2, impressions: 45670, clicks: 1460 },
            { trend: '#TechReview', ctr: 2.8, impressions: 23890, clicks: 669 }
          ],
          trendTargetingActive: true,
          recommendedBudgetIncrease: 20.0
        }
      };
      
      return { success: true, data: dashboard };
    } catch (error) {
      console.error('[AD-SERVICE] Failed to load dashboard:', error);
      return { success: false, error: 'Failed to load dashboard' };
    }
  }

  // ===== TREND TARGETING (VENTAJA COMPETITIVA) =====

  async getEmergingTrends(hoursBack: number = 24): Promise<ApiResponse<TrendingItem[]>> {
    console.log(`[AD-SERVICE] 🔥 Analyzing emerging trends from last ${hoursBack} hours...`);
    
    try {
      await new Promise(resolve => setTimeout(resolve, 300));
      
      // Simular análisis de tendencias emergentes en tiempo real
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
          type: 'hashtag',
          value: '#Fitness2024',
          trendStrength: 82.1,
          trendDirection: 'peak',
          platformUsage: 23456,
          estimatedReach: 3400000,
          costMultiplier: 1.9,
          lifespanEstimate: 'days'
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
          value: '#CreativeChallenge',
          trendStrength: 68.7,
          trendDirection: 'emerging',
          platformUsage: 9876,
          estimatedReach: 1500000,
          costMultiplier: 1.3,
          lifespanEstimate: 'weeks'
        }
      ];
      
      console.log(`[AD-SERVICE] ✅ Found ${trends.length} emerging trends`);
      console.log(`[AD-SERVICE] Top trend: ${trends[0].value} (${trends[0].trendStrength.toFixed(1)}% strength)`);
      
      return { success: true, data: trends };
    } catch (error) {
      console.error('[AD-SERVICE] Failed to analyze trends:', error);
      return { success: false, error: 'Failed to analyze emerging trends' };
    }
  }

  async activateCampaign(campaignId: string): Promise<ApiResponse<void>> {
    console.log(`[AD-SERVICE] Activating campaign ${campaignId}`);
    
    try {
      const campaign = this.campaigns.get(campaignId);
      if (!campaign) {
        return { success: false, error: 'Campaign not found' };
      }
      
      campaign.status = 'active';
      campaign.updatedAt = new Date();
      
      console.log(`[AD-SERVICE] ✅ Campaign activated: ${campaign.name}`);
      return { success: true };
    } catch (error) {
      console.error('[AD-SERVICE] Failed to activate campaign:', error);
      return { success: false, error: 'Failed to activate campaign' };
    }
  }

  async pauseCampaign(campaignId: string): Promise<ApiResponse<void>> {
    console.log(`[AD-SERVICE] Pausing campaign ${campaignId}`);
    
    try {
      const campaign = this.campaigns.get(campaignId);
      if (!campaign) {
        return { success: false, error: 'Campaign not found' };
      }
      
      campaign.status = 'paused';
      campaign.updatedAt = new Date();
      
      console.log(`[AD-SERVICE] Campaign paused: ${campaign.name}`);
      return { success: true };
    } catch (error) {
      console.error('[AD-SERVICE] Failed to pause campaign:', error);
      return { success: false, error: 'Failed to pause campaign' };
    }
  }

  // ===== MÉTRICAS Y ANALYTICS =====

  async getCampaignMetrics(campaignId: string, daysBack: number = 7): Promise<ApiResponse<any[]>> {
    console.log(`[AD-SERVICE] Getting metrics for campaign ${campaignId} (${daysBack} days)`);
    
    try {
      await new Promise(resolve => setTimeout(resolve, 200));
      
      // Simular métricas diarias
      const metrics = Array.from({ length: daysBack }, (_, i) => {
        const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
        const impressions = Math.floor(Math.random() * 5000) + 1000;
        const clicks = Math.floor(impressions * (Math.random() * 0.05 + 0.01));
        const spend = clicks * (Math.random() * 2 + 0.5);
        
        return {
          campaignId,
          date,
          impressions,
          clicks,
          spend,
          ctr: (clicks / impressions) * 100,
          cpm: (spend / impressions) * 1000,
          cpc: spend / clicks
        };
      }).reverse();
      
      return { success: true, data: metrics };
    } catch (error) {
      console.error('[AD-SERVICE] Failed to get campaign metrics:', error);
      return { success: false, error: 'Failed to load metrics' };
    }
  }

  // ===== DATOS DE MUESTRA =====

  private seedSampleData() {
    // Crear algunas campañas de ejemplo
    const sampleCampaigns = [
      {
        name: 'Summer Tech Launch',
        description: 'Promoting our new AI-powered app to tech enthusiasts',
        dailyBudget: 500,
        trendTargeting: ['#AI2024', '#TechReview', '#Innovation'],
        status: 'active' as const,
        spentBudget: 2340.50
      },
      {
        name: 'Fitness Challenge Campaign',
        description: 'Targeting fitness enthusiasts with our new workout app',
        dailyBudget: 300,
        trendTargeting: ['#Fitness2024', '#HealthGoals'],
        status: 'paused' as const,
        spentBudget: 1567.80
      }
    ];

    sampleCampaigns.forEach((campaignData, index) => {
      const campaign: Campaign = {
        id: `sample_campaign_${index}`,
        advertiserId: this.advertiserId,
        name: campaignData.name,
        description: campaignData.description,
        dailyBudget: campaignData.dailyBudget,
        totalBudget: campaignData.dailyBudget * 30,
        spentBudget: campaignData.spentBudget,
        startDate: new Date(Date.now() - (index + 1) * 7 * 24 * 60 * 60 * 1000),
        endDate: new Date(Date.now() + (30 - index) * 24 * 60 * 60 * 1000),
        status: campaignData.status,
        targetAudience: {},
        trendTargeting: campaignData.trendTargeting,
        createdAt: new Date(Date.now() - (index + 1) * 7 * 24 * 60 * 60 * 1000),
        updatedAt: new Date()
      };
      
      this.campaigns.set(campaign.id, campaign);
    });

    console.log(`[AD-SERVICE] Seeded ${sampleCampaigns.length} sample campaigns`);
  }

  // ===== API PÚBLICAS =====

  getCampaigns(): Campaign[] {
    return Array.from(this.campaigns.values())
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  getCampaign(campaignId: string): Campaign | null {
    return this.campaigns.get(campaignId) || null;
  }

  getServiceStats() {
    return {
      totalCampaigns: this.campaigns.size,
      activeCampaigns: Array.from(this.campaigns.values()).filter(c => c.status === 'active').length,
      totalCreatives: this.creatives.size,
      lastActivity: new Date()
    };
  }
}

// Singleton instance
export const adService = new AdService();