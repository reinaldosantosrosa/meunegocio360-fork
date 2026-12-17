package br.com.meunegocio360.core.venda.domain;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface ContasReceberDaVenda {
  List<ContaReceberResumo> gerar(
      UUID vendaId,
      int numeroVenda,
      UUID clienteId,
      BigDecimal total,
      int parcelas,
      LocalDate primeiroVencimento);

  void cancelar(UUID vendaId, UUID usuarioId);

  List<ContaReceberResumo> resumir(UUID vendaId);

  record ContaReceberResumo(
      UUID id, int parcela, int totalParcelas, BigDecimal valor, LocalDate vencimento) {}
}
