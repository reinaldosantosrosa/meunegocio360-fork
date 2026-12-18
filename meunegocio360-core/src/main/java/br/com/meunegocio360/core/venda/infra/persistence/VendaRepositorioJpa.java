package br.com.meunegocio360.core.venda.infra.persistence;

import br.com.meunegocio360.core.venda.domain.RegistroAuditoria;
import br.com.meunegocio360.core.venda.domain.StatusVenda;
import br.com.meunegocio360.core.venda.domain.Venda;
import br.com.meunegocio360.core.venda.domain.VendaPagina;
import br.com.meunegocio360.core.venda.domain.VendaRepositorio;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Repository;

@Repository
public class VendaRepositorioJpa implements VendaRepositorio {

  private final SpringDataVendaRepository vendaRepository;
  private final SpringDataRegistroAuditoriaRepository auditoriaRepository;
  private final SpringDataContadorNumeracaoRepository contadorRepository;

  public VendaRepositorioJpa(
      SpringDataVendaRepository vendaRepository,
      SpringDataRegistroAuditoriaRepository auditoriaRepository,
      SpringDataContadorNumeracaoRepository contadorRepository) {
    this.vendaRepository = vendaRepository;
    this.auditoriaRepository = auditoriaRepository;
    this.contadorRepository = contadorRepository;
  }

  @Override
  public Venda salvar(Venda venda) {
    return vendaRepository.save(venda);
  }

  @Override
  public Optional<Venda> buscarPorIdEEmpresa(UUID id, UUID empresaId) {
    return vendaRepository.findByIdAndEmpresaId(id, empresaId);
  }

  @Override
  public void excluir(Venda venda) {
    vendaRepository.delete(venda);
  }

  @Override
  public boolean existePorCliente(UUID clienteId) {
    return vendaRepository.existsByCliente_Id(clienteId);
  }

  @Override
  public boolean existePorItemCatalogo(UUID itemCatalogoId) {
    return vendaRepository.existsByItemCatalogoId(itemCatalogoId);
  }

  @Override
  public List<RegistroAuditoria> historico(UUID empresaId, UUID vendaId) {
    return auditoriaRepository.findByEmpresaIdAndEntidadeIdOrderByOcorridoEmAsc(empresaId, vendaId);
  }

  @Override
  public VendaPagina listar(
      UUID empresaId,
      String q,
      StatusVenda status,
      UUID clienteId,
      LocalDate de,
      LocalDate ate,
      int page,
      int size,
      String sort) {
    Integer numero = parseNumero(q);
    String busca = q == null || q.isBlank() ? null : q.trim();
    String[] partes = sort.split(",", -1);
    String campo =
        switch (partes[0]) {
          case "dataVenda" -> "dataVenda";
          case "numero" -> "numero";
          case "total" -> "total";
          case "criadoEm" -> "criadoEm";
          default -> throw new IllegalArgumentException("sort inválido");
        };
    Sort.Direction direcao =
        partes.length == 2 && partes[1].equalsIgnoreCase("asc")
            ? Sort.Direction.ASC
            : Sort.Direction.DESC;
    Page<Venda> resultado =
        vendaRepository.listar(
            empresaId,
            status,
            clienteId,
            de,
            ate,
            busca,
            numero,
            PageRequest.of(page, size, Sort.by(direcao, campo)));
    return new VendaPagina(
        resultado.getContent(),
        resultado.getNumber(),
        resultado.getSize(),
        resultado.getTotalElements(),
        resultado.getTotalPages());
  }

  @Override
  public int incrementarNumero(UUID empresaId) {
    contadorRepository.criarSeAusente(empresaId);
    contadorRepository.incrementar(empresaId);
    Integer numero = contadorRepository.ultimoNumero(empresaId);
    return numero == null ? 1 : numero;
  }

  @Override
  public void registrar(RegistroAuditoria auditoria) {
    auditoriaRepository.save(auditoria);
  }

  private static Integer parseNumero(String q) {
    if (q == null || q.isBlank()) {
      return null;
    }
    try {
      return Integer.valueOf(q.trim());
    } catch (NumberFormatException exception) {
      return null;
    }
  }
}
