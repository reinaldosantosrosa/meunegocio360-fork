CREATE COLLATION IF NOT EXISTS mn360_ci_ai (
    provider = icu,
    locale = 'und-u-ks-level1',
    deterministic = false
);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_catalog.pg_collation
        WHERE collname = 'mn360_ci_ai'
          AND collnamespace = current_schema()::regnamespace
          AND collprovider = 'i'
          AND NOT collisdeterministic
          AND colllocale = 'und-u-ks-level1'
    ) THEN
        RAISE EXCEPTION 'Collation mn360_ci_ai exists with an unexpected configuration';
    END IF;
END
$$;

CREATE TABLE usuario (
    id UUID NOT NULL,
    nome VARCHAR(120) NOT NULL,
    email VARCHAR(160) COLLATE mn360_ci_ai NOT NULL,
    senha_hash VARCHAR(100) NOT NULL,
    perfil VARCHAR(20) NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    tentativas_falhas INTEGER NOT NULL DEFAULT 0,
    bloqueado_ate TIMESTAMP(6) WITH TIME ZONE,
    ultimo_login_em TIMESTAMP(6) WITH TIME ZONE,
    criado_em TIMESTAMP(6) WITH TIME ZONE NOT NULL,
    atualizado_em TIMESTAMP(6) WITH TIME ZONE NOT NULL,
    versao BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT pk_usuario PRIMARY KEY (id),
    CONSTRAINT uk_usuario_email UNIQUE (email)
);
