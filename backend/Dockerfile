# syntax=docker/dockerfile:1.7
# ─────────────────────────────────────────────────────────────
# Stage 1 — Build (Maven + JDK 21, layer-cached deps)
# ─────────────────────────────────────────────────────────────
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /workspace

# Cache dependencies first so source changes don't bust the layer
COPY pom.xml .
RUN mvn -B -ntp -e -DskipTests dependency:go-offline

COPY src ./src
RUN mvn -B -ntp -DskipTests package \
 && cp target/maintix-backend.jar target/app.jar

# ─────────────────────────────────────────────────────────────
# Stage 2 — Runtime (distroless-style minimal JRE)
# ─────────────────────────────────────────────────────────────
FROM eclipse-temurin:21-jre-alpine AS runtime

# Non-root user for least-privilege
RUN addgroup -S app && adduser -S -G app app

# Tools required by the healthcheck
RUN apk add --no-cache curl tini

WORKDIR /app

# Copy the executable jar
COPY --from=build /workspace/target/app.jar /app/app.jar

# Pre-create writable dirs and grant to non-root user
RUN mkdir -p /app/logs /app/tmp \
 && chown -R app:app /app

USER app

ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75.0 -XX:+ExitOnOutOfMemoryError -Djava.security.egd=file:/dev/./urandom" \
    SPRING_PROFILES_ACTIVE=prod \
    SERVER_PORT=8080 \
    TZ=UTC

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=5 \
  CMD curl -fsS http://localhost:8080/api/health || exit 1

# tini reaps zombies and forwards signals (PID 1 best practice)
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["sh", "-c", "exec java $JAVA_TOOL_OPTIONS -jar /app/app.jar --server.port=${SERVER_PORT}"]