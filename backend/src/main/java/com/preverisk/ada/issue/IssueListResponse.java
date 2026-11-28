package com.preverisk.ada.issue;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record IssueListResponse(
        Long id,
        Long auditId,
        Long hotelId,
        String hotelNombre,
        String titulo,
        IssueSection seccion,
        IssuePriority prioridad,
        IssueStatus estado,
        String responsable,
        LocalDateTime openedAt,
        LocalDate dueDate,
        LocalDateTime closedAt,
        boolean overdue
) {
    public static IssueListResponse from(Issue issue, LocalDate today) {
        return new IssueListResponse(
                issue.getId(),
                issue.getAudit().getId(),
                issue.getHotel().getId(),
                issue.getHotel().getNombre(),
                issue.getTitulo(),
                issue.getSeccion(),
                issue.getPrioridad(),
                issue.getEstado(),
                issue.getResponsable(),
                issue.getOpenedAt(),
                issue.getDueDate(),
                issue.getClosedAt(),
                issue.isOverdue(today)
        );
    }
}
