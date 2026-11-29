package com.preverisk.ada.issue;

import com.fasterxml.jackson.databind.JsonNode;
import com.preverisk.ada.ApiTestSupport;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.notNullValue;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Cada test deshace sus cambios: el PATCH corre en la transacción del test y se revierte con ella.
@Transactional
class IssueStatusControllerTest extends ApiTestSupport {

    @Autowired
    private EntityManager entityManager;

    @Value("${app.jwt.secret}")
    private String jwtSecret;

    @Test
    void cicloCompletoDejaHistorialYClosedAt() throws Exception {
        String token = loginToken();
        long id = firstIssueWith("OPEN", token);
        int before = history(id, token).size();

        changeStatus(id, "IN_PROGRESS", "Se asigna a mantenimiento", token)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.historial[-1].id").value(notNullValue()))
                .andExpect(jsonPath("$.historial[-1].fromStatus").value("OPEN"))
                .andExpect(jsonPath("$.historial[-1].toStatus").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.historial[-1].changedBy").value("idoia.cebrian"))
                .andExpect(jsonPath("$.historial[-1].changedAt").value(notNullValue()))
                .andExpect(jsonPath("$.historial[-1].comentario").value("Se asigna a mantenimiento"));
        changeStatus(id, "CLOSED", null, token)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.closedAt").value(notNullValue()));
        changeStatus(id, "OPEN", "Reaparece", token)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("OPEN"))
                .andExpect(jsonPath("$.closedAt").value(nullValue()));

        entityManager.flush();
        entityManager.clear();
        JsonNode history = history(id, token);
        assertThat(history.size()).isEqualTo(before + 3);
        for (int i = before; i < history.size(); i++) {
            assertThat(history.get(i).get("id").isNull()).isFalse();
        }
    }

    @Test
    void transicionNoValidaDa409() throws Exception {
        String token = loginToken();
        long id = firstIssueWith("OPEN", token);
        int before = history(id, token).size();

        changeStatus(id, "CLOSED", null, token)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_TRANSITION"));

        entityManager.flush();
        entityManager.clear();
        mockMvc.perform(get("/api/issues/{id}", id).header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.estado").value("OPEN"))
                .andExpect(jsonPath("$.historial.length()").value(before));
    }

    @Test
    void mismoEstadoDa409() throws Exception {
        String token = loginToken();
        long id = firstIssueWith("OPEN", token);

        changeStatus(id, "OPEN", null, token)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("STATUS_UNCHANGED"));
    }

    @Test
    void reabrirSinComentarioDa400() throws Exception {
        String token = loginToken();
        long id = firstIssueWith("CLOSED", token);

        changeStatus(id, "OPEN", "   ", token)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("COMMENT_REQUIRED"));
    }

    @Test
    void peticionesNoValidas() throws Exception {
        String token = loginToken();
        long id = firstIssueWith("OPEN", token);

        changeStatus(99_999L, "IN_PROGRESS", null, token)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("RESOURCE_NOT_FOUND"));
        mockMvc.perform(patch("/api/issues/{id}/status", id)
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
        mockMvc.perform(patch("/api/issues/{id}/status", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"IN_PROGRESS\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    @Test
    void tokenCaducadoDa401() throws Exception {
        long id = firstIssueWith("OPEN", loginToken());
        Instant now = Instant.now();

        // Control: el mismo token sin caducar se acepta, así que el 401 se debe a la caducidad.
        String valid = token(now.plusSeconds(3600));
        mockMvc.perform(get("/api/issues/{id}", id).header("Authorization", "Bearer " + valid))
                .andExpect(status().isOk());

        String expired = token(now.minusSeconds(3600));
        mockMvc.perform(patch("/api/issues/{id}/status", id)
                        .header("Authorization", "Bearer " + expired)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"IN_PROGRESS\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    private String token(Instant expiration) {
        return Jwts.builder()
                .subject("idoia.cebrian")
                .issuedAt(Date.from(expiration.minusSeconds(7200)))
                .expiration(Date.from(expiration))
                .signWith(Keys.hmacShaKeyFor(jwtSecret.getBytes(StandardCharsets.UTF_8)))
                .compact();
    }

    private long firstIssueWith(String estado, String token) throws Exception {
        String body = mockMvc.perform(get("/api/issues")
                        .param("status", estado)
                        .param("size", "1")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(body).get("content").get(0).get("id").asLong();
    }

    private JsonNode history(long id, String token) throws Exception {
        String body = mockMvc.perform(get("/api/issues/{id}", id)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(body).get("historial");
    }

    private ResultActions changeStatus(long id, String to, String comentario, String token) throws Exception {
        var body = objectMapper.createObjectNode().put("status", to);
        if (comentario != null) {
            body.put("comentario", comentario);
        }
        return mockMvc.perform(patch("/api/issues/{id}/status", id)
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body.toString()));
    }
}
