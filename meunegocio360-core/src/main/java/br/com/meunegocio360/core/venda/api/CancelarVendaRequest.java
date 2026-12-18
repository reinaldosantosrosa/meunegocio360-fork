package br.com.meunegocio360.core.venda.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CancelarVendaRequest(
    @NotNull(message = "é obrigatório") Long versao,
    @NotBlank(message = "é obrigatório")
        @Size(min = 5, max = 300, message = "deve ter entre 5 e 300 caracteres")
        String motivo) {}
