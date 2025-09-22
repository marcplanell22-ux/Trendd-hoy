/**
 * User Service - Gestión completa de usuarios con APIs de configuración
 * Microservicio en Kotlin para perfil, notificaciones y seguridad
 */

package com.trend.userservice

import org.springframework.boot.autoconfigure.SpringBootApplication
import org.springframework.boot.runApplication
import org.springframework.web.bind.annotation.*
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Modifying
import org.springframework.data.jpa.repository.Query
import org.springframework.http.ResponseEntity
import org.springframework.http.HttpStatus
import org.springframework.security.core.Authentication
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder
import org.slf4j.LoggerFactory
import java.time.LocalDateTime
import java.util.*
import javax.persistence.*
import javax.validation.Valid
import javax.validation.constraints.*

// ===== CONFIGURACIÓN =====

@SpringBootApplication
class UserServiceApplication

fun main(args: Array<String>) {
    runApplication<UserServiceApplication>(*args)
}

// ===== MODELOS DE DATOS =====

@Entity
@Table(name = "users")
data class User(
    @Id
    @Column(name = "id")
    val id: UUID = UUID.randomUUID(),
    
    @Column(name = "username", unique = true, nullable = false)
    var username: String,
    
    @Column(name = "email", unique = true, nullable = false)
    var email: String,
    
    @Column(name = "password_hash", nullable = false)
    var passwordHash: String,
    
    @Column(name = "bio", length = 500)
    var bio: String? = null,
    
    @Column(name = "profile_picture")
    var profilePicture: String? = null,
    
    @Column(name = "verified")
    var verified: Boolean = false,
    
    @Column(name = "role")
    var role: String = "user", // 'user', 'admin', 'moderator'
    
    @Column(name = "created_at")
    val createdAt: LocalDateTime = LocalDateTime.now(),
    
    @Column(name = "updated_at")
    var updatedAt: LocalDateTime = LocalDateTime.now()
)

@Entity
@Table(name = "user_notification_settings")
data class NotificationSettings(
    @Id
    @Column(name = "user_id")
    val userId: UUID,
    
    @Column(name = "likes_notifications")
    var likesNotifications: Boolean = true,
    
    @Column(name = "comments_notifications")
    var commentsNotifications: Boolean = true,
    
    @Column(name = "followers_notifications")
    var followersNotifications: Boolean = true,
    
    @Column(name = "collaboration_invites")
    var collaborationInvites: Boolean = true,
    
    @Column(name = "trending_alerts")
    var trendingAlerts: Boolean = true,
    
    @Column(name = "email_notifications")
    var emailNotifications: Boolean = false,
    
    @Column(name = "push_notifications")
    var pushNotifications: Boolean = true,
    
    @Column(name = "created_at")
    val createdAt: LocalDateTime = LocalDateTime.now(),
    
    @Column(name = "updated_at")
    var updatedAt: LocalDateTime = LocalDateTime.now()
)

// ===== REPOSITORIOS =====

interface UserRepository : JpaRepository<User, UUID> {
    fun findByUsername(username: String): User?
    fun findByEmail(email: String): User?
    
    @Modifying
    @Query("UPDATE User u SET u.username = :username, u.bio = :bio, u.updatedAt = CURRENT_TIMESTAMP WHERE u.id = :userId")
    fun updateProfile(userId: UUID, username: String, bio: String?): Int
    
    @Modifying
    @Query("UPDATE User u SET u.passwordHash = :passwordHash, u.updatedAt = CURRENT_TIMESTAMP WHERE u.id = :userId")
    fun updatePassword(userId: UUID, passwordHash: String): Int
}

interface NotificationSettingsRepository : JpaRepository<NotificationSettings, UUID> {
    fun findByUserId(userId: UUID): NotificationSettings?
}

// ===== MODELOS DE API =====

data class UpdateProfileRequest(
    @field:NotBlank(message = "Username cannot be blank")
    @field:Size(min = 3, max = 30, message = "Username must be between 3 and 30 characters")
    val username: String,
    
    @field:Size(max = 500, message = "Bio cannot exceed 500 characters")
    val bio: String? = null
)

data class NotificationSettingsRequest(
    val likesNotifications: Boolean = true,
    val commentsNotifications: Boolean = true,
    val followersNotifications: Boolean = true,
    val collaborationInvites: Boolean = true,
    val trendingAlerts: Boolean = true,
    val emailNotifications: Boolean = false,
    val pushNotifications: Boolean = true
)

data class ChangePasswordRequest(
    @field:NotBlank(message = "Current password is required")
    val currentPassword: String,
    
    @field:NotBlank(message = "New password is required")
    @field:Size(min = 8, message = "New password must be at least 8 characters")
    val newPassword: String
)

data class UserProfileResponse(
    val id: UUID,
    val username: String,
    val email: String,
    val bio: String?,
    val profilePicture: String?,
    val verified: Boolean,
    val role: String,
    val createdAt: LocalDateTime,
    val followerCount: Int = 0,
    val followingCount: Int = 0,
    val contentCount: Int = 0
)

