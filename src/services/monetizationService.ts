// Monetization Service Frontend - Cliente para el Programa de Socios
export interface PartnerStatus {
  status: 'eligible' | 'pending' | 'active' | 'rejected' | 'suspended';
  eligibilityScore: number;
  joinedAt?: Date;
}

export interface MonthlyPayout {
  id: string;
  month: Date;
  amount: number;
  viewsCount: number;
  engagementScore: number;
  status: 'pending' | 'processing' | 'paid' | 'failed';
  paidAt?: Date;
}

export interface MonetizationDashboard {
  partnerStatus: string;
  eligibilityScore: number;
  currentMonthEstimatedEarnings: number;
  pendingBalance: number;
  totalLifetimeEarnings: number;
  lastPayoutAmount?: number;
  lastPayoutDate?: Date;
  nextPayoutDate: Date;
  monthlyPayouts: MonthlyPayout[];
  eligibilityRequirements: {
    minimumFollowers: number;
    minimumMonthlyViews: number;
    minimumEngagementRate: number;
    currentScore: number;
    meetsRequirements: boolean;
  };
  stripeConnectStatus?: {
    accountId: string;
    isFullyOnboarded: boolean;
    requiresAction: boolean;
    actionUrl?: string;
  };
}

export interface JoinProgramRequest {
  acceptTerms: boolean;
}

export interface JoinProgramResponse {
  stripeOnboardingUrl: string;
  partnerId: string;
  message: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// Simulación del monetization-service (Kotlin/Java)
class MonetizationService {
  private partners: Map<string, any> = new Map();
  private payouts: Map<string, MonthlyPayout[]> = new Map();
  private eventBus: EventTarget = new EventTarget();

  constructor() {
    this.seedSampleData();
  }

  // POST /api/v1/monetization/join-program
  async joinProgram(userId: string, request: JoinProgramRequest): Promise<ApiResponse<JoinProgramResponse>> {
    console.log(`[MONETIZATION-SERVICE] User ${userId} applying to join partner program`);
    
    try {
      // Simular delay de procesamiento
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Verificar elegibilidad
      const eligibilityScore = await this.calculateEligibilityScore(userId);
      
      if (eligibilityScore < 60.0) {
        return {
          success: false,
          error: 'You do not meet the minimum eligibility requirements for the Partner Program'
        };
      }
      
      // Verificar que no esté ya en el programa
      if (this.partners.has(userId)) {
        return {
          success: false,
          error: 'You are already enrolled in the Partner Program'
        };
      }
      
      // Simular creación de cuenta Stripe Connect
      const stripeAccountId = `acct_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Crear registro de socio
      const partner = {
        userId,
        status: 'pending',
        stripeAccountId,
        joinedAt: new Date(),
        eligibilityScore,
        totalEarned: 0,
        minimumPayout: 50.00
      };
      
      this.partners.set(userId, partner);
      
      // Simular URL de onboarding de Stripe
      const stripeOnboardingUrl = `https://connect.stripe.com/express/oauth/authorize?client_id=ca_demo&state=${userId}`;
      
      console.log(`[MONETIZATION-SERVICE] ✅ Partner application created for user ${userId}`);
      console.log(`[MONETIZATION-SERVICE] 💳 Stripe account: ${stripeAccountId}`);
      console.log(`[MONETIZATION-SERVICE] 📊 Eligibility score: ${eligibilityScore}`);
      
      return {
        success: true,
        data: {
          stripeOnboardingUrl,
          partnerId: userId,
          message: 'Application submitted! Complete Stripe onboarding to start earning.'
        }
      };
      
    } catch (error) {
      console.error('[MONETIZATION-SERVICE] Error joining program:', error);
      return {
        success: false,
        error: 'Failed to process application. Please try again.'
      };
    }
  }

  // GET /api/v1/monetization/dashboard
  async getDashboard(userId: string): Promise<ApiResponse<MonetizationDashboard>> {
    console.log(`[MONETIZATION-SERVICE] Loading dashboard for user ${userId}`);
    
    try {
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const partner = this.partners.get(userId);
      const eligibilityScore = await this.calculateEligibilityScore(userId);
      
      // Si no es socio, mostrar elegibilidad
      if (!partner) {
        return {
          success: true,
          data: {
            partnerStatus: 'eligible',
            eligibilityScore,
            currentMonthEstimatedEarnings: 0,
            pendingBalance: 0,
            totalLifetimeEarnings: 0,
            nextPayoutDate: this.getNextPayoutDate(),
            monthlyPayouts: [],
            eligibilityRequirements: {
              minimumFollowers: 1000,
              minimumMonthlyViews: 10000,
              minimumEngagementRate: 0.03,
              currentScore: eligibilityScore,
              meetsRequirements: eligibilityScore >= 60.0
            }
          }
        };
      }
      
      // Dashboard de socio activo
      const userPayouts = this.payouts.get(userId) || [];
      const currentMonthEarnings = this.calculateCurrentMonthEarnings(userId);
      const pendingBalance = userPayouts
        .filter(p => p.status === 'pending')
        .reduce((sum, p) => sum + p.amount, 0);
      
      const lastPaidPayout = userPayouts.find(p => p.status === 'paid');
      
      const dashboard: MonetizationDashboard = {
        partnerStatus: partner.status,
        eligibilityScore: partner.eligibilityScore,
        currentMonthEstimatedEarnings: currentMonthEarnings,
        pendingBalance,
        totalLifetimeEarnings: partner.totalEarned,
        lastPayoutAmount: lastPaidPayout?.amount,
        lastPayoutDate: lastPaidPayout?.paidAt,
        nextPayoutDate: this.getNextPayoutDate(),
        monthlyPayouts: userPayouts.slice(0, 12),
        eligibilityRequirements: {
          minimumFollowers: 1000,
          minimumMonthlyViews: 10000,
          minimumEngagementRate: 0.03,
          currentScore: partner.eligibilityScore,
          meetsRequirements: true
        },
        stripeConnectStatus: {
          accountId: partner.stripeAccountId,
          isFullyOnboarded: partner.status === 'active',
          requiresAction: partner.status === 'pending'
        }
      };
      
      return { success: true, data: dashboard };
      
    } catch (error) {
      console.error('[MONETIZATION-SERVICE] Dashboard error:', error);
      return {
        success: false,
        error: 'Failed to load monetization dashboard'
      };
    }
  }

