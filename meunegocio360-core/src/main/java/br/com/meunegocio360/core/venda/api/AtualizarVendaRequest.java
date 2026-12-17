package br.com.meunegocio360.core.venda.api;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record AtualizarVendaRequest(
    @NotNull(message = "é obrigatório") UUID clienteId,
    LocalDate dataVenda,
    @Size(max = 500, message = "deve ter no máximo 500 caracteres") String observacao,
    @Size(max = 100, message = "deve ter no máximo 100 itens") List<ItemVendaRequest> itens,
    @NotNull(message = "é obrigatório") Long versao) {}
