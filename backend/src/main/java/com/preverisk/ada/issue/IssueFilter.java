package com.preverisk.ada.issue;

import java.time.LocalDate;

public record IssueFilter(
        IssueStatus status,
        IssuePriority priority,
        Long hotelId,
        IssueSection section,
        Boolean overdue,
        LocalDate from,
        LocalDate to,
        String q
) {
}
