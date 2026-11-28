package com.preverisk.ada.issue;

import com.preverisk.ada.ApiTestSupport;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class IssueControllerTest extends ApiTestSupport {

    @Autowired
    private IssueRepository issueRepository;

    @Test
    void listadoPaginadoDelSeed() throws Exception {
        mockMvc.perform(get("/api/issues")
                        .param("page", "0")
                        .param("size", "20")
                        .param("sort", "openedAt,desc")
                        .header("Authorization", "Bearer " + loginToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(400))
                .andExpect(jsonPath("$.content.length()").value(20))
                .andExpect(jsonPath("$.content[0].titulo").exists())
                .andExpect(jsonPath("$.content[0].hotelNombre").exists());
    }

    @Test
    void filtroPorEstado() throws Exception {
        mockMvc.perform(get("/api/issues")
                        .param("status", "OPEN")
                        .param("size", "50")
                        .header("Authorization", "Bearer " + loginToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[*].estado", everyItem(is("OPEN"))));
    }

    @Test
    void filtroPorPrioridadYSeccion() throws Exception {
        mockMvc.perform(get("/api/issues")
                        .param("priority", "CRITICAL")
                        .param("section", "COCINA")
                        .param("size", "50")
                        .header("Authorization", "Bearer " + loginToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[*].prioridad", everyItem(is("CRITICAL"))))
                .andExpect(jsonPath("$.content[*].seccion", everyItem(is("COCINA"))));
    }

    @Test
    void filtroOverdue() throws Exception {
        var result = mockMvc.perform(get("/api/issues")
                        .param("overdue", "true")
                        .param("size", "50")
                        .header("Authorization", "Bearer " + loginToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[*].overdue", everyItem(is(true))))
                .andReturn();

        var tree = objectMapper.readTree(result.getResponse().getContentAsString());
        assertThat(tree.get("totalElements").asLong()).isPositive();
        for (var node : tree.get("content")) {
            assertThat(node.get("estado").asText()).isIn("OPEN", "IN_PROGRESS");
            assertThat(LocalDate.parse(node.get("dueDate").asText())).isBefore(LocalDate.now());
        }
    }

    @Test
    void busquedaQ() throws Exception {
        mockMvc.perform(get("/api/issues")
                        .param("q", "extintor")
                        .param("size", "50")
                        .header("Authorization", "Bearer " + loginToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(org.hamcrest.Matchers.greaterThan(0)));
    }

    @Test
    void rangoDeFechas() throws Exception {
        LocalDate to = LocalDate.now().minusMonths(1);
        LocalDate from = to.minusMonths(2);
        mockMvc.perform(get("/api/issues")
                        .param("from", from.toString())
                        .param("to", to.toString())
                        .param("size", "5")
                        .header("Authorization", "Bearer " + loginToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(org.hamcrest.Matchers.greaterThan(0)));
    }

    @Test
    void ordenarPorHotelNombre() throws Exception {
        var result = mockMvc.perform(get("/api/issues")
                        .param("sort", "hotel.nombre,asc")
                        .param("size", "50")
                        .header("Authorization", "Bearer " + loginToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].hotelNombre").exists())
                .andReturn();

        var tree = objectMapper.readTree(result.getResponse().getContentAsString());
        List<String> names = new ArrayList<>();
        for (var node : tree.get("content")) {
            names.add(node.get("hotelNombre").asText());
        }
        assertThat(names).isSorted();
    }

    @Test
    void ordenarPorHotelNombreAlias() throws Exception {
        mockMvc.perform(get("/api/issues")
                        .param("sort", "hotelNombre,asc")
                        .param("size", "20")
                        .header("Authorization", "Bearer " + loginToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].hotelNombre").exists());
    }

    @Test
    void ordenarPorPrioridadDescPorGravedad() throws Exception {
        var result = mockMvc.perform(get("/api/issues")
                        .param("sort", "prioridad,desc")
                        .param("size", "80")
                        .header("Authorization", "Bearer " + loginToken()))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(prioridades(result)).isSortedAccordingTo(gravedad().reversed());
    }

    @Test
    void ordenarPorPrioridadAscPorGravedad() throws Exception {
        var result = mockMvc.perform(get("/api/issues")
                        .param("sort", "prioridad,asc")
                        .param("size", "80")
                        .header("Authorization", "Bearer " + loginToken()))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(prioridades(result)).isSortedAccordingTo(gravedad());
    }

    @Test
    void ordenarPorEstadoPorCicloDeVida() throws Exception {
        var desc = mockMvc.perform(get("/api/issues")
                        .param("sort", "estado,desc")
                        .param("size", "80")
                        .header("Authorization", "Bearer " + loginToken()))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(estados(desc)).isSortedAccordingTo(cicloVida().reversed());

        var asc = mockMvc.perform(get("/api/issues")
                        .param("sort", "estado,asc")
                        .param("size", "80")
                        .header("Authorization", "Bearer " + loginToken()))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(estados(asc)).isSortedAccordingTo(cicloVida());
    }

    @Test
    void paginacionEstableRecorreCuatrocientosIdsDistintos() throws Exception {
        List<String> sorts = List.of(
                "prioridad,desc",
                "prioridad,asc",
                "estado,desc",
                "estado,asc",
                "hotel.nombre,asc",
                "hotelNombre,desc",
                "titulo,asc",
                "openedAt,desc",
                "dueDate,asc",
                "seccion,asc",
                "id,asc",
                "responsable,asc",
                "closedAt,desc"
        );
        for (String sort : sorts) {
            Set<Long> ids = collectAllIssueIds(sort);
            assertThat(ids).as("sort=%s", sort).hasSize(400);
        }
    }

    @Test
    void sortInvalidoDa400() throws Exception {
        mockMvc.perform(get("/api/issues")
                        .param("sort", "campoInexistente")
                        .header("Authorization", "Bearer " + loginToken()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_SORT"));
    }

    @Test
    void openedAtDeLaApiCoincideConPersistido() throws Exception {
        Issue issue = issueRepository.findAll(PageRequest.of(0, 1, Sort.by("id"))).getContent().getFirst();
        var result = mockMvc.perform(get("/api/issues/{id}", issue.getId())
                        .header("Authorization", "Bearer " + loginToken()))
                .andExpect(status().isOk())
                .andReturn();
        var tree = objectMapper.readTree(result.getResponse().getContentAsString());
        LocalDateTime api = LocalDateTime.parse(tree.get("openedAt").asText());
        assertThat(api).isEqualTo(issue.getOpenedAt());
    }

    @Test
    void detalleConHistorial() throws Exception {
        Long id = issueRepository.findAll().getFirst().getId();
        mockMvc.perform(get("/api/issues/{id}", id)
                        .header("Authorization", "Bearer " + loginToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.descripcion").exists())
                .andExpect(jsonPath("$.historial").isArray())
                .andExpect(jsonPath("$.historial[0].toStatus").value("OPEN"));
    }

    @Test
    void detalleInexistente() throws Exception {
        mockMvc.perform(get("/api/issues/{id}", 999_999)
                        .header("Authorization", "Bearer " + loginToken()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("RESOURCE_NOT_FOUND"));
    }

    private Set<Long> collectAllIssueIds(String sort) throws Exception {
        Set<Long> ids = new HashSet<>();
        int page = 0;
        int totalPages;
        do {
            var result = mockMvc.perform(get("/api/issues")
                            .param("page", String.valueOf(page))
                            .param("size", "20")
                            .param("sort", sort)
                            .header("Authorization", "Bearer " + loginToken()))
                    .andExpect(status().isOk())
                    .andReturn();
            var tree = objectMapper.readTree(result.getResponse().getContentAsString());
            assertThat(tree.get("totalElements").asLong()).isEqualTo(400);
            totalPages = tree.get("totalPages").asInt();
            for (var node : tree.get("content")) {
                ids.add(node.get("id").asLong());
            }
            page++;
        } while (page < totalPages);
        return ids;
    }

    private List<String> prioridades(org.springframework.test.web.servlet.MvcResult result) throws Exception {
        return textos(result, "prioridad");
    }

    private List<String> estados(org.springframework.test.web.servlet.MvcResult result) throws Exception {
        return textos(result, "estado");
    }

    private List<String> textos(org.springframework.test.web.servlet.MvcResult result, String field) throws Exception {
        var tree = objectMapper.readTree(result.getResponse().getContentAsString());
        List<String> values = new ArrayList<>();
        for (var node : tree.get("content")) {
            values.add(node.get(field).asText());
        }
        return values;
    }

    private static java.util.Comparator<String> gravedad() {
        List<String> order = List.of("LOW", "MEDIUM", "HIGH", "CRITICAL");
        return java.util.Comparator.comparingInt(order::indexOf);
    }

    private static java.util.Comparator<String> cicloVida() {
        List<String> order = List.of("OPEN", "IN_PROGRESS", "CLOSED");
        return java.util.Comparator.comparingInt(order::indexOf);
    }
}
