package com.preverisk.ada.issue;

import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public final class IssueSpecifications {

    private IssueSpecifications() {
    }

    public static Specification<Issue> fromFilter(IssueFilter filter) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (filter.status() != null) {
                predicates.add(cb.equal(root.get("estado"), filter.status()));
            }
            if (filter.priority() != null) {
                predicates.add(cb.equal(root.get("prioridad"), filter.priority()));
            }
            if (filter.hotelId() != null) {
                predicates.add(cb.equal(root.get("hotel").get("id"), filter.hotelId()));
            }
            if (filter.section() != null) {
                predicates.add(cb.equal(root.get("seccion"), filter.section()));
            }
            if (filter.from() != null) {
                LocalDateTime start = filter.from().atStartOfDay();
                predicates.add(cb.greaterThanOrEqualTo(root.get("openedAt"), start));
            }
            if (filter.to() != null) {
                LocalDateTime end = filter.to().atTime(LocalTime.MAX);
                predicates.add(cb.lessThanOrEqualTo(root.get("openedAt"), end));
            }
            if (Boolean.TRUE.equals(filter.overdue())) {
                predicates.add(root.get("estado").in(IssueStatus.OPEN, IssueStatus.IN_PROGRESS));
                predicates.add(cb.lessThan(root.get("dueDate"), LocalDate.now()));
            }
            if (filter.q() != null && !filter.q().isBlank()) {
                String like = "%" + filter.q().trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("titulo")), like),
                        cb.like(cb.lower(root.get("descripcion")), like)
                ));
            }

            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    public static Specification<Issue> sorted(Sort sort) {
        return (root, query, cb) -> {
            if (query.getResultType() != Long.class && query.getResultType() != long.class) {
                var orders = IssueSort.toOrders(root, cb, sort);
                if (!orders.isEmpty()) {
                    query.orderBy(orders);
                }
            }
            return cb.conjunction();
        };
    }
}
