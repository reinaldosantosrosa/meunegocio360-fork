package br.com.meunegocio360.core.venda.api;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class VendaResponses {
  private VendaResponses() {}

  public record VendaResponse(
      UUID id,
      Integer numero,
      String status,
      ClienteResumo cliente,
      LocalDate dataVenda,
      String observacao,
      List<ItemVendaResponse> itens,
      String total,
      Instant confirmadaEm,
      UsuarioResumo confirmadaPor,
      Instant canceladaEm,
      UsuarioResumo canceladaPor,
      String motivoCancelamento,
      List<ContaReceberResumo> contasReceber,
      List<HistoricoResponse> historico,
      Instant criadoEm,
      Instant atualizadoEm,
      long versao) {}

  public record ClienteResumo(UUID id, String nome, String documento) {}

  public record UsuarioResumo(UUID id, String nome) {}

  public record ItemVendaResponse(
      UUID id,
      UUID itemCatalogoId,
      String codigo,
      String nome,
      String tipo,
      String unidade,
      String quantidade,
      String precoUnitario,
      String total) {}

  public record ContaReceberResumo(
      UUID id, int parcela, int totalParcelas, String valor, LocalDate vencimento) {}

  public record HistoricoResponse(
      String acao, String usuario, Instant ocorridoEm, String detalhe) {}

  public record PaginaVendaResponse(
      List<VendaResponse> content, int page, int size, long totalElements, int totalPages) {}
}
