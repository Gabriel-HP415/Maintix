package com.maintix.tenant;

import com.maintix.security.JwtService;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.UUID;

/**
 * Extracts the organization ID from the JWT and sets it into TenantContext.
 * Runs BEFORE the request reaches any controller or service.
 *
 * The JWT payload includes:
 *   - "sub"  → user ID
 *   - "org"  → organization ID (UUID string)   ← this filter extracts it
 *   - "role" → user's role name
 *
 * If no JWT is present (public endpoints) the context stays null — callers must
 * handle that case explicitly (e.g. public /report endpoints).
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class TenantFilter extends OncePerRequestFilter {

    private final JwtService jwt;

    private static final String ORG_CLAIM = "org";

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        try {
            String authHeader = request.getHeader("Authorization");

            if (authHeader != null && authHeader.startsWith("Bearer ")) {
                String token = authHeader.substring(7);
                try {
                    Claims claims = jwt.parse(token);
                    String orgClaim = claims.get(ORG_CLAIM, String.class);

                    if (orgClaim != null && !orgClaim.isBlank()) {
                        UUID orgId = UUID.fromString(orgClaim);
                        TenantContext.setCurrentOrganizationId(orgId);
                        log.debug("TenantContext set to org={} for user={}", orgId, claims.getSubject());
                    }
                    // If org claim is missing, context stays null — callers must handle
                } catch (Exception e) {
                    log.debug("Could not extract org from JWT: {}", e.getMessage());
                }
            }

            filterChain.doFilter(request, response);
        } finally {
            TenantContext.clear();
        }
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        // Skip tenant extraction for fully public paths
        return path.startsWith("/api/auth/register-organization")
            || path.startsWith("/api/public/")
            || path.startsWith("/api/health")
            || path.startsWith("/swagger-ui")
            || path.startsWith("/v3/api-docs")
            || path.startsWith("/actuator")
            || path.startsWith("/ws");
    }
}
