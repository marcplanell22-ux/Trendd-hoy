/**
 * Monetization Service - Programa de Socios de Trend
 * Microservicio en Kotlin para gestionar monetización y pagos a creadores
 * Integración con Stripe Connect para pagos seguros
 */

package com.trend.monetization

import com.stripe.Stripe
import com.stripe.model.*
import com.stripe.param.*
import org.springframework.boot.autoconfigure.SpringBootApplication
import org.springframework.boot.runApplication
import org.springframework.web.bind.annotation.*
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.http.ResponseEntity
import org.springframework.http.HttpStatus
import org.springframework.security.core.Authentication
import kotlinx.coroutines.*
import org.slf4j.LoggerFactory
import java.math.BigDecimal
import java.time.LocalDate
import java.time.LocalDateTime
import java.util.*
import javax.persistence.*

// ===== CONFIGURACIÓN =====

@SpringBootApplication
class MonetizationServiceApplication

fun main(args: Array<String>) {
    // Configurar Stripe
    Stripe.apiKey = System.getenv("STRIPE_SECRET_KEY") ?: "sk_test_..."
    
    runApplication<MonetizationServiceApplication>(*args)
}

// ===== MODELOS DE DATOS =====

@Entity
@Table(name = "creator_partners")
data class CreatorPartner(
    @Id
    @Column(name = "user_id")
    val userId: UUID,
    
    @Column(name = "status", nullable = false)
    @Enumerated(EnumType.STRING)
    val status: PartnerStatus = PartnerStatus.ELIGIBLE,
    
    @Column(name = "stripe_account_id", unique = true)
    val stripeAccountId: String? = null,
    
    @Column(name = "joined_at")
    val joinedAt: LocalDateTime? = null,
    
    @Column(name = "eligibility_score", precision = 5, scale = 2)
    val eligibilityScore: BigDecimal = BigDecimal.ZERO,
    
    @Column(name = "last_payout_at")
    val lastPayoutAt: LocalDateTime? = null,
    
    @Column(name = "total_earned", precision = 12, scale = 2)
    val totalEarned: BigDecimal = BigDecimal.ZERO,
    
    @Column(name = "minimum_payout", precision = 8, scale = 2)
    val minimumPayout: BigDecimal = BigDecimal("50.00"),
    
    @Column(name = "created_at")
    val createdAt: LocalDateTime = LocalDateTime.now(),
    
    @Column(name = "updated_at")
    val updatedAt: LocalDateTime = LocalDateTime.now()
)

@Entity
@Table(name = "monthly_payouts")
data class MonthlyPayout(
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    val id: UUID = UUID.randomUUID(),
    
    @Column(name = "user_id", nullable = false)
    val userId: UUID,
    
    @Column(name = "payout_month", nullable = false)
    val payoutMonth: LocalDate, // Primer día del mes (YYYY-MM-01)
    
    @Column(name = "amount", nullable = false, precision = 10, scale = 2)
    val amount: BigDecimal,
    
    @Column(name = "views_count")
    val viewsCount: Int = 0,
    
    @Column(name = "engagement_score", precision = 8, scale = 4)
    val engagementScore: BigDecimal = BigDecimal.ZERO,
    
    @Column(name = "revenue_share_rate", precision = 5, scale = 4)
    val revenueShareRate: BigDecimal = BigDecimal("0.0500"), // 5% default
    
    @Column(name = "status")
    @Enumerated(EnumType.STRING)
    val status: PayoutStatus = PayoutStatus.PENDING,
    
    @Column(name = "stripe_transfer_id")
    val stripeTransferId: String? = null,
    
    @Column(name = "failure_reason")
    val failureReason: String? = null,
    
    @Column(name = "created_at")
    val createdAt: LocalDateTime = LocalDateTime.now(),
    
    @Column(name = "paid_at")
    val paidAt: LocalDateTime? = null
)

enum class PartnerStatus {
    ELIGIBLE,    // Cumple requisitos pero no se ha unido
    PENDING,     // Aplicación en revisión
    ACTIVE,      // Socio activo en el programa
    REJECTED,    // No cumple requisitos
    SUSPENDED    // Suspendido temporalmente
}

