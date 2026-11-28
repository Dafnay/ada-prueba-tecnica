package com.preverisk.ada.audit;

import com.preverisk.ada.ApiTestSupport;
import org.junit.jupiter.api.Test;

import java.util.HashSet;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AuditControllerTest extends ApiTestSupport {

    @Test
    void listadoPaginado() throws Exception {
        mockMvc.perform(get("/api/audits")
                        .param("page", "0")
                        .param("size", "10")
                        .header("Authorization", "Bearer " + loginToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(60))
                .andExpect(jsonPath("$.size").value(10))
                .andExpect(jsonPath("$.content.length()").value(10))
                .andExpect(jsonPath("$.content[0].hotelNombre").exists());
    }

    @Test
    void paginacionEstablePorFecha() throws Exception {
        Set<Long> ids = new HashSet<>();
        for (int page = 0; page < 3; page++) {
            var result = mockMvc.perform(get("/api/audits")
                            .param("page", String.valueOf(page))
                            .param("size", "20")
                            .param("sort", "fecha,desc")
                            .header("Authorization", "Bearer " + loginToken()))
                    .andExpect(status().isOk())
                    .andReturn();
            var tree = objectMapper.readTree(result.getResponse().getContentAsString());
            assertThat(tree.get("totalElements").asLong()).isEqualTo(60);
            for (var node : tree.get("content")) {
                ids.add(node.get("id").asLong());
            }
        }
        assertThat(ids).hasSize(60);
    }

    @Test
    void filtroPorHotel() throws Exception {
        mockMvc.perform(get("/api/audits")
                        .param("hotelId", "1")
                        .param("size", "50")
                        .header("Authorization", "Bearer " + loginToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].hotelId").value(1));
    }
}
