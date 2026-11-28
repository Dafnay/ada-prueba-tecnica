package com.preverisk.ada.config;

import org.junit.jupiter.api.Test;
import org.springframework.dao.InvalidDataAccessApiUsageException;
import org.springframework.http.HttpStatus;

import static org.assertj.core.api.Assertions.assertThat;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void invalidDataAccessDeSortEsInvalidSort() {
        var ex = new InvalidDataAccessApiUsageException(
                "Unable to locate Attribute  with the the given name [foo] on this ManagedType [Issue]");
        var response = handler.handleInvalidDataAccess(ex);
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().code()).isEqualTo("INVALID_SORT");
    }

    @Test
    void invalidDataAccessGenericoEsBadRequest() {
        var ex = new InvalidDataAccessApiUsageException("The given entity must not be null");
        var response = handler.handleInvalidDataAccess(ex);
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().code()).isEqualTo("BAD_REQUEST");
    }
}