enum class PayoutStatus {
    PENDING,     // Calculado pero no procesado
    PROCESSING,  // En proceso de pago vía Stripe
    PAID,        // Pagado exitosamente
    FAILED       // Fallo en el pago
}

// ===== REPOSITORIOS =====

interface CreatorPartnerRepository : JpaRepository<CreatorPartner, UUID> {
    fun findByUserId(userId: UUID): CreatorPartner?
    fun findByStatus(status: PartnerStatus): List<CreatorPartner>
    fun findByStripeAccountId(stripeAccountId: String): CreatorPartner?
    
    @Query("SELECT COUNT(*) FROM CreatorPartner WHERE status = :status")
    fun countByStatus(status: PartnerStatus): Long
}

interface MonthlyPayoutRepository : JpaRepository<MonthlyPayout, UUID> {
    fun findByUserIdOrderByPayoutMonthDesc(userId: UUID): List<MonthlyPayout>
    fun findByPayoutMonthAndStatus(month: LocalDate, status: PayoutStatus): List<MonthlyPayout>
    fun findByUserIdAndPayoutMonth(userId: UUID, month: LocalDate): MonthlyPayout?
    
    @Query("SELECT SUM(amount) FROM MonthlyPayout WHERE userId = :userId AND status = 'PAID'")
    fun getTotalEarnedByUser(userId: UUID): BigDecimal?
}

// ===== MODELOS DE API =====

data class JoinProgramRequest(
    val acceptTerms: Boolean
)

data class JoinProgramResponse(
    val stripeOnboardingUrl: String,
    val partnerId: UUID,
    val message: String
)

data class MonetizationDashboard(
    val partnerStatus: PartnerStatus,
    val eligibilityScore: BigDecimal,
    val currentMonthEstimatedEarnings: BigDecimal,
    val pendingBalance: BigDecimal,
    val totalLifetimeEarnings: BigDecimal,
    val lastPayoutAmount: BigDecimal?,
    val lastPayoutDate: LocalDateTime?,
    val nextPayoutDate: LocalDate,
    val monthlyPayouts: List<PayoutSummary>,
    val eligibilityRequirements: EligibilityRequirements,
    val stripeConnectStatus: StripeConnectStatus?
)

data class PayoutSummary(
    val month: LocalDate,
    val amount: BigDecimal,
    val viewsCount: Int,
    val engagementScore: BigDecimal,
    val status: PayoutStatus,
    val paidAt: LocalDateTime?
)

data class EligibilityRequirements(
    val minimumFollowers: Int = 1000,
    val minimumMonthlyViews: Int = 10000,
    val minimumEngagementRate: Double = 0.03, // 3%
    val contentConsistency: Boolean = true,
    val currentScore: BigDecimal,
    val meetsRequirements: Boolean
)

data class StripeConnectStatus(
    val accountId: String,
    val isFullyOnboarded: Boolean,
    val requiresAction: Boolean,
    val actionUrl: String?
)

// ===== SERVICIO PRINCIPAL =====