// ===== SERVICIO PRINCIPAL =====

@Service
class UserService(
    private val userRepository: UserRepository,
    private val notificationSettingsRepository: NotificationSettingsRepository,
    private val passwordEncoder: BCryptPasswordEncoder = BCryptPasswordEncoder()
) {
    private val logger = LoggerFactory.getLogger(UserService::class.java)
    
    // ===== GESTIÓN DE PERFIL =====
    
    @Transactional
    suspend fun updateProfile(userId: UUID, request: UpdateProfileRequest): UserProfileResponse {
        logger.info("📝 Updating profile for user $userId: ${request.username}")
        
        // Verificar que el usuario existe
        val user = userRepository.findById(userId).orElseThrow {
            IllegalArgumentException("User not found")
        }
        
        // Verificar que el nuevo username no esté en uso por otro usuario
        if (request.username != user.username) {
            val existingUser = userRepository.findByUsername(request.username)
            if (existingUser != null && existingUser.id != userId) {
                throw IllegalArgumentException("Username already taken")
            }
        }
        
        // Actualizar perfil
        val updatedRows = userRepository.updateProfile(userId, request.username, request.bio)
        
        if (updatedRows == 0) {
            throw IllegalStateException("Failed to update profile")
        }
        
        // Obtener datos actualizados
        val updatedUser = userRepository.findById(userId).get()
        
        logger.info("✅ Profile updated successfully for user $userId")
        
        return UserProfileResponse(
            id = updatedUser.id,
            username = updatedUser.username,
            email = updatedUser.email,
            bio = updatedUser.bio,
            profilePicture = updatedUser.profilePicture,
            verified = updatedUser.verified,
            role = updatedUser.role,
            createdAt = updatedUser.createdAt,
            followerCount = getFollowerCount(userId),
            followingCount = getFollowingCount(userId),
            contentCount = getContentCount(userId)
        )
    }
    
    // ===== GESTIÓN DE NOTIFICACIONES =====
    
    suspend fun getNotificationSettings(userId: UUID): NotificationSettings {
        logger.info("📱 Getting notification settings for user $userId")
        
        return notificationSettingsRepository.findByUserId(userId)
            ?: createDefaultNotificationSettings(userId)
    }
    
    @Transactional
    suspend fun updateNotificationSettings(userId: UUID, request: NotificationSettingsRequest): NotificationSettings {
        logger.info("🔔 Updating notification settings for user $userId")
        
        val settings = notificationSettingsRepository.findByUserId(userId)
            ?: createDefaultNotificationSettings(userId)
        
        // Actualizar todas las preferencias
        val updatedSettings = settings.copy(
            likesNotifications = request.likesNotifications,
            commentsNotifications = request.commentsNotifications,
            followersNotifications = request.followersNotifications,
            collaborationInvites = request.collaborationInvites,
            trendingAlerts = request.trendingAlerts,
            emailNotifications = request.emailNotifications,
            pushNotifications = request.pushNotifications,
            updatedAt = LocalDateTime.now()
        )
        
        val savedSettings = notificationSettingsRepository.save(updatedSettings)
        
        logger.info("✅ Notification settings updated for user $userId")
        
        return savedSettings
    }
    
    private suspend fun createDefaultNotificationSettings(userId: UUID): NotificationSettings {
        logger.info("🆕 Creating default notification settings for user $userId")
        
        val defaultSettings = NotificationSettings(userId = userId)
        return notificationSettingsRepository.save(defaultSettings)
    }
    
    // ===== GESTIÓN DE SEGURIDAD =====
    
    @Transactional
    suspend fun changePassword(userId: UUID, request: ChangePasswordRequest): String {
        logger.info("🔐 Changing password for user $userId")
        
        val user = userRepository.findById(userId).orElseThrow {
            IllegalArgumentException("User not found")
        }
        
        // Verificar contraseña actual
        if (!passwordEncoder.matches(request.currentPassword, user.passwordHash)) {
            throw IllegalArgumentException("Current password is incorrect")
        }
        
        // Hash nueva contraseña
        val newPasswordHash = passwordEncoder.encode(request.newPassword)
        
        // Actualizar en base de datos
        val updatedRows = userRepository.updatePassword(userId, newPasswordHash)
        
        if (updatedRows == 0) {
            throw IllegalStateException("Failed to update password")
        }
        
        logger.info("✅ Password changed successfully for user $userId")
        
        return "Password updated successfully"
    }
    
    // ===== MÉTODOS AUXILIARES =====
    
    private suspend fun getFollowerCount(userId: UUID): Int {
        // En producción, esto consultaría la tabla user_follows
        return (100..50000).random()
    }
    
    private suspend fun getFollowingCount(userId: UUID): Int {
        // En producción, esto consultaría la tabla user_follows
        return (50..2000).random()
    }
    
    private suspend fun getContentCount(userId: UUID): Int {
        // En producción, esto consultaría la tabla de contenido
        return (5..500).random()
    }
}

