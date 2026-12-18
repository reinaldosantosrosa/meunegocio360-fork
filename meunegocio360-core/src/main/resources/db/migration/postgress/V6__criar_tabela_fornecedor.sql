CREATE TABLE fornecedor (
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
    CONSTRAINT pk_fornecedor PRIMARY KEY (id),
    CONSTRAINT fk_fornecedor_empresa FOREIGN KEY (empresa_id) REFERENCES empresa (id),
    CONSTRAINT uk_fornecedor_empresa_documento UNIQUE (empresa_id, documento)
);

CREATE INDEX idx_fornecedor_empresa_nome ON fornecedor (empresa_id, nome);
CREATE INDEX idx_fornecedor_empresa_ativo ON fornecedor (empresa_id, ativo);
