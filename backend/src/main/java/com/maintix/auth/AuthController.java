package com.maintix.auth;

import com.maintix.security.AuthenticatedUser;
import com.maintix.security.JwtService;
import com.maintix.user.User;
import com.maintix.user.UserDto;
import com.maintix.user.UserRepository;
import io.jsonwebtoken.Claims;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Auth", description = "Authentication endpoints")
public class AuthController {

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    public AuthController(UserRepository users, PasswordEncoder encoder, JwtService jwt) {
        this.users = users; this.encoder = encoder; this.jwt = jwt;
    }

    @PostMapping("/login")
    @Operation(summary = "Login with email + password")
    @Transactional(readOnly = true)
    public Map<String, Object> login(@Valid @RequestBody LoginRequest req, HttpServletResponse res) {
        User u = users.findByEmailIgnoreCase(req.email())
                .orElseThrow(() -> new BadCredentialsException("Invalid credentials"));
        if (!u.isActive() || !encoder.matches(req.password(), u.getPasswordHash())) {
            throw new BadCredentialsException("Invalid credentials");
        }
        return issueTokens(u, res);
    }

    @PostMapping("/refresh")
    @Operation(summary = "Refresh access token using refresh cookie")
    @Transactional(readOnly = true)
    public Map<String, Object> refresh(@CookieValue(name = "refresh_token", required = false) String refresh,
                                       @RequestBody(required = false) RefreshRequest body,
                                       HttpServletResponse res) {
        String token = refresh != null ? refresh : (body != null ? body.refreshToken() : null);
        if (token == null) throw new BadCredentialsException("Missing refresh token");
        try {
            Claims c = jwt.parse(token);
            if (!"refresh".equals(c.get("typ", String.class))) {
                throw new BadCredentialsException("Not a refresh token");
            }
            java.util.UUID userId = java.util.UUID.fromString(c.getSubject());
            User u = users.findById(userId).orElseThrow(() -> new BadCredentialsException("Unknown user"));
            // Extract org from refresh token claims
            String orgClaim = c.get("org", String.class);
            java.util.UUID orgId = (orgClaim != null && !orgClaim.isBlank()) ? java.util.UUID.fromString(orgClaim) : null;
            String access = jwt.generateAccessToken(u.getId(), u.getEmail(), u.getRole().name(), orgId);
            String newRefresh = jwt.generateRefreshToken(u.getId(), orgId);
            ResponseCookie cookie = ResponseCookie.from("refresh_token", newRefresh)
                    .path("/api/auth").httpOnly(true).secure(false).sameSite("Lax")
                    .maxAge(jwt.refreshTtlSeconds()).build();
            res.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
            return Map.of("accessToken", access, "expiresIn", jwt.accessTtlSeconds(), "user", UserDto.from(u));
        } catch (Exception e) {
            throw new BadCredentialsException("Invalid refresh token");
        }
    }

    @PostMapping("/logout")
    @Operation(summary = "Logout (clears refresh cookie)")
    public Map<String,Object> logout(HttpServletResponse res) {
        ResponseCookie clear = ResponseCookie.from("refresh_token", "")
                .path("/api/auth").httpOnly(true).maxAge(0).build();
        res.addHeader(HttpHeaders.SET_COOKIE, clear.toString());
        return Map.of("ok", true);
    }

    private Map<String, Object> issueTokens(User u, HttpServletResponse res) {
        java.util.UUID orgId = u.getOrganization() != null ? u.getOrganization().getId() : null;
        String access = jwt.generateAccessToken(u.getId(), u.getEmail(), u.getRole().name(), orgId);
        String refresh = jwt.generateRefreshToken(u.getId(), orgId);

        ResponseCookie cookie = ResponseCookie.from("refresh_token", refresh)
                .path("/api/auth").httpOnly(true).secure(false).sameSite("Lax")
                .maxAge(jwt.refreshTtlSeconds()).build();
        res.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());

        return Map.of(
            "accessToken", access,
            "expiresIn", jwt.accessTtlSeconds(),
            "user", UserDto.from(u)
        );
    }

    public record LoginRequest(String email, String password) {}
    public record RefreshRequest(String refreshToken) {}
}