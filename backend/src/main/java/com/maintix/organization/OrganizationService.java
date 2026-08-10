package com.maintix.organization;

import com.maintix.common.BadRequestException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class OrganizationService {

    private final OrganizationRepository repo;

    public OrganizationDto getById(UUID id) {
        return repo.findById(id)
                .map(OrganizationDto::from)
                .orElseThrow(() -> new BadRequestException("Organization not found"));
    }

    public OrganizationDto getBySlug(String slug) {
        return repo.findBySlug(slug)
                .map(OrganizationDto::from)
                .orElseThrow(() -> new BadRequestException("Organization not found"));
    }

    @Transactional(readOnly = true)
    public OrganizationDto getCurrentOrganization(UUID orgId) {
        if (orgId == null) {
            throw new BadRequestException("No organization context");
        }
        return repo.findById(orgId)
                .map(OrganizationDto::from)
                .orElseThrow(() -> new BadRequestException("Organization not found"));
    }

    public OrganizationDto create(CreateOrgRequest req) {
        String slug = generateSlug(req.name());

        if (repo.existsBySlug(slug)) {
            throw new BadRequestException("Organization slug already exists: " + slug);
        }

        Organization org = Organization.builder()
                .name(req.name())
                .slug(slug)
                .industry(req.industry())
                .phone(req.phone())
                .address(req.address())
                .employeeCount(req.employeeCount())
                .maintTeamSize(req.maintTeamSize())
                .active(true)
                .build();

        return OrganizationDto.from(repo.save(org));
    }

    public OrganizationDto update(UUID id, OrganizationDto dto) {
        Organization org = repo.findById(id)
                .orElseThrow(() -> new BadRequestException("Organization not found"));

        if (dto.name() != null) {
            org.setName(dto.name());
        }
        if (dto.industry() != null) {
            org.setIndustry(dto.industry());
        }
        if (dto.phone() != null) {
            org.setPhone(dto.phone());
        }
        if (dto.address() != null) {
            org.setAddress(dto.address());
        }
        if (dto.employeeCount() != null) {
            org.setEmployeeCount(dto.employeeCount());
        }
        if (dto.maintTeamSize() != null) {
            org.setMaintTeamSize(dto.maintTeamSize());
        }

        return OrganizationDto.from(repo.save(org));
    }

    public Organization findByIdEntity(UUID id) {
        return repo.findById(id).orElse(null);
    }

    /**
     * Generates a URL-safe slug from the organization name.
     * e.g. "Acme Manufacturing Corp" → "acme-manufacturing-corp"
     */
    public String generateSlug(String name) {
        if (name == null || name.isBlank()) {
            throw new BadRequestException("Organization name cannot be empty");
        }
        return name.toLowerCase()
                .trim()
                .replaceAll("[^a-z0-9\\s-]", "")
                .replaceAll("\\s+", "-")
                .replaceAll("-+", "-")
                .substring(0, Math.min(name.length(), 100));
    }

    public record CreateOrgRequest(
        String name,
        String industry,
        String phone,
        String address,
        String employeeCount,
        String maintTeamSize
    ) {}
}
