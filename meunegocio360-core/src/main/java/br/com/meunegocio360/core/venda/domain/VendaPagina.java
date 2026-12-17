package br.com.meunegocio360.core.venda.domain;

import java.util.List;

public record VendaPagina(
    List<Venda> content, int page, int size, long totalElements, int totalPages) {}
