package com.preverisk.ada.audit;

import com.preverisk.ada.common.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/audits")
@Tag(name = "Audits")
public class AuditController {

    private final AuditRepository auditRepository;

    public AuditController(AuditRepository auditRepository) {
        this.auditRepository = auditRepository;
    }

    @GetMapping
    @Operation(summary = "Listado paginado de auditorías")
    public PageResponse<AuditResponse> list(
            @RequestParam(required = false) Long hotelId,
            @PageableDefault(size = 20, sort = "fecha", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        Pageable stable = withIdTieBreak(pageable);
        var page = hotelId == null
                ? auditRepository.findAll(stable)
                : auditRepository.findAllByHotelId(hotelId, stable);
        return PageResponse.from(page.map(AuditResponse::from));
    }

    static Pageable withIdTieBreak(Pageable pageable) {
        Sort sort = pageable.getSort();
        boolean sortsById = false;
        if (sort.isSorted()) {
            for (Sort.Order order : sort) {
                if ("id".equals(order.getProperty())) {
                    sortsById = true;
                    break;
                }
            }
        }
        if (!sortsById) {
            sort = sort.isSorted() ? sort.and(Sort.by(Sort.Direction.ASC, "id")) : Sort.by("id");
        }
        return PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), sort);
    }
}
