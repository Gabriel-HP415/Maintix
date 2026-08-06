package com.maintix.workorder;

import jakarta.validation.constraints.*;

import java.time.Instant;
import java.util.UUID;

public record WorkOrderAttachmentDto(
        UUID id,
        UUID workOrderId,
        @NotBlank @Size(max = 300) String fileName,
        @NotBlank @Size(max = 120) String contentType,
        @NotNull @Min(0) Long sizeBytes,
        @NotBlank @Size(max = 500) String storageKey,
        @Size(max = 500) String publicUrl,
        @NotBlank String kind,
        UUID uploadedById,
        String uploadedByName,
        Instant createdAt
) {
    public static WorkOrderAttachmentDto from(WorkOrderAttachment a) {
        return new WorkOrderAttachmentDto(
                a.getId(),
                a.getWorkOrder() == null ? null : a.getWorkOrder().getId(),
                a.getFileName(),
                a.getContentType(),
                a.getSizeBytes(),
                a.getStorageKey(),
                a.getPublicUrl(),
                a.getKind(),
                a.getUploadedBy() == null ? null : a.getUploadedBy().getId(),
                a.getUploadedBy() == null ? null : a.getUploadedBy().getFullName(),
                a.getCreatedAt()
        );
    }
}