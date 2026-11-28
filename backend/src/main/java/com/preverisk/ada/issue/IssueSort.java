package com.preverisk.ada.issue;

import com.preverisk.ada.common.ApiException;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Order;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Root;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

final class IssueSort {

    private static final Set<String> ALLOWED = Set.of(
            "openedAt",
            "dueDate",
            "prioridad",
            "estado",
            "seccion",
            "titulo",
            "hotel.nombre",
            "hotelNombre",
            "id",
            "responsable",
            "closedAt"
    );

    private IssueSort() {
    }

    static void validate(Sort sort) {
        if (sort == null || sort.isUnsorted()) {
            return;
        }
        for (Sort.Order order : sort) {
            if (!ALLOWED.contains(order.getProperty())) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "INVALID_SORT",
                        "Campo de ordenación no válido: " + order.getProperty()
                );
            }
        }
    }

    static List<Order> toOrders(Root<Issue> root, CriteriaBuilder cb, Sort sort) {
        List<Order> orders = new ArrayList<>();
        boolean sortsById = false;
        if (sort != null && sort.isSorted()) {
            for (Sort.Order order : sort) {
                Expression<?> expression = expressionFor(root, cb, order.getProperty());
                orders.add(order.isAscending() ? cb.asc(expression) : cb.desc(expression));
                if ("id".equals(order.getProperty())) {
                    sortsById = true;
                }
            }
        }
        if (!sortsById) {
            orders.add(cb.asc(root.get("id")));
        }
        return orders;
    }

    private static Expression<?> expressionFor(Root<Issue> root, CriteriaBuilder cb, String property) {
        return switch (property) {
            case "prioridad" -> prioridadOrden(root, cb);
            case "estado" -> estadoOrden(root, cb);
            case "hotelNombre" -> root.get("hotel").get("nombre");
            default -> path(root, property);
        };
    }

    static Expression<Integer> prioridadOrden(Root<Issue> root, CriteriaBuilder cb) {
        return cb.<Integer>selectCase()
                .when(cb.equal(root.get("prioridad"), IssuePriority.LOW), 1)
                .when(cb.equal(root.get("prioridad"), IssuePriority.MEDIUM), 2)
                .when(cb.equal(root.get("prioridad"), IssuePriority.HIGH), 3)
                .when(cb.equal(root.get("prioridad"), IssuePriority.CRITICAL), 4)
                .otherwise(0);
    }

    static Expression<Integer> estadoOrden(Root<Issue> root, CriteriaBuilder cb) {
        return cb.<Integer>selectCase()
                .when(cb.equal(root.get("estado"), IssueStatus.OPEN), 1)
                .when(cb.equal(root.get("estado"), IssueStatus.IN_PROGRESS), 2)
                .when(cb.equal(root.get("estado"), IssueStatus.CLOSED), 3)
                .otherwise(0);
    }

    private static Path<?> path(Root<Issue> root, String property) {
        Path<?> current = root;
        for (String part : property.split("\\.")) {
            current = current.get(part);
        }
        return current;
    }
}