@Service
class MonetizationService(
    private val partnerRepository: CreatorPartnerRepository,
    private val payoutRepository: MonthlyPayoutRepository
) {
    private val logger = LoggerFactory.getLogger(MonetizationService::class.java)
    
    // ===== PROGRAMA DE SOCIOS =====
    
    @Transactional
    suspend fun joinProgram(userId: UUID, request: JoinProgramRequest): JoinProgramResponse {
        logger.info("🤝 User $userId applying to join Creator Partner Program")
        
        // Verificar elegibilidad
        val eligibilityScore = calculateEligibilityScore(userId)
        logger.info("📊 Eligibility score for user $userId: $eligibilityScore")
        
        if (eligibilityScore < BigDecimal("60.0")) {
            throw IllegalStateException("User does not meet minimum eligibility requirements")
        }
        
        // Verificar que no esté ya en el programa
        val existingPartner = partnerRepository.findByUserId(userId)
        if (existingPartner != null) {
            throw IllegalStateException("User is already in the partner program")
        }
        
        // Crear cuenta de Stripe Connect
        val stripeAccount = createStripeConnectAccount(userId)
        logger.info("💳 Created Stripe Connect account: ${stripeAccount.id}")
        
        // Crear registro de socio
        val partner = CreatorPartner(
            userId = userId,
            status = PartnerStatus.PENDING,
            stripeAccountId = stripeAccount.id,
            joinedAt = LocalDateTime.now(),
            eligibilityScore = eligibilityScore
        )
        
        partnerRepository.save(partner)
        
        // Crear URL de onboarding de Stripe
        val accountLinks = AccountLink.create(
            AccountLinkCreateParams.builder()
                .setAccount(stripeAccount.id)
                .setRefreshUrl("https://trend.app/creator-studio/monetization?refresh=true")
                .setReturnUrl("https://trend.app/creator-studio/monetization?success=true")
                .setType(AccountLinkCreateParams.Type.ACCOUNT_ONBOARDING)
                .build()
        )
        
        logger.info("✅ Partner program application created for user $userId")
        
        return JoinProgramResponse(
            stripeOnboardingUrl = accountLinks.url,
            partnerId = userId,
            message = "Complete your Stripe onboarding to start earning!"
        )
    }
    
    suspend fun getDashboard(userId: UUID): MonetizationDashboard {
        logger.info("📊 Loading monetization dashboard for user $userId")
        
        val partner = partnerRepository.findByUserId(userId)
        
        // Si no es socio, calcular elegibilidad
        if (partner == null) {
            val eligibilityScore = calculateEligibilityScore(userId)
            
            return MonetizationDashboard(
                partnerStatus = PartnerStatus.ELIGIBLE,
                eligibilityScore = eligibilityScore,
                currentMonthEstimatedEarnings = BigDecimal.ZERO,
                pendingBalance = BigDecimal.ZERO,
                totalLifetimeEarnings = BigDecimal.ZERO,
                lastPayoutAmount = null,
                lastPayoutDate = null,
                nextPayoutDate = getNextPayoutDate(),
                monthlyPayouts = emptyList(),
                eligibilityRequirements = calculateEligibilityRequirements(userId, eligibilityScore),
                stripeConnectStatus = null
            )
        }
        
        // Obtener datos de pagos
        val payouts = payoutRepository.findByUserIdOrderByPayoutMonthDesc(userId)
        val totalEarned = payoutRepository.getTotalEarnedByUser(userId) ?: BigDecimal.ZERO
        
        // Calcular ganancias estimadas del mes actual
        val currentMonth = LocalDate.now().withDayOfMonth(1)
        val currentMonthEarnings = calculateMonthlyEarnings(userId, currentMonth)
        
        // Calcular balance pendiente
        val pendingPayouts = payouts.filter { it.status == PayoutStatus.PENDING }
        val pendingBalance = pendingPayouts.sumOf { it.amount }
        
        // Último pago
        val lastPaidPayout = payouts.firstOrNull { it.status == PayoutStatus.PAID }
        
        // Estado de Stripe Connect
        val stripeStatus = getStripeConnectStatus(partner.stripeAccountId)
        
        return MonetizationDashboard(
            partnerStatus = partner.status,
            eligibilityScore = partner.eligibilityScore,
            currentMonthEstimatedEarnings = currentMonthEarnings,
            pendingBalance = pendingBalance,
            totalLifetimeEarnings = totalEarned,
            lastPayoutAmount = lastPaidPayout?.amount,
            lastPayoutDate = lastPaidPayout?.paidAt,
            nextPayoutDate = getNextPayoutDate(),
            monthlyPayouts = payouts.take(12).map { payout ->
                PayoutSummary(
                    month = payout.payoutMonth,
                    amount = payout.amount,
                    viewsCount = payout.viewsCount,
                    engagementScore = payout.engagementScore,
                    status = payout.status,
                    paidAt = payout.paidAt
                )
            },
            eligibilityRequirements = calculateEligibilityRequirements(userId, partner.eligibilityScore),
            stripeConnectStatus = stripeStatus
        )
    }
    
    // ===== STRIPE CONNECT INTEGRATION =====
    
    private suspend fun createStripeConnectAccount(userId: UUID): Account {
        logger.info("💳 Creating Stripe Connect account for user $userId")
        
        return withContext(Dispatchers.IO) {
            Account.create(
                AccountCreateParams.builder()
                    .setType(AccountCreateParams.Type.EXPRESS)
                    .setCountry("US")
                    .setEmail("user_${userId}@trend.app") // En producción, usar email real
                    .setCapabilities(
                        AccountCreateParams.Capabilities.builder()
                            .setTransfers(
                                AccountCreateParams.Capabilities.Transfers.builder()
                                    .setRequested(true)
                                    .build()
                            )
                            .build()
                    )
                    .setBusinessType(AccountCreateParams.BusinessType.INDIVIDUAL)
                    .setMetadata(mapOf("trend_user_id" to userId.toString()))
                    .build()
            )
        }
    }
    
    private suspend fun getStripeConnectStatus(stripeAccountId: String?): StripeConnectStatus? {
        if (stripeAccountId == null) return null
        
        return withContext(Dispatchers.IO) {
            try {
                val account = Account.retrieve(stripeAccountId)
                
                StripeConnectStatus(
                    accountId = account.id,
                    isFullyOnboarded = account.detailsSubmitted && account.chargesEnabled,
                    requiresAction = account.requirements?.currentlyDue?.isNotEmpty() == true,
                    actionUrl = if (account.requirements?.currentlyDue?.isNotEmpty() == true) {
                        // Crear URL de re-onboarding si se requiere acción
                        createOnboardingUrl(stripeAccountId)
                    } else null
                )
            } catch (e: Exception) {
                logger.error("❌ Error retrieving Stripe account $stripeAccountId: ${e.message}")
                null
            }
        }
    }
    
    private suspend fun createOnboardingUrl(stripeAccountId: String): String {
        return withContext(Dispatchers.IO) {
            val accountLinks = AccountLink.create(
                AccountLinkCreateParams.builder()
                    .setAccount(stripeAccountId)
                    .setRefreshUrl("https://trend.app/creator-studio/monetization?refresh=true")
                    .setReturnUrl("https://trend.app/creator-studio/monetization?success=true")
                    .setType(AccountLinkCreateParams.Type.ACCOUNT_ONBOARDING)
                    .build()
            )
            accountLinks.url
        }
    }
    
    // ===== CÁLCULOS DE MONETIZACIÓN =====
    
    private suspend fun calculateEligibilityScore(userId: UUID): BigDecimal {
        logger.info("🎯 Calculating eligibility score for user $userId")
        
        // En producción, esto consultaría las métricas reales del usuario
        // Por ahora, simulamos basado en datos típicos
        
        val followerCount = (1000..50000).random()
        val engagementRate = (0.02..0.10).random() // 2-10%
        val contentCount = (10..100).random()
        val consistencyScore = (0.5..1.0).random()
        
        var score = BigDecimal.ZERO
        
        // Followers (40% del score)
        score += when {
            followerCount >= 50000 -> BigDecimal("40")
            followerCount >= 10000 -> BigDecimal("30")
            followerCount >= 1000 -> BigDecimal("20")
            else -> BigDecimal("10")
        }
        
        // Engagement rate (35% del score)
        score += when {
            engagementRate >= 0.08 -> BigDecimal("35")
            engagementRate >= 0.05 -> BigDecimal("25")
            engagementRate >= 0.03 -> BigDecimal("15")
            else -> BigDecimal("5")
        }
        
        // Content count (15% del score)
        score += when {
            contentCount >= 50 -> BigDecimal("15")
            contentCount >= 20 -> BigDecimal("10")
            contentCount >= 10 -> BigDecimal("5")
            else -> BigDecimal("0")
        }
        
        // Consistency bonus (10% del score)
        score += BigDecimal(consistencyScore * 10)
        
        val finalScore = score.min(BigDecimal("100"))
        
        logger.info("📈 Eligibility calculation for user $userId: $finalScore (followers: $followerCount, engagement: $engagementRate, content: $contentCount)")
        
        return finalScore
    }
    
    private suspend fun calculateMonthlyEarnings(userId: UUID, month: LocalDate): BigDecimal {
        logger.info("💰 Calculating monthly earnings for user $userId, month $month")
        
        // En producción, esto consultaría el feature-store para obtener métricas reales
        val baseCPM = BigDecimal("2.50") // $2.50 CPM base
        val viewsCount = (10000..200000).random()
        
        val partner = partnerRepository.findByUserId(userId)
        val engagementMultiplier = if (partner != null) {
            BigDecimal.ONE.add(partner.eligibilityScore.divide(BigDecimal("100")))
        } else {
            BigDecimal("1.5") // Default para nuevos socios
        }
        
        // Calcular: (Views / 1000) * CPM * Engagement Multiplier * Revenue Share (5%)
        val grossEarnings = BigDecimal(viewsCount)
            .divide(BigDecimal("1000"))
            .multiply(baseCPM)
            .multiply(engagementMultiplier)
        
        val finalEarnings = grossEarnings.multiply(BigDecimal("0.05")) // 5% revenue share
        
        logger.info("💵 Monthly earnings for user $userId: $$finalEarnings (${viewsCount} views, ${engagementMultiplier}x multiplier)")
        
        return finalEarnings.max(BigDecimal.ZERO)
    }
    
    private fun calculateEligibilityRequirements(userId: UUID, currentScore: BigDecimal): EligibilityRequirements {
        return EligibilityRequirements(
            minimumFollowers = 1000,
            minimumMonthlyViews = 10000,
            minimumEngagementRate = 0.03,
            contentConsistency = true,
            currentScore = currentScore,
            meetsRequirements = currentScore >= BigDecimal("60.0")
        )
    }
    
    private fun getNextPayoutDate(): LocalDate {
        // Los pagos se procesan el día 15 de cada mes
        val today = LocalDate.now()
        return if (today.dayOfMonth < 15) {
            today.withDayOfMonth(15)
        } else {
            today.plusMonths(1).withDayOfMonth(15)
        }
    }
    
    // ===== PROCESAMIENTO DE PAGOS =====
    
    @Transactional
    suspend fun processMonthlyPayouts(month: LocalDate) {
        logger.info("🏦 Processing monthly payouts for month $month")
        
        val activePartners = partnerRepository.findByStatus(PartnerStatus.ACTIVE)
        logger.info("👥 Found ${activePartners.size} active partners for payout processing")
        
        for (partner in activePartners) {
            try {
                processIndividualPayout(partner, month)
            } catch (e: Exception) {
                logger.error("❌ Failed to process payout for user ${partner.userId}: ${e.message}")
            }
        }
        
        logger.info("✅ Monthly payout processing completed for $month")
    }
    
    private suspend fun processIndividualPayout(partner: CreatorPartner, month: LocalDate) {
        logger.info("💰 Processing payout for user ${partner.userId}, month $month")
        
        // Verificar si ya existe un pago para este mes
        val existingPayout = payoutRepository.findByUserIdAndPayoutMonth(partner.userId, month)
        if (existingPayout != null) {
            logger.info("ℹ️  Payout already exists for user ${partner.userId}, month $month")
            return
        }
        
        // Calcular ganancias del mes
        val earnings = calculateMonthlyEarnings(partner.userId, month)
        
        if (earnings < partner.minimumPayout) {
            logger.info("💸 Earnings $earnings below minimum payout ${partner.minimumPayout} for user ${partner.userId}")
            return
        }
        
        // Crear registro de pago
        val payout = MonthlyPayout(
            userId = partner.userId,
            payoutMonth = month,
            amount = earnings,
            viewsCount = (10000..200000).random(), // En producción, datos reales
            engagementScore = partner.eligibilityScore.divide(BigDecimal("100")),
            status = PayoutStatus.PENDING
        )
        
        val savedPayout = payoutRepository.save(payout)
        
        // Ejecutar transferencia vía Stripe
        if (partner.stripeAccountId != null) {
            executeStripeTransfer(partner.stripeAccountId, savedPayout)
        }
    }
    
    private suspend fun executeStripeTransfer(stripeAccountId: String, payout: MonthlyPayout) {
        logger.info("💳 Executing Stripe transfer for payout ${payout.id}")
        
        try {
            withContext(Dispatchers.IO) {
                val transfer = Transfer.create(
                    TransferCreateParams.builder()
                        .setAmount((payout.amount.multiply(BigDecimal("100"))).toLong()) // Convertir a centavos
                        .setCurrency("usd")
                        .setDestination(stripeAccountId)
                        .setDescription("Trend Creator Partner Payout - ${payout.payoutMonth}")
                        .setMetadata(mapOf(
                            "trend_payout_id" to payout.id.toString(),
                            "trend_user_id" to payout.userId.toString(),
                            "payout_month" to payout.payoutMonth.toString()
                        ))
                        .build()
                )
                
                // Actualizar payout con ID de Stripe
                val updatedPayout = payout.copy(
                    status = PayoutStatus.PROCESSING,
                    stripeTransferId = transfer.id
                )
                payoutRepository.save(updatedPayout)
                
                logger.info("✅ Stripe transfer created: ${transfer.id} for payout ${payout.id}")
            }
        } catch (e: Exception) {
            logger.error("❌ Stripe transfer failed for payout ${payout.id}: ${e.message}")
            
            // Marcar como fallido
            val failedPayout = payout.copy(
                status = PayoutStatus.FAILED,
                failureReason = e.message
            )
            payoutRepository.save(failedPayout)
        }
    }
}

