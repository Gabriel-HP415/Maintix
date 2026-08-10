package com.maintix.auth;

import com.maintix.common.BadRequestException;
import com.maintix.department.Department;
import com.maintix.department.DepartmentRepository;
import com.maintix.organization.Organization;
import com.maintix.organization.OrganizationDto;
import com.maintix.organization.OrganizationRepository;
import com.maintix.organization.OrganizationService;
import com.maintix.security.JwtService;
import com.maintix.user.User;
import com.maintix.user.UserDto;
import com.maintix.user.UserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

/**
 * Organization + first admin registration endpoint.
 * Creates a new tenant with all required schema metadata and bootstraps the
 * first ADMIN user for that tenant. After successful registration the user
 * is automatically logged in (issueTokens equivalent).
 */
@RestController
@RequestMapping("/api/auth")
@Tag(name = "Auth")
@RequiredArgsConstructor
public class RegistrationController {

    private final OrganizationRepository orgRepo;
    private final OrganizationService orgService;
    private final UserRepository userRepo;
    private final DepartmentRepository deptRepo;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    @PostMapping("/register-organization")
    @Operation(summary = "Create a new organization with its first admin user")
    @Transactional
    public Map<String, Object> registerOrganization(
            @Valid @RequestBody RegisterRequest req,
            HttpServletResponse res) {

        // 1. Validate uniqueness
        if (orgRepo.existsByName(req.organizationName())) {
            throw new BadRequestException("An organization with this name already exists");
        }
        if (userRepo.existsByEmailIgnoreCase(req.adminEmail())) {
            throw new BadRequestException("This email is already registered");
        }

        // 2. Create the organization
        Organization org = Organization.builder()
                .name(req.organizationName().trim())
                .slug(orgService.generateSlug(req.organizationName()))
                .industry(req.industry())
                .phone(req.phone())
                .address(req.address())
                .employeeCount(req.employeeCount())
                .maintTeamSize(req.maintTeamSize())
                .active(true)
                .build();
        org = orgRepo.save(org);

        // 3. Create a default "Maintenance" department for the new org
        Department maintenanceDept = Department.builder()
                .name("Maintenance")
                .description("Default maintenance department")
                .icon("build")
                .employeeCount(0)
                .equipmentCount(0)
                .organization(org)
                .version(0L)
                .build();
        maintenanceDept = deptRepo.save(maintenanceDept);

        // 4. Create the first ADMIN user
        User admin = User.builder()
                .email(req.adminEmail().toLowerCase())
                .passwordHash(encoder.encode(req.adminPassword()))
                .fullName(req.adminFullName().trim())
                .phone(req.adminPhone())
                .role(User.Role.ADMIN)
                .department(maintenanceDept)
                .organization(org)
                .jobTitle("Organization Administrator")
                .active(true)
                .build();
        admin = userRepo.save(admin);

        // 5. Issue tokens (login the admin)
        String access = jwt.generateAccessToken(admin.getId(), admin.getEmail(), admin.getRole().name(), org.getId());
        String refresh = jwt.generateRefreshToken(admin.getId(), org.getId());
        ResponseCookie cookie = ResponseCookie.from("refresh_token", refresh)
                .path("/api/auth").httpOnly(true).secure(false).sameSite("Lax")
                .maxAge(jwt.refreshTtlSeconds()).build();
        res.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());

        return Map.of(
                "accessToken", access,
                "expiresIn", jwt.accessTtlSeconds(),
                "user", UserDto.from(admin),
                "organization", OrganizationDto.from(org),
                "message", "Workspace ready. Welcome to Maintix!"
        );
    }

    public record RegisterRequest(
            // Organization
            @NotBlank @Size(max = 200) String organizationName,
            @Size(max = 50) String industry,
            @Size(max = 30) String phone,
            @Size(max = 300) String address,
            @Pattern(regexp = "small|medium|large", message = "Must be small, medium, or large") String employeeCount,
            @Pattern(regexp = "1-5|6-20|21-50|50\\+", message = "Invalid team size") String maintTeamSize,

            // Admin user
            @NotBlank @Size(max = 150) String adminFullName,
            @NotBlank @Email @Size(max = 150) String adminEmail,
            @Size(max = 30) String adminPhone,
            @NotBlank @Size(min = 12, max = 100, message = "Password must be at least 12 characters") String adminPassword
    ) {}
}
