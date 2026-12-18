CREATE COLLATION app_text_ai_ci (
    provider = icu,
    locale = 'und-u-ks-level1',
    deterministic = false
);

CREATE TABLE usuario (
    id UUID NOT NULL,
    nome VARCHAR(120) NOT NULL,
    email VARCHAR(160) COLLATE app_text_ai_ci NOT NULL,
    senha_hash VARCHAR(100) NOT NULL,
    perfil VARCHAR(20) NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    tentativas_falhas INT NOT NULL DEFAULT 0,
    bloqueado_ate TIMESTAMP(6) NULL,
    ultimo_login_em TIMESTAMP(6) NULL,
    criado_em TIMESTAMP(6) NOT NULL,
    atualizado_em TIMESTAMP(6) NOT NULL,
    versao BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT pk_usuario PRIMARY KEY (id),
    CONSTRAINT uk_usuario_email UNIQUE (email)
);
