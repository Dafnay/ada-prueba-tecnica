package com.preverisk.ada.issue;

import com.fasterxml.jackson.databind.JsonNode;
import com.preverisk.ada.ApiTestSupport;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.function.Predicate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Compara el endpoint con el mismo cálculo hecho en Java sobre las NC del seed que cumplen el filtro.
// Los casos límite que el test añade se deshacen con la transacción al acabar.
@Transactional
class IssueAggregatesControllerTest extends ApiTestSupport {

    private static final double TOLERANCE = 1e-9;

    @Autowired
    private IssueRepository issueRepository;

    @Autowired
    private EntityManager entityManager;

    @Test
    void agregadosCoincidenConElCalculoSobreLasNc() throws Exception {
        String token = loginToken();
        List<Issue> all = issueRepository.findAll();
        LocalDate firstOpened = all.stream()
                .map(Issue::getOpenedAt)
                .min(Comparator.naturalOrder())
                .orElseThrow()
                .toLocalDate();
        // Un hotel y una sección con pendientes y cerradas, para que los dos filtros cuenten.
        Issue sample = all.stream()
                .filter(issue -> issue.getEstado() == IssueStatus.CLOSED
                        && all.stream().anyMatch(other -> other.getEstado() != IssueStatus.CLOSED
                                && other.getHotel().getId().equals(issue.getHotel().getId())
                                && other.getSeccion() == issue.getSeccion()))
                .findFirst()
                .orElseThrow();
        long hotelId = sample.getHotel().getId();
        IssueSection section = sample.getSeccion();

        // Los límites de cada definición, que el seed no tiene por qué traer el día que se lanza.
        LocalDate today = LocalDate.now();
        List<Issue> pending = all.stream().filter(issue -> issue.getEstado() != IssueStatus.CLOSED).toList();
        pending.get(0).setDueDate(today);
        pending.get(1).setDueDate(today.plusDays(6));
        Issue closedOnLastDay = all.stream()
                .filter(issue -> issue.getEstado() == IssueStatus.CLOSED
                        && issue.getOpenedAt().toLocalDate().isBefore(issue.getDueDate()))
                .findFirst()
                .orElseThrow();
        closedOnLastDay.setClosedAt(closedOnLastDay.getDueDate().atTime(23, 0));
        entityManager.flush();

        JsonNode unfiltered = checkAgainstOracle(token, "", new IssueFilter(
                null, null, null, null, null, null, null, null));

        JsonNode byHotelAndSection = checkAgainstOracle(token, "?hotelId=" + hotelId + "&section=" + section,
                new IssueFilter(null, null, hotelId, section, null, null, null, null));
        assertThat(byHotelAndSection.at("/kpis/pending").asLong()).isPositive();
        assertThat(byHotelAndSection.at("/kpis/closed").asLong()).isPositive();

        LocalDate from = firstOpened.plusDays(60);
        JsonNode filtered = checkAgainstOracle(token, "?priority=CRITICAL&from=" + from, new IssueFilter(
                null, IssuePriority.CRITICAL, null, null, null, from, null, null));
        assertThat(filtered.at("/kpis/pending").asLong()).isPositive();
        assertThat(filtered.at("/kpis/closed").asLong()).isPositive();
        assertThat(filtered.at("/kpis/pending").asLong()).isLessThan(unfiltered.at("/kpis/pending").asLong());

        LocalDate emptyFrom = LocalDate.of(2000, 1, 1);
        LocalDate emptyTo = LocalDate.of(2000, 1, 31);
        JsonNode empty = checkAgainstOracle(token, "?from=" + emptyFrom + "&to=" + emptyTo,
                new IssueFilter(null, null, null, null, null, emptyFrom, emptyTo, null));
        assertThat(empty.at("/kpis/pending").asLong()).isZero();
        assertThat(empty.at("/kpis/closed").asLong()).isZero();
        assertThat(empty.at("/kpis/closedOnTimeRate").isNull()).isTrue();
        assertThat(empty.at("/kpis/avgDaysToClose").isNull()).isTrue();
        for (String group : List.of("byResponsable", "bySection", "byHotel", "byPriority")) {
            assertThat(empty.get(group).size()).as(group).isZero();
        }
    }

