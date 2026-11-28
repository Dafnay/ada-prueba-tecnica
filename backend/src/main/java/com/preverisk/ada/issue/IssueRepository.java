package com.preverisk.ada.issue;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface IssueRepository extends JpaRepository<Issue, Long>, JpaSpecificationExecutor<Issue> {

    @EntityGraph(attributePaths = {"hotel", "audit", "historial"})
    @Query("SELECT i FROM Issue i WHERE i.id = :id")
    Optional<Issue> findDetailedById(@Param("id") Long id);
}
