CREATE TABLE refresh_token (
    id UUID NOT NULL,
    usuario_id UUID NOT NULL,
    familia_id UUID NOT NULL,
    token_hash CHAR(64) NOT NULL,
    expira_em TIMESTAMP(6) WITH TIME ZONE NOT NULL,
    revogado_em TIMESTAMP(6) WITH TIME ZONE,
    criado_em TIMESTAMP(6) WITH TIME ZONE NOT NULL,
    CONSTRAINT pk_refresh_token PRIMARY KEY (id),
    CONSTRAINT uk_refresh_token_hash UNIQUE (token_hash),
    CONSTRAINT fk_refresh_token_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuario (id)
);

CREATE INDEX idx_refresh_token_usuario ON refresh_token (usuario_id);
CREATE INDEX idx_refresh_token_familia ON refresh_token (familia_id);
CREATE INDEX idx_refresh_token_limpeza ON refresh_token (expira_em, revogado_em);
