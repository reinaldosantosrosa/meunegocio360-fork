package br.com.meunegocio360.core.venda.infra.persistence;

import br.com.meunegocio360.core.venda.domain.RegistroAuditoria;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SpringDataRegistroAuditoriaRepository
    extends JpaRepository<RegistroAuditoria, UUID> {
  List<RegistroAuditoria> findByEmpresaIdAndEntidadeIdOrderByOcorridoEmAsc(
      UUID empresaId, UUID entidadeId);
}
