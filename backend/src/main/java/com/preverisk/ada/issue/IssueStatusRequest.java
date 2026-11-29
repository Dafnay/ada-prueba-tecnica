package com.preverisk.ada.issue;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record IssueStatusRequest(
        @NotNull IssueStatus status,
        @Size(max = 1000) String comentario
) {
}