    private JsonNode checkAgainstOracle(String token, String query, IssueFilter filter) throws Exception {
        String body = mockMvc.perform(get("/api/issues/aggregates" + query)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        JsonNode json = objectMapper.readTree(body);

        LocalDate today = LocalDate.now();
        List<Issue> issues = issueRepository.findAll(IssueSpecifications.fromFilter(filter));
        List<Issue> pending = issues.stream().filter(issue -> issue.getEstado() != IssueStatus.CLOSED).toList();
        List<Issue> closed = issues.stream().filter(issue -> issue.getEstado() == IssueStatus.CLOSED).toList();

        assertThat(json.get("referenceDate").asText()).isEqualTo(today.toString());

        JsonNode kpis = json.get("kpis");
        assertThat(kpis.get("pending").asLong()).as(query + " pending").isEqualTo(pending.size());
        assertThat(kpis.get("open").asLong()).as(query + " open")
                .isEqualTo(count(pending, issue -> issue.getEstado() == IssueStatus.OPEN));
        assertThat(kpis.get("inProgress").asLong()).as(query + " inProgress")
                .isEqualTo(count(pending, issue -> issue.getEstado() == IssueStatus.IN_PROGRESS));
        assertThat(kpis.get("overdue").asLong()).as(query + " overdue")
                .isEqualTo(count(pending, issue -> isOverdue(issue, today)));
        assertThat(kpis.get("criticalOrHighPending").asLong()).as(query + " criticalOrHighPending")
                .isEqualTo(count(pending, issue -> issue.getPrioridad() == IssuePriority.CRITICAL
                        || issue.getPrioridad() == IssuePriority.HIGH));
        assertThat(kpis.get("dueSoon").asLong()).as(query + " dueSoon")
                .isEqualTo(count(pending, issue -> !issue.getDueDate().isBefore(today)
                        && !issue.getDueDate().isAfter(today.plusDays(6))));
        assertThat(kpis.get("closed").asLong()).as(query + " closed").isEqualTo(closed.size());

        if (closed.isEmpty()) {
            assertThat(kpis.get("closedOnTimeRate").isNull()).isTrue();
            assertThat(kpis.get("avgDaysToClose").isNull()).isTrue();
        } else {
            double onTime = count(closed, issue -> !issue.getClosedAt().toLocalDate().isAfter(issue.getDueDate()));
            double avgSeconds = closed.stream()
                    .mapToLong(issue -> Duration.between(issue.getOpenedAt(), issue.getClosedAt()).getSeconds())
                    .average()
                    .orElseThrow();
            assertThat(kpis.get("closedOnTimeRate").asDouble()).as(query + " closedOnTimeRate")
                    .isCloseTo(onTime / closed.size(), within(TOLERANCE));
            assertThat(kpis.get("avgDaysToClose").asDouble()).as(query + " avgDaysToClose")
                    .isCloseTo(avgSeconds / 86400.0, within(TOLERANCE));
        }

        assertGroups(json.get("byResponsable"), "responsable", pending, Issue::getResponsable, today);
        assertGroups(json.get("bySection"), "seccion", pending, issue -> issue.getSeccion().name(), today);
        assertGroups(json.get("byHotel"), "hotelId", pending, issue -> issue.getHotel().getId().toString(), today);
        assertGroups(json.get("byPriority"), "prioridad", pending, issue -> issue.getPrioridad().name(), today);

        Map<String, String> hotelNames = new HashMap<>();
        pending.forEach(issue -> hotelNames.put(issue.getHotel().getId().toString(), issue.getHotel().getNombre()));
        for (JsonNode group : json.get("byHotel")) {
            assertThat(group.get("hotelNombre").asText()).isEqualTo(hotelNames.get(group.get("hotelId").asText()));
        }
        return json;
    }

    private void assertGroups(JsonNode groups, String keyField, List<Issue> pending,
                              Function<Issue, String> keyOf, LocalDate today) {
        Map<String, List<Long>> expected = new HashMap<>();
        for (Issue issue : pending) {
            List<Long> counts = expected.computeIfAbsent(keyOf.apply(issue), key -> List.of(0L, 0L));
            expected.put(keyOf.apply(issue), List.of(counts.get(0) + 1, counts.get(1) + (isOverdue(issue, today) ? 1 : 0)));
        }
        Map<String, List<Long>> actual = new HashMap<>();
        for (JsonNode group : groups) {
            actual.put(group.get(keyField).asText(), List.of(group.get("total").asLong(), group.get("overdue").asLong()));
        }
        assertThat(actual).as(keyField).isEqualTo(expected);
    }

    private static boolean isOverdue(Issue issue, LocalDate today) {
        return issue.getEstado() != IssueStatus.CLOSED && issue.getDueDate().isBefore(today);
    }

    private static long count(List<Issue> issues, Predicate<Issue> condition) {
        return issues.stream().filter(condition).count();
    }
}
