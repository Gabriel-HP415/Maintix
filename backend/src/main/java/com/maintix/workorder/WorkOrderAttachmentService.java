package com.maintix.workorder;

import com.maintix.common.BadRequestException;
import com.maintix.common.NotFoundException;
import com.maintix.storage.StorageService;
import com.maintix.user.User;
import com.maintix.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class WorkOrderAttachmentService {

    private final WorkOrderRepository workOrders;
    private final WorkOrderAttachmentRepository repo;
    private final StorageService storage;
    private final UserRepository userRepo;

    @Transactional(readOnly = true)
    public List<WorkOrderAttachmentDto> list(UUID workOrderId) {
        return repo.findByWorkOrder_IdOrderByCreatedAtDesc(workOrderId).stream()
                .map(WorkOrderAttachmentDto::from)
                .toList();
    }

    public WorkOrderAttachmentDto upload(UUID workOrderId, MultipartFile file, String kind, UUID actorId)
            throws IOException {
        if (file == null || file.isEmpty()) throw new BadRequestException("File required");
        WorkOrder wo = workOrders.findById(workOrderId)
                .orElseThrow(() -> new NotFoundException("Work order not found"));
        Map<String, Object> upload = storage.upload(file);
        User uploader = actorId != null ? userRepo.findById(actorId).orElse(null) : null;
        WorkOrderAttachment a = WorkOrderAttachment.builder()
                .workOrder(wo)
                .fileName(file.getOriginalFilename() == null ? "file" : file.getOriginalFilename())
                .contentType(file.getContentType() == null ? "application/octet-stream" : file.getContentType())
                .sizeBytes(file.getSize())
                .storageKey((String) upload.getOrDefault("objectName", ""))
                .publicUrl((String) upload.getOrDefault("url", null))
                .kind(kind == null ? "PHOTO" : kind.toUpperCase())
                .uploadedBy(uploader)
                .build();
        return WorkOrderAttachmentDto.from(repo.save(a));
    }

    public void delete(UUID workOrderId, UUID attachmentId) {
        WorkOrderAttachment a = repo.findById(attachmentId)
                .orElseThrow(() -> new NotFoundException("Attachment not found"));
        if (!a.getWorkOrder().getId().equals(workOrderId)) {
            throw new BadRequestException("Attachment does not belong to this work order");
        }
        repo.deleteById(attachmentId);
    }
}