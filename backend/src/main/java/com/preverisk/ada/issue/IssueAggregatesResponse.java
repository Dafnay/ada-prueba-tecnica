package com.preverisk.ada.issue;

import java.time.LocalDate;
import java.util.List;

/**
 * Cifras del cuadro de mando calculadas en la base de datos. Los desgloses cuentan solo las NC
 * pendientes (abiertas o en curso).
 */
public record IssueAggregatesResponse(
        LocalDate referenceDate,
        Kpis kpis,
        List<ResponsableGroup> byResponsable,
        List<SectionGroup> bySection,
        List<HotelGroup> byHotel,
        List<PriorityGroup> byPriority
) {

    /**
     * {@code closedOnTimeRate} y {@code avgDaysToClose} son null si no hay NC cerradas.
     */
    public record Kpis(
            long pending,
            long open,
            long inProgress,
            long overdue,
            long criticalOrHighPending,
            long dueSoon,
            long closed,
            Double closedOnTimeRate,
            Double avgDaysToClose
    ) {
    }

    public record ResponsableGroup(String responsable, long total, long overdue) {
    }

    public record SectionGroup(IssueSection seccion, long total, long overdue) {
    }

    public record HotelGroup(Long hotelId, String hotelNombre, long total, long overdue) {
    }

    public record PriorityGroup(IssuePriority prioridad, long total, long overdue) {
    }
}
