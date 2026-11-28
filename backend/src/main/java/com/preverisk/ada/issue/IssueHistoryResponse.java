package com.preverisk.ada.issue;

import java.time.LocalDateTime;

public record IssueHistoryResponse(
        Long id,
        IssueStatus fromStatus,
        IssueStatus toStatus,
        String changedBy,
        LocalDateTime changedAt,
        String comentario
) {
    public static IssueHistoryResponse from(IssueHistory history) {
        return new IssueHistoryResponse(
                history.getId(),
                history.getFromStatus(),
                history.getToStatus(),
                history.getChangedBy(),
                history.getChangedAt(),
                history.getComentario()
        );
    }
}
