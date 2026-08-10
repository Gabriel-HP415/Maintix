package com.maintix.department;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.UUID;

public interface DepartmentRepository extends JpaRepository<Department, UUID>,
                                          JpaSpecificationExecutor<Department> {

    List<Department> findByParent_Id(UUID parentId);
    List<Department> findByParentIsNull();
    List<Department> findByOrganization_Id(UUID organizationId);
    long countByParent_Id(UUID parentId);
    boolean existsByNameIgnoreCaseAndParent_Id(String name, UUID parentId);
    boolean existsByNameIgnoreCaseAndOrganization_IdAndParent_Id(String name, UUID orgId, UUID parentId);
    boolean existsByNameIgnoreCaseAndOrganization_IdAndParent_IsNull(String name, UUID orgId);
}
