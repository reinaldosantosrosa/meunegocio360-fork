package br.com.meunegocio360.core.empresa.application;

import br.com.meunegocio360.core.empresa.domain.Empresa;
import br.com.meunegocio360.core.empresa.domain.EmpresaRepositorio;
import br.com.meunegocio360.core.empresa.domain.ErroEmpresa;
import java.time.ZoneId;
import java.util.UUID;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class EmpresaAtiva {

  private final EmpresaRepositorio empresaRepositorio;

  public EmpresaAtiva(EmpresaRepositorio empresaRepositorio) {
    this.empresaRepositorio = empresaRepositorio;
  }

  @Transactional(readOnly = true)
  public UUID obterId() {
    return empresaRepositorio
        .buscarAtiva()
        .map(empresa -> empresa.getId())
        .orElseThrow(ErroEmpresa::empresaNaoAtiva);
  }

  @Transactional(readOnly = true)
  public Empresa obter() {
    return empresaRepositorio.buscarAtiva().orElseThrow(ErroEmpresa::empresaNaoAtiva);
  }

  @Transactional(readOnly = true)
  public ZoneId obterZoneId() {
    return ZoneId.of(obter().getFusoHorario());
  }
}
