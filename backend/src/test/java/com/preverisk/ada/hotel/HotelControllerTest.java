package com.preverisk.ada.hotel;

import com.preverisk.ada.ApiTestSupport;
import org.junit.jupiter.api.Test;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class HotelControllerTest extends ApiTestSupport {

    @Test
    void listadoDeOchoHoteles() throws Exception {
        mockMvc.perform(get("/api/hotels").header("Authorization", "Bearer " + loginToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(8)))
                .andExpect(jsonPath("$[0].nombre").exists())
                .andExpect(jsonPath("$[0].ciudad").exists())
                .andExpect(jsonPath("$[0].compania").exists());
    }
}
