package br.com.meunegocio360.core.venda.infra;

import br.com.meunegocio360.core.venda.domain.ContasReceberDaVenda;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;

@Component
public class ContasReceberDaVendaSimulada implements ContasReceberDaVenda {

  private final Map<UUID, List<ContaReceberResumo>> contas = new ConcurrentHashMap<>();

  @Override
  public List<ContaReceberResumo> gerar(
      UUID vendaId,
      int numeroVenda,
      UUID clienteId,
      BigDecimal total,
      int parcelas,
      LocalDate primeiroVencimento) {
    if (!contas.containsKey(vendaId)) {
      BigDecimal base = total.divide(BigDecimal.valueOf(parcelas), 2, RoundingMode.DOWN);
      List<ContaReceberResumo> geradas = new ArrayList<>();
      BigDecimal acumulado = BigDecimal.ZERO.setScale(2);
      for (int indice = 1; indice <= parcelas; indice++) {
        BigDecimal valor =
            indice == parcelas ? total.subtract(acumulado).setScale(2, RoundingMode.DOWN) : base;
        LocalDate vencimento =
            indice == 1
                ? primeiroVencimento
                : adicionarMesSemUltrapassarDia(primeiroVencimento, indice - 1);
        geradas.add(
            new ContaReceberResumo(
                UUID.randomUUID(), indice, parcelas, valor.setScale(2), vencimento));
        acumulado = acumulado.add(valor);
      }
      contas.put(vendaId, List.copyOf(geradas));
    }
    return List.copyOf(contas.get(vendaId));
  }

  @Override
  public void cancelar(UUID vendaId, UUID usuarioId) {
    contas.remove(vendaId);
  }

  @Override
  public List<ContaReceberResumo> resumir(UUID vendaId) {
    return List.copyOf(contas.getOrDefault(vendaId, List.of()));
  }

  private static LocalDate adicionarMesSemUltrapassarDia(LocalDate data, int meses) {
    LocalDate inicio = data.plusMonths(meses);
    int dia = data.getDayOfMonth();
    int ultimoDia = inicio.lengthOfMonth();
    return inicio.withDayOfMonth(Math.min(dia, ultimoDia));
  }
}
