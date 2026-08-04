package com.maintix.storage;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Map;

@RestController
@RequestMapping("/api/files")
@Tag(name = "Files", description = "MinIO-backed file uploads")
public class StorageController {

    private final StorageService service;

    public StorageController(StorageService service) { this.service = service; }

    @PostMapping("/upload")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    @Operation(summary = "Upload a file (returns presigned URL)")
    public Map<String,Object> upload(@RequestParam("file") MultipartFile file) throws IOException {
        return service.upload(file);
    }
}