CREATE TABLE cliente (
    id UUID NOT NULL,
    empresa_id UUID NOT NULL,
    tipo_pessoa VARCHAR(10) NOT NULL,
    nome VARCHAR(150) COLLATE mn360_ci_ai NOT NULL,
    documento VARCHAR(14) NOT NULL,
    email VARCHAR(160),
    telefone VARCHAR(11),
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em TIMESTAMP(6) WITH TIME ZONE NOT NULL,
    atualizado_em TIMESTAMP(6) WITH TIME ZONE NOT NULL,
    versao BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT pk_cliente PRIMARY KEY (id),
    CONSTRAINT fk_cliente_empresa FOREIGN KEY (empresa_id) REFERENCES empresa (id),
    CONSTRAINT uk_cliente_empresa_documento UNIQUE (empresa_id, documento)
);

CREATE INDEX idx_cliente_empresa_nome ON cliente (empresa_id, nome);
CREATE INDEX idx_cliente_empresa_ativo ON cliente (empresa_id, ativo);
