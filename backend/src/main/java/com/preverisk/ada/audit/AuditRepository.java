package com.preverisk.ada.audit;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AuditRepository extends JpaRepository<Audit, Long> {

    @EntityGraph(attributePaths = "hotel")
    Page<Audit> findAllByHotelId(Long hotelId, Pageable pageable);

    @Override
    @EntityGraph(attributePaths = "hotel")
    Page<Audit> findAll(Pageable pageable);
}
