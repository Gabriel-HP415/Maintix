package com.maintix.storage;

import com.maintix.config.MaintixProperties;
import io.minio.*;
import io.minio.errors.ErrorResponseException;
import io.minio.http.Method;
import io.minio.PutObjectArgs;
import io.minio.GetPresignedObjectUrlArgs;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.security.InvalidKeyException;
import java.security.NoSuchAlgorithmException;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

@Service
@Slf4j
public class StorageService {

    private final MaintixProperties props;
    private MinioClient client;

    public StorageService(MaintixProperties props) { this.props = props; }

    @PostConstruct
    public void init() {
        try {
            this.client = MinioClient.builder()
                    .endpoint(props.getMinio().getEndpoint())
                    .credentials(props.getMinio().getAccessKey(), props.getMinio().getSecretKey())
                    .build();
            ensureBucket();
        } catch (Exception e) {
            log.warn("MinIO init failed (running without object storage): {}", e.getMessage());
        }
    }

    private void ensureBucket() throws Exception {
        try {
            client.makeBucket(MakeBucketArgs.builder().bucket(props.getMinio().getBucket()).build());
        } catch (ErrorResponseException e) {
            if (!e.errorResponse().code().equals("BucketAlreadyExists")
                    && !e.errorResponse().code().equals("BucketAlreadyOwnedByYou")) {
                throw e;
            }
        }
    }

    public Map<String,Object> upload(MultipartFile file) throws IOException {
        if (client == null) {
            return Map.of("url", "https://placehold.co/600x400?text=Upload+Disabled",
                    "objectName", "disabled", "size", file.getSize());
        }
        String objectName = UUID.randomUUID() + "-" + safeName(file.getOriginalFilename());
        try {
            client.putObject(PutObjectArgs.builder()
                    .bucket(props.getMinio().getBucket())
                    .object(objectName)
                    .stream(file.getInputStream(), file.getSize(), -1)
                    .contentType(file.getContentType() == null ? "application/octet-stream" : file.getContentType())
                    .build());
            String url = client.getPresignedObjectUrl(GetPresignedObjectUrlArgs.builder()
                    .bucket(props.getMinio().getBucket())
                    .object(objectName)
                    .method(Method.GET)
                    .expiry(7, TimeUnit.DAYS)
                    .build());
            return Map.of("url", url, "objectName", objectName, "size", file.getSize());
        } catch (Exception e) {
            throw new IOException("Upload failed: " + e.getMessage(), e);
        }
    }

    private String safeName(String name) {
        if (name == null) return "file";
        return name.replaceAll("[^a-zA-Z0-9._-]", "_");
    }
}