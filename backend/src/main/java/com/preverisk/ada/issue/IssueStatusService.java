package com.preverisk.ada.issue;

import com.preverisk.ada.common.ApiException;
import com.preverisk.ada.common.ResourceNotFoundException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;

/**
 * Cambio de estado de una NC. Ciclo de vida: OPEN → IN_PROGRESS → CLOSED, y CLOSED → OPEN para
 * reabrir, con comentario obligatorio. Cada cambio deja una fila en el historial.
 */
@Service
public class IssueStatusService {

    private static final Map<IssueStatus, IssueStatus> NEXT = Map.of(
            IssueStatus.OPEN, IssueStatus.IN_PROGRESS,
            IssueStatus.IN_PROGRESS, IssueStatus.CLOSED,
            IssueStatus.CLOSED, IssueStatus.OPEN
    );

    // Los mensajes de error los enseña la interfaz: los estados van con su nombre en español.
    private static final Map<IssueStatus, String> NAMES = Map.of(
            IssueStatus.OPEN, "abierta",
            IssueStatus.IN_PROGRESS, "en curso",
            IssueStatus.CLOSED, "cerrada"
    );

    private final IssueRepository issueRepository;

    public IssueStatusService(IssueRepository issueRepository) {
        this.issueRepository = issueRepository;
    }

    @Transactional
    public IssueDetailResponse changeStatus(Long id, IssueStatus to, String comentario, String changedBy) {
        Issue issue = issueRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("No existe la NC " + id));
        IssueStatus from = issue.getEstado();
        if (from == to) {
            throw new ApiException(HttpStatus.CONFLICT, "STATUS_UNCHANGED", "La NC ya está en ese estado");
        }
        if (NEXT.get(from) != to) {
            throw new ApiException(HttpStatus.CONFLICT, "INVALID_TRANSITION",
                    "No se puede pasar de " + NAMES.get(from) + " a " + NAMES.get(to));
        }
        String comment = comentario == null || comentario.isBlank() ? null : comentario.strip();
        if (to == IssueStatus.OPEN && comment == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "COMMENT_REQUIRED",
                    "Para reabrir una NC hace falta un comentario");
        }

        LocalDateTime now = LocalDateTime.now();
        issue.setEstado(to);
        issue.setClosedAt(to == IssueStatus.CLOSED ? now : null);
        issue.getHistorial().add(IssueHistory.of(issue, from, to, changedBy, now, comment));
        // Se escribe ya para que la fila nueva salga en la respuesta con su id.
        issueRepository.flush();
        return IssueDetailResponse.from(issue, LocalDate.now());
    }
}
