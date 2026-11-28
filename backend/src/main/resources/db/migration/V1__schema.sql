-- Esquema base de la mini-plataforma de NC (H2 MODE=MySQL y MySQL 8).
-- Todas las fechas/textos del seed son ficticios.

CREATE TABLE hotel (
    id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    nombre     VARCHAR(150) NOT NULL,
    ciudad     VARCHAR(100) NOT NULL,
    compania   VARCHAR(150) NOT NULL
);

CREATE TABLE audit (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    hotel_id    BIGINT NOT NULL,
    plantilla   VARCHAR(120) NOT NULL,
    fecha       DATE NOT NULL,
    puntuacion  INT NOT NULL,
    auditor     VARCHAR(120) NOT NULL,
    estado      VARCHAR(30) NOT NULL,
    CONSTRAINT fk_audit_hotel FOREIGN KEY (hotel_id) REFERENCES hotel (id),
    CONSTRAINT chk_audit_puntuacion CHECK (puntuacion >= 0 AND puntuacion <= 100)
);

CREATE INDEX idx_audit_hotel ON audit (hotel_id);
CREATE INDEX idx_audit_fecha ON audit (fecha);

CREATE TABLE issue (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    audit_id     BIGINT NOT NULL,
    hotel_id     BIGINT NOT NULL,
    titulo       VARCHAR(250) NOT NULL,
    descripcion  VARCHAR(2000) NOT NULL,
    seccion      VARCHAR(40) NOT NULL,
    prioridad    VARCHAR(20) NOT NULL,
    estado       VARCHAR(20) NOT NULL,
    responsable  VARCHAR(120) NOT NULL,
    opened_at    DATETIME NOT NULL,
    due_date     DATE NOT NULL,
    closed_at    DATETIME NULL,
    CONSTRAINT fk_issue_audit FOREIGN KEY (audit_id) REFERENCES audit (id),
    CONSTRAINT fk_issue_hotel FOREIGN KEY (hotel_id) REFERENCES hotel (id)
);

CREATE INDEX idx_issue_estado ON issue (estado);
CREATE INDEX idx_issue_prioridad ON issue (prioridad);
CREATE INDEX idx_issue_hotel ON issue (hotel_id);
CREATE INDEX idx_issue_seccion ON issue (seccion);
CREATE INDEX idx_issue_opened ON issue (opened_at);
CREATE INDEX idx_issue_due ON issue (due_date);
CREATE INDEX idx_issue_audit ON issue (audit_id);

CREATE TABLE issue_history (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    issue_id    BIGINT NOT NULL,
    from_status VARCHAR(20) NULL,
    to_status   VARCHAR(20) NOT NULL,
    changed_by  VARCHAR(120) NOT NULL,
    changed_at  DATETIME NOT NULL,
    comentario  VARCHAR(1000) NULL,
    CONSTRAINT fk_history_issue FOREIGN KEY (issue_id) REFERENCES issue (id)
);

CREATE INDEX idx_history_issue ON issue_history (issue_id);
CREATE INDEX idx_history_changed ON issue_history (changed_at);
