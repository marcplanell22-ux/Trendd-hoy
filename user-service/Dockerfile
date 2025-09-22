# Multi-stage build para user-service optimizado para producción
FROM openjdk:17-jdk-slim as builder

# Instalar herramientas necesarias
RUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/*

# Configurar directorio de trabajo
WORKDIR /app

# Copiar archivos de configuración de Gradle
COPY build.gradle.kts settings.gradle.kts gradle.properties ./
COPY gradle/ gradle/
COPY gradlew ./

# Hacer ejecutable gradlew
RUN chmod +x gradlew

# Descargar dependencias (para cache de Docker layers)
RUN ./gradlew dependencies --no-daemon

# Copiar código fuente
COPY src/ src/

# Compilar aplicación
RUN ./gradlew build --no-daemon -x test

# ===== PRODUCTION STAGE =====
FROM openjdk:17-jre-slim as production

# Instalar dependencias runtime mínimas
RUN apt-get update && apt-get install -y \
    curl \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd -r trend && useradd -r -g trend trend

# Configurar directorio de trabajo
WORKDIR /app

# Copiar JAR desde builder stage
COPY --from=builder /app/build/libs/*.jar app.jar

# Crear directorios necesarios
RUN mkdir -p /app/logs \
    && chown -R trend:trend /app

# Configurar usuario no-root
USER trend

# Variables de entorno por defecto
ENV SPRING_PROFILES_ACTIVE=production
ENV SERVER_PORT=8081
ENV JAVA_OPTS="-Xms256m -Xmx512m -XX:+UseG1GC"

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -f http://localhost:${SERVER_PORT}/actuator/health || exit 1

# Exponer puertos
EXPOSE 8081 9090

# Comando por defecto
CMD ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]