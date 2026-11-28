package com.preverisk.ada.issue;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record IssueDetailResponse(
        Long id,
        Long auditId,
        String auditPlantilla,
        Long hotelId,
        String hotelNombre,
        String ciudad,
        String titulo,
        String descripcion,
        IssueSection seccion,
        IssuePriority prioridad,
        IssueStatus estado,
        String responsable,
        LocalDateTime openedAt,
        LocalDate dueDate,
        LocalDateTime closedAt,
        boolean overdue,
        List<IssueHistoryResponse> historial
) {
    public static IssueDetailResponse from(Issue issue, LocalDate today) {
        return new IssueDetailResponse(
                issue.getId(),
                issue.getAudit().getId(),
                issue.getAudit().getPlantilla(),
                issue.getHotel().getId(),
                issue.getHotel().getNombre(),
                issue.getHotel().getCiudad(),
                issue.getTitulo(),
                issue.getDescripcion(),
                issue.getSeccion(),
                issue.getPrioridad(),
                issue.getEstado(),
                issue.getResponsable(),
                issue.getOpenedAt(),
                issue.getDueDate(),
                issue.getClosedAt(),
                issue.isOverdue(today),
                issue.getHistorial().stream().map(IssueHistoryResponse::from).toList()
        );
    }
}