// ===== CONTROLADOR REST =====

@RestController
@RequestMapping("/api/v1/users")
@CrossOrigin(origins = ["http://localhost:5173", "https://trend.app"])
class UserController(
    private val userService: UserService
) {
    private val logger = LoggerFactory.getLogger(UserController::class.java)
    
    @PutMapping("/me/profile")
    suspend fun updateProfile(
        @Valid @RequestBody request: UpdateProfileRequest,
        authentication: Authentication
    ): ResponseEntity<UserProfileResponse> {
        return try {
            val userId = UUID.fromString(authentication.name) // En producción, extraer del JWT
            val updatedProfile = userService.updateProfile(userId, request)
            ResponseEntity.ok(updatedProfile)
        } catch (e: IllegalArgumentException) {
            logger.error("❌ Profile update failed: ${e.message}")
            ResponseEntity.badRequest().body(null)
        } catch (e: Exception) {
            logger.error("❌ Profile update error: ${e.message}")
            ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(null)
        }
    }
    
    @GetMapping("/me/notifications")
    suspend fun getNotificationSettings(authentication: Authentication): ResponseEntity<NotificationSettings> {
        return try {
            val userId = UUID.fromString(authentication.name)
            val settings = userService.getNotificationSettings(userId)
            ResponseEntity.ok(settings)
        } catch (e: Exception) {
            logger.error("❌ Error getting notification settings: ${e.message}")
            ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(null)
        }
    }
    
    @PutMapping("/me/notifications")
    suspend fun updateNotificationSettings(
        @Valid @RequestBody request: NotificationSettingsRequest,
        authentication: Authentication
    ): ResponseEntity<NotificationSettings> {
        return try {
            val userId = UUID.fromString(authentication.name)
            val updatedSettings = userService.updateNotificationSettings(userId, request)
            ResponseEntity.ok(updatedSettings)
        } catch (e: Exception) {
            logger.error("❌ Error updating notification settings: ${e.message}")
            ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(null)
        }
    }
    
    @PostMapping("/me/password")
    suspend fun changePassword(
        @Valid @RequestBody request: ChangePasswordRequest,
        authentication: Authentication
    ): ResponseEntity<Map<String, String>> {
        return try {
            val userId = UUID.fromString(authentication.name)
            val message = userService.changePassword(userId, request)
            ResponseEntity.ok(mapOf("message" to message))
        } catch (e: IllegalArgumentException) {
            logger.error("❌ Password change failed: ${e.message}")
            ResponseEntity.badRequest().body(mapOf("error" to e.message!!))
        } catch (e: Exception) {
            logger.error("❌ Password change error: ${e.message}")
            ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(mapOf("error" to "Internal server error"))
        }
    }
    
    @GetMapping("/me/profile")
    suspend fun getMyProfile(authentication: Authentication): ResponseEntity<UserProfileResponse> {
        return try {
            val userId = UUID.fromString(authentication.name)
            val user = userService.getUserProfile(userId)
            ResponseEntity.ok(user)
        } catch (e: Exception) {
            logger.error("❌ Error getting user profile: ${e.message}")
            ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(null)
        }
    }
    
    @GetMapping("/health")
    fun healthCheck(): ResponseEntity<Map<String, Any>> {
        return ResponseEntity.ok(mapOf(
            "status" to "healthy",
            "service" to "user-service",
            "version" to "2.0.0",
            "features" to listOf("profile-management", "notification-settings", "password-security"),
            "timestamp" to LocalDateTime.now()
        ))
    }
}

// ===== CONFIGURACIÓN =====

@Configuration
class UserServiceConfig {
    
    @Bean
    fun passwordEncoder(): BCryptPasswordEncoder {
        return BCryptPasswordEncoder(12) // Fuerza 12 para mayor seguridad
    }
    
    @Bean
    fun corsConfigurer(): WebMvcConfigurer {
        return object : WebMvcConfigurer {
            override fun addCorsMappings(registry: CorsRegistry) {
                registry.addMapping("/api/v1/users/**")
                    .allowedOrigins("http://localhost:5173", "https://trend.app")
                    .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                    .allowedHeaders("*")
                    .allowCredentials(true)
            }
        }
    }
}

// ===== EXTENSIÓN DEL SERVICIO =====

@Service
class UserService(
    // ... repositorios existentes ...
) {
    
    suspend fun getUserProfile(userId: UUID): UserProfileResponse {
        logger.info("👤 Getting profile for user $userId")
        
        val user = userRepository.findById(userId).orElseThrow {
            IllegalArgumentException("User not found")
        }
        
        return UserProfileResponse(
            id = user.id,
            username = user.username,
            email = user.email,
            bio = user.bio,
            profilePicture = user.profilePicture,
            verified = user.verified,
            role = user.role,
            createdAt = user.createdAt,
            followerCount = getFollowerCount(userId),
            followingCount = getFollowingCount(userId),
            contentCount = getContentCount(userId)
        )
    }
}