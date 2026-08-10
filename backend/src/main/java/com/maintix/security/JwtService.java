package com.maintix.security;

import com.maintix.config.MaintixProperties;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.Map;
import java.util.UUID;

@Component
public class JwtService {

    private final MaintixProperties props;
    private final SecretKey key;

    public JwtService(MaintixProperties props) {
        this.props = props;
        byte[] keyBytes = props.getJwt().getSecret().getBytes(StandardCharsets.UTF_8);
        if (keyBytes.length < 32) {
            byte[] padded = new byte[32];
            System.arraycopy(keyBytes, 0, padded, 0, keyBytes.length);
            keyBytes = padded;
        }
        this.key = Keys.hmacShaKeyFor(keyBytes);
    }

    public String generateAccessToken(UUID userId, String email, String role, UUID organizationId) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(userId.toString())
                .claims(Map.of(
                        "email", email,
                        "role", role,
                        "org", organizationId != null ? organizationId.toString() : "",
                        "typ", "access"
                ))
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusSeconds(props.getJwt().getAccessTtlMin() * 60)))
                .signWith(key)
                .compact();
    }

    public String generateRefreshToken(UUID userId, UUID organizationId) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(userId.toString())
                .claims(Map.of(
                        "typ", "refresh",
                        "org", organizationId != null ? organizationId.toString() : "",
                        "jti", UUID.randomUUID().toString()
                ))
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusSeconds(props.getJwt().getRefreshTtlDays() * 86400L)))
                .signWith(key)
                .compact();
    }

    public Claims parse(String token) {
        return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
    }

    public long accessTtlSeconds() { return props.getJwt().getAccessTtlMin() * 60; }
    public long refreshTtlSeconds() { return props.getJwt().getRefreshTtlDays() * 86400L; }
}