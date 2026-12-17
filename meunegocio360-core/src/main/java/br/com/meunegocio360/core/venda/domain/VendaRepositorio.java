package br.com.meunegocio360.core.venda.domain;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface VendaRepositorio {
  Venda salvar(Venda venda);

  Optional<Venda> buscarPorIdEEmpresa(UUID id, UUID empresaId);

  void excluir(Venda venda);

  boolean existePorCliente(UUID clienteId);

  boolean existePorItemCatalogo(UUID itemCatalogoId);

  List<RegistroAuditoria> historico(UUID empresaId, UUID vendaId);

  VendaPagina listar(
      UUID empresaId,
      String q,
      StatusVenda status,
      UUID clienteId,
      LocalDate de,
      LocalDate ate,
      int page,
      int size,
      String sort);

  int incrementarNumero(UUID empresaId);

  void registrar(RegistroAuditoria auditoria);
}
