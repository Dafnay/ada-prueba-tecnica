package com.preverisk.ada.audit;

import java.time.LocalDate;

public record AuditResponse(
        Long id,
        Long hotelId,
        String hotelNombre,
        String plantilla,
        LocalDate fecha,
        Integer puntuacion,
        String auditor,
        AuditStatus estado
) {
    public static AuditResponse from(Audit audit) {
        return new AuditResponse(
                audit.getId(),
                audit.getHotel().getId(),
                audit.getHotel().getNombre(),
                audit.getPlantilla(),
                audit.getFecha(),
                audit.getPuntuacion(),
                audit.getAuditor(),
                audit.getEstado()
        );
    }
}
