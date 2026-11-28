package com.preverisk.ada.issue;

import com.preverisk.ada.ApiTestSupport;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.Map;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

@Transactional
class IssueRepositoryTest extends ApiTestSupport {

    @Autowired
    private IssueRepository issueRepository;

    @Test
    void seedCargaCuatrocientasNc() {
        assertThat(issueRepository.count()).isEqualTo(400);
    }

    @Test
    void specOverdueSoloAbiertasVencidas() {
        var filter = new IssueFilter(null, null, null, null, true, null, null, null);
        var page = issueRepository.findAll(IssueSpecifications.fromFilter(filter), PageRequest.of(0, 100));
        assertThat(page.getTotalElements()).isPositive();
        LocalDate today = LocalDate.now();
        assertThat(page.getContent()).allSatisfy(issue -> {
            assertThat(issue.getEstado()).isNotEqualTo(IssueStatus.CLOSED);
            assertThat(issue.getDueDate()).isBefore(today);
        });
    }

    @Test
    void specHotelYBusqueda() {
        var hotelPage = issueRepository.findAll(
                IssueSpecifications.fromFilter(new IssueFilter(null, null, 1L, null, null, null, null, null)),
                PageRequest.of(0, 1));
        assertThat(hotelPage.getTotalElements()).isPositive();
        Issue sample = hotelPage.getContent().getFirst();
        String q = sample.getTitulo().split(" ")[0].toLowerCase();

        var filter = new IssueFilter(null, null, 1L, null, null, null, null, q);
        var page = issueRepository.findAll(IssueSpecifications.fromFilter(filter), PageRequest.of(0, 50));
        assertThat(page.getTotalElements()).isPositive();
        assertThat(page.getContent()).allSatisfy(issue -> {
            assertThat(issue.getHotel().getId()).isEqualTo(1L);
            String haystack = (issue.getTitulo() + " " + issue.getDescripcion()).toLowerCase();
            assertThat(haystack).contains(q);
        });
    }

    @Test
    void fechasDelSeedRelativasAlDiaDeArranque() {
        LocalDate today = LocalDate.now();
        var issues = issueRepository.findAll();
        assertThat(issues).isNotEmpty();
        var opened = issues.stream().map(issue -> issue.getOpenedAt().toLocalDate()).toList();
        assertThat(opened).allMatch(d -> !d.isAfter(today));
        assertThat(opened).anyMatch(d -> d.equals(today) || d.isAfter(today.minusDays(14)));
        assertThat(opened).anyMatch(d -> !d.isAfter(today.minusDays(300)));
        LocalDate desde = today.minusDays(7);
        assertThat(issues.stream().filter(issue ->
                issue.getEstado() != IssueStatus.CLOSED
                        && !issue.getOpenedAt().toLocalDate().isBefore(desde)
        ).count()).isPositive();
        assertThat(issues.stream().filter(issue ->
                issue.getEstado() != IssueStatus.CLOSED && issue.getDueDate().isBefore(today)
        ).count()).isPositive();
    }

    @Test
    void historialEsCoherenteConEstadoYClosedAt() {
        assertThat(issueRepository.findAll()).allSatisfy(issue -> {
            var hist = issue.getHistorial().stream()
                    .sorted(Comparator.comparing(IssueHistory::getChangedAt)
                            .thenComparing(IssueHistory::getId))
                    .toList();
            assertThat(hist).isNotEmpty();
            IssueStatus prev = null;
            IssueHistory previousRow = null;
            for (IssueHistory row : hist) {
                if (prev == null) {
                    assertThat(row.getFromStatus()).isNull();
                } else {
                    assertThat(row.getFromStatus()).isEqualTo(prev);
                    assertThat(row.getChangedAt()).isAfter(previousRow.getChangedAt());
                }
                assertThat(row.getChangedAt().getHour()).isBetween(8, 19);
                if (row.getChangedAt().getHour() == 19) {
                    assertThat(row.getChangedAt().getMinute()).isZero();
                }
                prev = row.getToStatus();
                previousRow = row;
            }
            assertThat(prev).isEqualTo(issue.getEstado());
            assertThat(issue.getOpenedAt().getHour()).isBetween(8, 19);
            if (issue.getEstado() == IssueStatus.CLOSED) {
                var lastClose = hist.stream()
                        .filter(row -> row.getToStatus() == IssueStatus.CLOSED)
                        .reduce((a, b) -> b)
                        .orElseThrow();
                assertThat(issue.getClosedAt()).isEqualTo(lastClose.getChangedAt());
                assertThat(issue.getClosedAt().getHour()).isBetween(8, 19);
            } else {
                assertThat(issue.getClosedAt()).isNull();
            }
        });
    }

    @Test
    void plantillaSoloGeneraSusSecciones() {
        Map<String, Set<IssueSection>> permitidas = Map.of(
                "ADA Higiene alimentaria", Set.of(IssueSection.COCINA, IssueSection.ALMACEN),
                "ADA Habitaciones", Set.of(IssueSection.HABITACIONES),
                "ADA Piscina y spa", Set.of(IssueSection.PISCINA),
                "ADA Seguridad e higiene", Set.of(IssueSection.SEGURIDAD),
                "ADA Prevención de legionela", Set.of(IssueSection.LEGIONELLA),
                "ADA Economato y almacenes", Set.of(IssueSection.ALMACEN),
                "ADA Auditoría integral", Set.of(IssueSection.values())
        );
        assertThat(issueRepository.findAll()).allSatisfy(issue -> {
            String plantilla = issue.getAudit().getPlantilla();
            assertThat(permitidas).containsKey(plantilla);
            assertThat(permitidas.get(plantilla)).contains(issue.getSeccion());
        });
    }
}
