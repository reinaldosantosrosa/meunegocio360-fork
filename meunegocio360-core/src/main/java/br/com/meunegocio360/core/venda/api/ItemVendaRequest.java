package br.com.meunegocio360.core.venda.api;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record ItemVendaRequest(
    @NotNull(message = "é obrigatório") UUID itemCatalogoId,
    @NotNull(message = "é obrigatório") String quantidade,
    String precoUnitario) {}
