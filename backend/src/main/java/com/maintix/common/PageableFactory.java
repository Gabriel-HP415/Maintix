package com.maintix.common;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.util.Arrays;
import java.util.List;

/**
 * Single source of truth for parsing {@code ?page=0&size=20&sort=field,asc}
 * request parameters in a sane way. Gives controllers a stable contract and
 * avoids every endpoint reinventing the bounds-check logic.
 */
public final class PageableFactory {

    private PageableFactory() {}

    public static Pageable of(int page, int size, String sort) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        Sort s = parseSort(sort, "createdAt");
        return PageRequest.of(safePage, safeSize, s);
    }

    public static Pageable of(int page, int size) {
        return of(page, size, null);
    }

    /** format: {@code field,asc} or {@code field,desc}. Comma separated multi-sort is supported: {@code a,asc;b,desc}. */
    public static Sort parseSort(String raw, String defaultField) {
        Sort fallback = Sort.by(defaultField).descending();
        if (raw == null || raw.isBlank()) return fallback;
        List<String> parts = Arrays.stream(raw.split(";"))
                .map(String::trim).filter(s -> !s.isEmpty()).toList();
        if (parts.isEmpty()) return fallback;
        Sort.Order[] orders = new Sort.Order[parts.size()];
        for (int i = 0; i < parts.size(); i++) {
            String[] bits = parts.get(i).split(",");
            String field = bits[0].trim();
            boolean asc = bits.length < 2 || bits[1].trim().equalsIgnoreCase("asc");
            orders[i] = asc ? Sort.Order.asc(field) : Sort.Order.desc(field);
        }
        return Sort.by(orders);
    }
}
