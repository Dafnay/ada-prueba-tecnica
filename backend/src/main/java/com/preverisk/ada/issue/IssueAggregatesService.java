package com.preverisk.ada.issue;

import com.preverisk.ada.issue.IssueAggregatesResponse.HotelGroup;
import com.preverisk.ada.issue.IssueAggregatesResponse.Kpis;
import com.preverisk.ada.issue.IssueAggregatesResponse.PriorityGroup;
import com.preverisk.ada.issue.IssueAggregatesResponse.ResponsableGroup;
import com.preverisk.ada.issue.IssueAggregatesResponse.SectionGroup;
import jakarta.persistence.EntityManager;
import jakarta.persistence.Tuple;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Order;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Selection;
import org.hibernate.query.criteria.HibernateCriteriaBuilder;
import org.hibernate.query.sqm.TemporalUnit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.function.Function;

/**
 * Calcula en la base de datos las cifras del cuadro de mando: solo se leen recuentos y medias,
 * nunca las NC. Los filtros son los mismos que los del listado.
 */
@Service
public class IssueAggregatesService {

    private static final int DUE_SOON_DAYS = 6;
    private static final double SECONDS_PER_DAY = 86_400.0;

    private final EntityManager entityManager;

    public IssueAggregatesService(EntityManager entityManager) {
        this.entityManager = entityManager;
    }

    @Transactional(readOnly = true)
    public IssueAggregatesResponse aggregate(IssueFilter filter) {
        LocalDate today = LocalDate.now();
        return new IssueAggregatesResponse(
                today,
                kpis(filter, today),
                groupedPending(filter, today, root -> List.of(root.get("responsable")),
                        row -> new ResponsableGroup(row.key(0, String.class), row.total(), row.overdue())),
                groupedPending(filter, today, root -> List.of(root.get("seccion")),
                        row -> new SectionGroup(row.key(0, IssueSection.class), row.total(), row.overdue())),
                groupedPending(filter, today,
                        root -> List.of(root.get("hotel").get("id"), root.get("hotel").get("nombre")),
                        row -> new HotelGroup(row.key(0, Long.class), row.key(1, String.class),
                                row.total(), row.overdue())),
                groupedPending(filter, today, root -> List.of(root.get("prioridad")),
                        row -> new PriorityGroup(row.key(0, IssuePriority.class), row.total(), row.overdue()))
        );
    }

    private Kpis kpis(IssueFilter filter, LocalDate today) {
        HibernateCriteriaBuilder cb = builder();
        CriteriaQuery<Tuple> query = cb.createTupleQuery();
        Root<Issue> root = query.from(Issue.class);
        Path<IssueStatus> estado = root.get("estado");
        Path<LocalDate> dueDate = root.get("dueDate");
        Path<LocalDateTime> closedAt = root.get("closedAt");

        Predicate pending = cb.notEqual(estado, IssueStatus.CLOSED);
        Predicate closed = cb.equal(estado, IssueStatus.CLOSED);
        Expression<Long> secondsToClose = cb.durationByUnit(TemporalUnit.SECOND,
                cb.durationBetween(closedAt, root.<LocalDateTime>get("openedAt")));

        query.multiselect(
                countWhere(cb, pending),
                countWhere(cb, cb.equal(estado, IssueStatus.OPEN)),
                countWhere(cb, cb.equal(estado, IssueStatus.IN_PROGRESS)),
                countWhere(cb, overdue(cb, root, today)),
                countWhere(cb, cb.and(pending, root.get("prioridad").in(IssuePriority.CRITICAL, IssuePriority.HIGH))),
                countWhere(cb, cb.and(pending, cb.between(dueDate, today, today.plusDays(DUE_SOON_DAYS)))),
                countWhere(cb, closed),
                countWhere(cb, cb.and(closed, cb.lessThanOrEqualTo(closedAt.as(LocalDate.class), dueDate))),
                cb.avg(cb.<Long>selectCase().when(closed, secondsToClose).otherwise(cb.nullLiteral(Long.class)))
        );
        query.where(IssueSpecifications.fromFilter(filter).toPredicate(root, query, cb));

        Tuple row = entityManager.createQuery(query).getSingleResult();
        long closedCount = row.get(6, Number.class).longValue();
        long closedOnTime = row.get(7, Number.class).longValue();
        Number avgSeconds = row.get(8, Number.class);
        return new Kpis(
                row.get(0, Number.class).longValue(),
                row.get(1, Number.class).longValue(),
                row.get(2, Number.class).longValue(),
                row.get(3, Number.class).longValue(),
                row.get(4, Number.class).longValue(),
                row.get(5, Number.class).longValue(),
                closedCount,
                closedCount > 0 ? (double) closedOnTime / closedCount : null,
                avgSeconds != null ? avgSeconds.doubleValue() / SECONDS_PER_DAY : null
        );
    }

    // Pendientes y vencidas agrupadas por las columnas que da groupColumns, ordenadas por ellas.
    private <T> List<T> groupedPending(IssueFilter filter, LocalDate today,
                                       Function<Root<Issue>, List<Expression<?>>> groupColumns,
                                       Function<GroupRow, T> toGroup) {
        HibernateCriteriaBuilder cb = builder();
        CriteriaQuery<Tuple> query = cb.createTupleQuery();
        Root<Issue> root = query.from(Issue.class);
        List<Expression<?>> columns = groupColumns.apply(root);

        List<Selection<?>> selection = new ArrayList<>(columns);
        selection.add(cb.count(root));
        selection.add(countWhere(cb, overdue(cb, root, today)));
        query.multiselect(selection);
        query.where(cb.and(
                cb.notEqual(root.get("estado"), IssueStatus.CLOSED),
                IssueSpecifications.fromFilter(filter).toPredicate(root, query, cb)
        ));
        query.groupBy(columns);
        query.orderBy(columns.stream().<Order>map(cb::asc).toList());

        int countIndex = columns.size();
        return entityManager.createQuery(query).getResultList().stream()
                .map(tuple -> toGroup.apply(new GroupRow(tuple, countIndex)))
                .toList();
    }

    // Una fila agrupada: primero las columnas del grupo, después el total y las vencidas.
    private record GroupRow(Tuple tuple, int countIndex) {

        <K> K key(int index, Class<K> type) {
            return tuple.get(index, type);
        }

        long total() {
            return tuple.get(countIndex, Number.class).longValue();
        }

        long overdue() {
            return tuple.get(countIndex + 1, Number.class).longValue();
        }
    }

    private static Predicate overdue(HibernateCriteriaBuilder cb, Root<Issue> root, LocalDate today) {
        return cb.and(
                cb.notEqual(root.get("estado"), IssueStatus.CLOSED),
                cb.lessThan(root.<LocalDate>get("dueDate"), today)
        );
    }

    // Cuántas filas cumplen la condición. Con coalesce, un filtro sin NC da 0 y no null.
    private static Expression<Long> countWhere(HibernateCriteriaBuilder cb, Predicate condition) {
        return cb.coalesce(cb.sum(cb.<Long>selectCase().when(condition, 1L).otherwise(0L)), 0L);
    }

    private HibernateCriteriaBuilder builder() {
        return (HibernateCriteriaBuilder) entityManager.getCriteriaBuilder();
    }
}
