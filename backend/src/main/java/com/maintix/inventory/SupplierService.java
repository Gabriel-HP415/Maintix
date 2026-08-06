package com.maintix.inventory;

import com.maintix.common.BadRequestException;
import com.maintix.common.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class SupplierService {
    private final SupplierRepository repo;

    @Transactional(readOnly = true)
    public List<SupplierDto> list(Boolean activeOnly) {
        List<Supplier> all = activeOnly != null && activeOnly
                ? repo.findAllActive()
                : repo.findAll();
        return all.stream().map(SupplierDto::from).toList();
    }

    @Transactional(readOnly = true)
    public SupplierDto get(UUID id) {
        return repo.findById(id)
                .map(SupplierDto::from)
                .orElseThrow(() -> new NotFoundException("Supplier not found"));
    }

    public SupplierDto create(SupplierDto dto) {
        if (repo.existsByCodeIgnoreCase(dto.code())) {
            throw new BadRequestException("Supplier code already exists");
        }
        Supplier s = Supplier.builder()
                .code(dto.code().toUpperCase())
                .name(dto.name())
                .contactName(dto.contactName())
                .email(dto.email())
                .phone(dto.phone())
                .address(dto.address())
                .taxId(dto.taxId())
                .notes(dto.notes())
                .active(true)
                .build();
        return SupplierDto.from(repo.save(s));
    }

    public SupplierDto update(UUID id, SupplierDto dto) {
        Supplier s = repo.findById(id)
                .orElseThrow(() -> new NotFoundException("Supplier not found"));
        if (dto.code() != null && !dto.code().equalsIgnoreCase(s.getCode())) {
            if (repo.existsByCodeIgnoreCaseAndIdNot(dto.code(), id)) {
                throw new BadRequestException("Supplier code already exists");
            }
            s.setCode(dto.code().toUpperCase());
        }
        if (dto.name() != null)        s.setName(dto.name());
        if (dto.contactName() != null) s.setContactName(dto.contactName());
        if (dto.email() != null)       s.setEmail(dto.email());
        if (dto.phone() != null)       s.setPhone(dto.phone());
        if (dto.address() != null)     s.setAddress(dto.address());
        if (dto.taxId() != null)       s.setTaxId(dto.taxId());
        if (dto.notes() != null)       s.setNotes(dto.notes());
        s.setActive(dto.active());
        return SupplierDto.from(repo.save(s));
    }

    public void delete(UUID id) {
        if (!repo.existsById(id)) throw new NotFoundException("Supplier not found");
        repo.deleteById(id);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> summary() {
        long total = repo.count();
        long active = repo.findAll().stream().filter(Supplier::isActive).count();
        return Map.of("total", total, "active", active);
    }
}