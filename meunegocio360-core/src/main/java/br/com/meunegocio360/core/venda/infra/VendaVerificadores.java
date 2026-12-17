package br.com.meunegocio360.core.venda.infra;

import br.com.meunegocio360.core.cliente.domain.VerificadorVinculoCliente;
import br.com.meunegocio360.core.venda.domain.VendaRepositorio;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
public class VendaVerificadores implements VerificadorVinculoCliente {

  private final VendaRepositorio vendaRepositorio;

  public VendaVerificadores(VendaRepositorio vendaRepositorio) {
    this.vendaRepositorio = vendaRepositorio;
  }

  @Override
  public boolean possuiVinculo(UUID clienteId) {
    return vendaRepositorio.existePorCliente(clienteId);
  }
}
