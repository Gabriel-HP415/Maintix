package com.maintix.common;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
public class RootController {

    @GetMapping("/")
    public Map<String, String> root() {
        return Map.of(
            "service", "Maintix CMMS API",
            "status", "UP",
            "docs", "/swagger-ui.html",
            "health", "/api/health",
            "frontend", System.getenv().getOrDefault("FRONTEND_URL", "http://localhost:5173")
        );
    }

    @GetMapping("/error")
    public Map<String, Object> error() {
        return Map.of(
            "service", "Maintix CMMS API",
            "hint", "Visit / for service info, /swagger-ui.html for API docs"
        );
    }
}