  // ===== CÁLCULOS INTERNOS =====

  private async calculateEligibilityScore(userId: string): Promise<number> {
    // Simular análisis de métricas del usuario
    const followerCount = 1000 + Math.floor(Math.random() * 49000); // 1K-50K
    const engagementRate = 0.02 + Math.random() * 0.08; // 2-10%
    const contentCount = 10 + Math.floor(Math.random() * 90); // 10-100
    const consistencyScore = 0.5 + Math.random() * 0.5; // 0.5-1.0
    
    let score = 0;
    
    // Followers (40% del score)
    if (followerCount >= 50000) score += 40;
    else if (followerCount >= 10000) score += 30;
    else if (followerCount >= 1000) score += 20;
    else score += 10;
    
    // Engagement rate (35% del score)
    if (engagementRate >= 0.08) score += 35;
    else if (engagementRate >= 0.05) score += 25;
    else if (engagementRate >= 0.03) score += 15;
    else score += 5;
    
    // Content count (15% del score)
    if (contentCount >= 50) score += 15;
    else if (contentCount >= 20) score += 10;
    else if (contentCount >= 10) score += 5;
    
    // Consistency bonus (10% del score)
    score += consistencyScore * 10;
    
    const finalScore = Math.min(score, 100);
    
    console.log(`[MONETIZATION-SERVICE] Eligibility calculation for ${userId}:`, {
      followers: followerCount,
      engagement: engagementRate.toFixed(3),
      content: contentCount,
      consistency: consistencyScore.toFixed(3),
      finalScore: finalScore.toFixed(1)
    });
    
    return finalScore;
  }

  private calculateCurrentMonthEarnings(userId: string): number {
    // Simular cálculo de ganancias del mes actual
    const baseCPM = 2.50; // $2.50 CPM
    const viewsCount = 10000 + Math.floor(Math.random() * 190000); // 10K-200K views
    const partner = this.partners.get(userId);
    
    const engagementMultiplier = partner ? 
      1 + (partner.eligibilityScore / 100) : 1.5;
    
    // (Views / 1000) * CPM * Engagement Multiplier * Revenue Share (5%)
    const grossEarnings = (viewsCount / 1000) * baseCPM * engagementMultiplier;
    const finalEarnings = grossEarnings * 0.05; // 5% revenue share
    
    return Math.max(finalEarnings, 0);
  }

  private getNextPayoutDate(): Date {
    // Los pagos se procesan el día 15 de cada mes
    const today = new Date();
    const nextPayout = new Date(today.getFullYear(), today.getMonth(), 15);
    
    if (today.getDate() >= 15) {
      nextPayout.setMonth(nextPayout.getMonth() + 1);
    }
    
    return nextPayout;
  }

  // ===== DATOS DE MUESTRA =====

  private seedSampleData() {
    // Crear socio de ejemplo activo
    this.partners.set('user_demo_user', {
      userId: 'user_demo_user',
      status: 'active',
      stripeAccountId: 'acct_demo_stripe_123',
      joinedAt: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000),
      eligibilityScore: 87.5,
      totalEarned: 15678.90,
      minimumPayout: 50.00
    });
    
    // Crear historial de pagos de ejemplo
    this.payouts.set('user_demo_user', [
      {
        id: 'payout_1',
        month: new Date(2024, 11, 1), // Diciembre 2024
        amount: 1456.78,
        viewsCount: 287500,
        engagementScore: 0.087,
        status: 'paid',
        paidAt: new Date(2024, 11, 15)
      },
      {
        id: 'payout_2',
        month: new Date(2024, 10, 1), // Noviembre 2024
        amount: 1289.34,
        viewsCount: 245600,
        engagementScore: 0.082,
        status: 'paid',
        paidAt: new Date(2024, 10, 15)
      },
      {
        id: 'payout_3',
        month: new Date(2024, 9, 1), // Octubre 2024
        amount: 1678.92,
        viewsCount: 312800,
        engagementScore: 0.093,
        status: 'paid',
        paidAt: new Date(2024, 9, 15)
      },
      {
        id: 'payout_4',
        month: new Date(2024, 8, 1), // Septiembre 2024
        amount: 945.67,
        viewsCount: 189300,
        engagementScore: 0.078,
        status: 'paid',
        paidAt: new Date(2024, 8, 15)
      }
    ]);

    console.log('[MONETIZATION-SERVICE] Seeded sample partner program data');
  }

  // ===== API PÚBLICAS =====

  getServiceStats() {
    return {
      totalPartners: this.partners.size,
      activePartners: Array.from(this.partners.values()).filter(p => p.status === 'active').length,
      totalPayouts: Array.from(this.payouts.values()).reduce((sum, payouts) => sum + payouts.length, 0),
      lastActivity: new Date()
    };
  }
}

// Singleton instance
export const monetizationService = new MonetizationService();