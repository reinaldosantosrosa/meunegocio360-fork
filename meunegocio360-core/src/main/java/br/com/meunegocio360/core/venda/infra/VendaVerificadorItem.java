package br.com.meunegocio360.core.venda.infra;

import br.com.meunegocio360.core.catalogo.domain.VerificadorVinculoItem;
import br.com.meunegocio360.core.venda.domain.VendaRepositorio;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
public class VendaVerificadorItem implements VerificadorVinculoItem {

  private final VendaRepositorio vendaRepositorio;

  public VendaVerificadorItem(VendaRepositorio vendaRepositorio) {
    this.vendaRepositorio = vendaRepositorio;
  }

  @Override
  public boolean possuiVinculo(UUID itemId) {
    return vendaRepositorio.existePorItemCatalogo(itemId);
  }
}
