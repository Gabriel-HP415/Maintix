package com.maintix.common;

import org.springframework.data.domain.Page;

import java.util.List;
import java.util.Map;

/**
 * Stable, frontend-friendly envelope for paginated payloads. Decouples the UI
 * from Spring's internal {@link Page} JSON shape (which serialises pageable
 * settings we don't want to leak to clients).
 */
public record PageResponse<T>(
        List<T> content,
        int number,
        int size,
        long totalElements,
        int totalPages,
        boolean first,
        boolean last,
        int numberOfElements,
        Map<String, Object> summary
) {
    public static <T> PageResponse<T> of(Page<T> page) {
        return new PageResponse<>(
                page.getContent(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages(),
                page.isFirst(),
                page.isLast(),
                page.getNumberOfElements(),
                Map.of()
        );
    }

    public static <T> PageResponse<T> of(Page<T> page, Map<String, Object> summary) {
        return new PageResponse<>(
                page.getContent(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages(),
                page.isFirst(),
                page.isLast(),
                page.getNumberOfElements(),
                summary == null ? Map.of() : summary
        );
    }

    public static <S, T> PageResponse<T> of(Page<S> page, java.util.function.Function<S, T> mapper) {
        return PageResponse.of(page.map(mapper));
    }

    public static <S, T> PageResponse<T> of(Page<S> page, java.util.function.Function<S, T> mapper, Map<String, Object> summary) {
        return new PageResponse<>(
                page.map(mapper).getContent(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages(),
                page.isFirst(),
                page.isLast(),
                page.getNumberOfElements(),
                summary == null ? Map.of() : summary
        );
    }
}
