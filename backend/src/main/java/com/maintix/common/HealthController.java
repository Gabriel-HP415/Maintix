package com.maintix.common;

import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

@RestController
@RequestMapping("/api/health")
@Tag(name = "Health")
public class HealthController {

    @GetMapping
    public Map<String, Object> health() {
        return Map.of(
            "status", "UP",
            "service", "maintix-backend",
            "profile", System.getenv().getOrDefault("SPRING_PROFILES_ACTIVE", "default"),
            "version", "1.0.0",
            "timestamp", Instant.now().toString()
        );
    }
}