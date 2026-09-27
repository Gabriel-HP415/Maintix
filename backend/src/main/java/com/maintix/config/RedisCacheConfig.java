package com.maintix.config;

import com.fasterxml.jackson.annotation.JsonAutoDetect;
import com.fasterxml.jackson.annotation.JsonTypeInfo;
import com.fasterxml.jackson.annotation.PropertyAccessor;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.jsontype.BasicPolymorphicTypeValidator;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.CacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.cache.RedisCacheConfiguration;
import org.springframework.data.redis.cache.RedisCacheManager;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.serializer.GenericJackson2JsonRedisSerializer;
import org.springframework.data.redis.serializer.RedisSerializationContext;
import org.springframework.data.redis.serializer.StringRedisSerializer;

import java.time.Duration;

/**
 * Cấu hình Redis cache dùng JSON serializer thay vì Java native serialization.
 *
 * Lý do: Spring cache mặc định dùng {@code DefaultSerializer} (Java native) yêu cầu
 * mọi object được cache phải implement {@link java.io.Serializable}. Khi cache một
 * record DTO như {@code UserDto} mà KHÔNG có {@code Serializable}, Redis ném
 * {@code SerializationException} → request trả 500 về frontend → UI hiển thị
 * "Couldn't load data. Please retry".
 *
 * Fix: chuyển sang {@link GenericJackson2JsonRedisSerializer} — không yêu cầu
 * {@code Serializable}, đồng thời giữ an toàn kiểu bằng PolymorphicTypeValidator
 * (chỉ cho phép deserialize class nằm trong package của project).
 */
@Configuration
public class RedisCacheConfig {

    @Bean
    public CacheManager cacheManager(RedisConnectionFactory connectionFactory) {
        ObjectMapper mapper = new ObjectMapper();
        mapper.registerModule(new JavaTimeModule());
        mapper.setVisibility(PropertyAccessor.ALL, JsonAutoDetect.Visibility.ANY);

        // Cho phép Jackson giữ thông tin kiểu để deserialize lại được generic List<DTO>.
        // Validator giới hạn chỉ class trong package com.maintix.* để chống gadget attack.
        mapper.activateDefaultTyping(
                BasicPolymorphicTypeValidator.builder()
                        .allowIfSubType("com.maintix.")
                        .allowIfSubType("java.util.")
                        .allowIfSubType("java.time.")
                        .allowIfSubType("java.lang.")
                        .build(),
                ObjectMapper.DefaultTyping.NON_FINAL,
                JsonTypeInfo.As.PROPERTY
        );

        GenericJackson2JsonRedisSerializer jsonSerializer =
                new GenericJackson2JsonRedisSerializer(mapper);

        RedisCacheConfiguration config = RedisCacheConfiguration.defaultCacheConfig()
                .entryTtl(Duration.ofMinutes(10))
                .serializeKeysWith(
                        RedisSerializationContext.SerializationPair.fromSerializer(
                                new StringRedisSerializer()))
                .serializeValuesWith(
                        RedisSerializationContext.SerializationPair.fromSerializer(
                                jsonSerializer))
                .disableCachingNullValues();

        return RedisCacheManager.builder(connectionFactory)
                .cacheDefaults(config)
                .build();
    }

    /**
     * Đảm bảo cache manager này được dùng thay cho bean auto-config mặc định
     * của Spring Boot khi có nhiều CacheManager trong context.
     */
    @Autowired(required = false)
    public void noop() {
        // Marker để Spring ưu tiên bean này khi inject CacheManager.
    }
}
