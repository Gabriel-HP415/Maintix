package com.maintix.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Getter
@Setter
@Component
@ConfigurationProperties(prefix = "maintix")
public class MaintixProperties {
    private Jwt jwt = new Jwt();
    private Cors cors = new Cors();
    private Minio minio = new Minio();

    @Getter @Setter
    public static class Jwt {
        private String secret;
        private long accessTtlMin;
        private long refreshTtlDays;
    }
    @Getter @Setter
    public static class Cors {
        private String allowedOrigins;
    }
    @Getter @Setter
    public static class Minio {
        private String endpoint;
        private String accessKey;
        private String secretKey;
        private String bucket;
    }
}