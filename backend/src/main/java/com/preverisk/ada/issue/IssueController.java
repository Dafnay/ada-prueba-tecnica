package com.preverisk.ada.issue;

import com.preverisk.ada.common.ApiError;
import com.preverisk.ada.common.PageResponse;
import com.preverisk.ada.common.ResourceNotFoundException;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

/**
 * API de no conformidades.
 */
@RestController
@RequestMapping("/api/issues")
@Tag(name = "Issues")
public class IssueController {

    private final IssueRepository issueRepository;
    private final IssueStatusService issueStatusService;

    public IssueController(IssueRepository issueRepository, IssueStatusService issueStatusService) {
        this.issueRepository = issueRepository;
        this.issueStatusService = issueStatusService;
    }

    @GetMapping
    @Transactional(readOnly = true)
    @Operation(summary = "Listado paginado de NC")
    public PageResponse<IssueListResponse> list(
            @RequestParam(required = false) IssueStatus status,
            @RequestParam(required = false) IssuePriority priority,
            @RequestParam(required = false) Long hotelId,
            @RequestParam(required = false) IssueSection section,
            @RequestParam(required = false) Boolean overdue,
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 20, sort = "openedAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        var filter = new IssueFilter(status, priority, hotelId, section, overdue, from, to, q);
        IssueSort.validate(pageable.getSort());
        var spec = IssueSpecifications.fromFilter(filter).and(IssueSpecifications.sorted(pageable.getSort()));
        var paging = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize());
        var page = issueRepository.findAll(spec, paging);
        LocalDate today = LocalDate.now();
        return PageResponse.from(page.map(issue -> IssueListResponse.from(issue, today)));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Detalle de una NC, incluyendo historial de estados")
    public IssueDetailResponse get(@PathVariable Long id) {
        Issue issue = issueRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("No existe la NC " + id));
        return IssueDetailResponse.from(issue, LocalDate.now());
    }

    @PatchMapping("/{id}/status")
    @Operation(
            summary = "Cambia el estado de una NC",
            description = "Transiciones válidas: OPEN → IN_PROGRESS, IN_PROGRESS → CLOSED (rellena closedAt) "
                    + "y CLOSED → OPEN (comentario obligatorio; closedAt vuelve a null). Cada cambio "
                    + "añade una fila al historial con el usuario del token."
    )
    @ApiResponse(responseCode = "200", description = "Estado cambiado; devuelve el detalle con el historial")
    @ApiResponse(responseCode = "400", description = "COMMENT_REQUIRED al reabrir sin comentario, o VALIDATION_ERROR",
            content = @Content(schema = @Schema(implementation = ApiError.class)))
    @ApiResponse(responseCode = "401", description = "UNAUTHORIZED: sin token o con el token caducado",
            content = @Content(schema = @Schema(implementation = ApiError.class)))
    @ApiResponse(responseCode = "404", description = "RESOURCE_NOT_FOUND: la NC no existe",
            content = @Content(schema = @Schema(implementation = ApiError.class)))
    @ApiResponse(responseCode = "409", description = "INVALID_TRANSITION o STATUS_UNCHANGED",
            content = @Content(schema = @Schema(implementation = ApiError.class)))
    public IssueDetailResponse changeStatus(
            @PathVariable Long id,
            @Valid @RequestBody IssueStatusRequest request,
            Authentication authentication
    ) {
        return issueStatusService.changeStatus(id, request.status(), request.comentario(), authentication.getName());
    }
}