// ===== CONTROLADOR REST =====

@RestController
@RequestMapping("/api/v1/monetization")
@CrossOrigin(origins = ["http://localhost:5173", "https://trend.app"])
class MonetizationController(
    private val monetizationService: MonetizationService
) {
    private val logger = LoggerFactory.getLogger(MonetizationController::class.java)
    
    @PostMapping("/join-program")
    suspend fun joinProgram(
        @RequestBody request: JoinProgramRequest,
        authentication: Authentication
    ): ResponseEntity<JoinProgramResponse> {
        return try {
            val userId = UUID.fromString(authentication.name) // En producción, extraer del JWT
            val response = monetizationService.joinProgram(userId, request)
            ResponseEntity.ok(response)
        } catch (e: IllegalStateException) {
            ResponseEntity.badRequest().body(
                JoinProgramResponse(
                    stripeOnboardingUrl = "",
                    partnerId = UUID.randomUUID(),
                    message = e.message ?: "Application failed"
                )
            )
        } catch (e: Exception) {
            logger.error("❌ Join program error: ${e.message}")
            ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build()
        }
    }
    
    @GetMapping("/dashboard")
    suspend fun getDashboard(authentication: Authentication): ResponseEntity<MonetizationDashboard> {
        return try {
            val userId = UUID.fromString(authentication.name)
            val dashboard = monetizationService.getDashboard(userId)
            ResponseEntity.ok(dashboard)
        } catch (e: Exception) {
            logger.error("❌ Dashboard error: ${e.message}")
            ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build()
        }
    }
    
    @GetMapping("/health")
    fun healthCheck(): ResponseEntity<Map<String, Any>> {
        return ResponseEntity.ok(mapOf(
            "status" to "healthy",
            "service" to "monetization-service",
            "version" to "1.0.0",
            "stripe_connected" to true,
            "timestamp" to LocalDateTime.now()
        ))
    }
    
    // Webhook de Stripe para actualizar estados de pago
    @PostMapping("/webhooks/stripe")
    suspend fun handleStripeWebhook(@RequestBody payload: String): ResponseEntity<String> {
        logger.info("🔔 Received Stripe webhook")
        
        // En producción, validar signature del webhook
        // Procesar eventos de transferencias completadas/fallidas
        // Actualizar estados en monthly_payouts
        
        return ResponseEntity.ok("Webhook processed")
    }
}

// ===== CONFIGURACIÓN =====

@Configuration
class MonetizationConfig {
    
    @Bean
    fun corsConfigurer(): WebMvcConfigurer {
        return object : WebMvcConfigurer {
            override fun addCorsMappings(registry: CorsRegistry) {
                registry.addMapping("/api/v1/monetization/**")
                    .allowedOrigins("http://localhost:5173", "https://trend.app")
                    .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                    .allowedHeaders("*")
                    .allowCredentials(true)
            }
        }
    }
}