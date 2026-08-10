package com.maintix.common;

import jakarta.persistence.criteria.Path;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;
import java.util.Collection;

/**
 * Tiny helpers for building safe {@link Specification}s without scattering
 * nullable predicates across services.
 */
public final class Specs {

    private Specs() {}

    public static <T> Specification<T> alwaysTrue() {
        return (root, q, cb) -> cb.conjunction();
    }

    /** LIKE %q% case-insensitive across the given string columns. Null/blank q is a no-op. */
    public static <T> Specification<T> ilikeAny(String q, String... fields) {
        if (q == null || q.isBlank() || fields == null || fields.length == 0) return alwaysTrue();
        String pattern = "%" + q.trim().toLowerCase() + "%";
        return (root, query, cb) -> {
            var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
            for (String f : fields) {
                if (f == null || f.isBlank()) continue;
                if (f.contains(".")) {
                    String[] parts = f.split("\\.");
                    Path<String> p = root.get(parts[0]);
                    for (int i = 1; i < parts.length; i++) p = p.get(parts[i]);
                    predicates.add(cb.like(cb.lower(p.as(String.class)), pattern));
                } else {
                    predicates.add(cb.like(cb.lower(root.get(f).as(String.class)), pattern));
                }
            }
            return predicates.isEmpty() ? cb.conjunction() : cb.or(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }

    public static <T> Specification<T> eqEnum(String field, Object value) {
        if (value == null) return alwaysTrue();
        return (root, q, cb) -> cb.equal(root.get(field), value);
    }

    public static <T> Specification<T> eq(String field, Object value) {
        if (value == null) return alwaysTrue();
        return (root, q, cb) -> {
            jakarta.persistence.criteria.Expression<?> p = pathFor(root, field);
            return cb.equal(p, value);
        };
    }

    /**
     * Resolve a JPA path from a dotted field name like "organization.id".
     * Goes through join() to handle nested @ManyToOne relations, falling
     * back to get() for plain attributes.
     */
    @SuppressWarnings({"rawtypes", "unchecked"})
    private static jakarta.persistence.criteria.Expression<?> pathFor(
            jakarta.persistence.criteria.Root<?> root, String field) {
        if (field == null || !field.contains(".")) {
            return root.get(field);
        }
        String[] parts = field.split("\\.");
        jakarta.persistence.criteria.From<?, ?> from = root;
        jakarta.persistence.criteria.Expression<?> expr = null;
        for (int i = 0; i < parts.length; i++) {
            if (i == parts.length - 1) {
                expr = from.get(parts[i]);
            } else {
                from = from.join(parts[i], jakarta.persistence.criteria.JoinType.INNER);
            }
        }
        return expr;
    }

    public static <T> Specification<T> in(String field, Collection<?> values) {
        if (values == null || values.isEmpty()) return alwaysTrue();
        return (root, q, cb) -> root.get(field).in(values);
    }

    /** Convenience helpers bound to specific value types so {@link jakarta.persistence.criteria.CriteriaBuilder} can resolve overloads cleanly. */
    public static <T> Specification<T> ge(String field, LocalDate value) {
        if (value == null) return alwaysTrue();
        return (root, q, cb) -> cb.greaterThanOrEqualTo(root.get(field), value);
    }

    public static <T> Specification<T> le(String field, LocalDate value) {
        if (value == null) return alwaysTrue();
        return (root, q, cb) -> cb.lessThanOrEqualTo(root.get(field), value);
    }

    public static <T> Specification<T> ge(String field, Integer value) {
        if (value == null) return alwaysTrue();
        return (root, q, cb) -> cb.greaterThanOrEqualTo(root.get(field), value);
    }

    public static <T> Specification<T> le(String field, Integer value) {
        if (value == null) return alwaysTrue();
        return (root, q, cb) -> cb.lessThanOrEqualTo(root.get(field), value);
    }

    public static <T> Specification<T> ge(String field, Double value) {
        if (value == null) return alwaysTrue();
        return (root, q, cb) -> cb.greaterThanOrEqualTo(root.get(field), value);
    }

    public static <T> Specification<T> le(String field, Double value) {
        if (value == null) return alwaysTrue();
        return (root, q, cb) -> cb.lessThanOrEqualTo(root.get(field), value);
    }

    public static <T> Specification<T> between(String field, LocalDate from, LocalDate to) {
        if (from == null && to == null) return alwaysTrue();
        return (root, q, cb) -> {
            @SuppressWarnings({"rawtypes", "unchecked"})
            jakarta.persistence.criteria.Expression p = root.get(field);
            if (from != null && to != null) return cb.between(p, from, to);
            if (from != null) return cb.greaterThanOrEqualTo(p, from);
            return cb.lessThanOrEqualTo(p, to);
        };
    }

    /** Combines predicates with AND. Empty filters are skipped. */
    @SafeVarargs
    public static <T> Specification<T> and(Specification<T>... specs) {
        Specification<T> result = alwaysTrue();
        if (specs == null) return result;
        for (Specification<T> s : specs) {
            if (s != null) result = result.and(s);
        }
        return result;
    }
}
