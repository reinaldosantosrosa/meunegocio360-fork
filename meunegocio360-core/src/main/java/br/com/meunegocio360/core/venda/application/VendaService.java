package br.com.meunegocio360.core.venda.application;

import br.com.meunegocio360.core.auth.domain.Usuario;
import br.com.meunegocio360.core.auth.domain.UsuarioRepositorio;
import br.com.meunegocio360.core.catalogo.domain.ItemCatalogo;
import br.com.meunegocio360.core.catalogo.domain.ItemCatalogoRepositorio;
import br.com.meunegocio360.core.cliente.domain.Cliente;
import br.com.meunegocio360.core.cliente.domain.ClienteRepositorio;
import br.com.meunegocio360.core.empresa.application.EmpresaAtiva;
import br.com.meunegocio360.core.shared.error.ErroDeNegocio;
import br.com.meunegocio360.core.venda.api.AtualizarVendaRequest;
import br.com.meunegocio360.core.venda.api.CancelarVendaRequest;
import br.com.meunegocio360.core.venda.api.ConfirmarVendaRequest;
import br.com.meunegocio360.core.venda.api.CriarVendaRequest;
import br.com.meunegocio360.core.venda.api.ItemVendaRequest;
import br.com.meunegocio360.core.venda.api.VendaResponses;
import br.com.meunegocio360.core.venda.domain.ContasReceberDaVenda;
import br.com.meunegocio360.core.venda.domain.ErroVenda;
import br.com.meunegocio360.core.venda.domain.ItemVenda;
import br.com.meunegocio360.core.venda.domain.RegistroAuditoria;
import br.com.meunegocio360.core.venda.domain.StatusVenda;
import br.com.meunegocio360.core.venda.domain.Venda;
import br.com.meunegocio360.core.venda.domain.VendaPagina;
import br.com.meunegocio360.core.venda.domain.VendaRepositorio;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class VendaService {

  private static final BigDecimal LIMITE_MONETARIO = new BigDecimal("9999999999.99");

  private final VendaRepositorio vendaRepositorio;
  private final ClienteRepositorio clienteRepositorio;
  private final ItemCatalogoRepositorio itemRepositorio;
  private final UsuarioRepositorio usuarioRepositorio;
  private final EmpresaAtiva empresaAtiva;
  private final List<ContasReceberDaVenda> contasReceber;
  private final Clock clock;

  public VendaService(
      VendaRepositorio vendaRepositorio,
      ClienteRepositorio clienteRepositorio,
      ItemCatalogoRepositorio itemRepositorio,
      UsuarioRepositorio usuarioRepositorio,
      EmpresaAtiva empresaAtiva,
      List<ContasReceberDaVenda> contasReceber,
      Clock clock) {
    this.vendaRepositorio = vendaRepositorio;
    this.clienteRepositorio = clienteRepositorio;
    this.itemRepositorio = itemRepositorio;
    this.usuarioRepositorio = usuarioRepositorio;
    this.empresaAtiva = empresaAtiva;
    this.contasReceber = contasReceber;
    this.clock = clock;
  }

  @Transactional(readOnly = true)
  public VendaResponses.PaginaVendaResponse listar(
      String q,
      String status,
      UUID clienteId,
      LocalDate de,
      LocalDate ate,
      int page,
      int size,
      String sort) {
    if (page < 0 || size < 1 || size > 100) {
      throw ErroVenda.parametroInvalido("page/size", "page deve ser >= 0 e size entre 1 e 100");
    }
    if (de != null && ate != null && de.isAfter(ate)) {
      throw ErroVenda.parametroInvalido("de/ate", "de não pode ser posterior a ate");
    }
    StatusVenda statusFiltro = parseStatus(status);
    if (!List.of(
            "dataVenda,asc",
            "dataVenda,desc",
            "numero,asc",
            "numero,desc",
            "total,asc",
            "total,desc",
            "criadoEm,asc",
            "criadoEm,desc")
        .contains(sort)) {
      throw ErroVenda.parametroInvalido(
          "sort", "sort deve ser dataVenda, numero, total ou criadoEm com direção asc ou desc");
    }
    VendaPagina pagina =
        vendaRepositorio.listar(
            empresaAtiva.obterId(), q, statusFiltro, clienteId, de, ate, page, size, sort);
    return new VendaResponses.PaginaVendaResponse(
        pagina.content().stream().map(this::respostaCompleta).toList(),
        pagina.page(),
        pagina.size(),
        pagina.totalElements(),
        pagina.totalPages());
  }

  @Transactional
  public VendaResponses.VendaResponse criar(CriarVendaRequest request) {
    UUID empresaId = empresaAtiva.obterId();
    Cliente cliente = clienteValido(request.clienteId(), empresaId);
    LocalDate dataVenda =
        request.dataVenda() == null
            ? LocalDate.now(empresaAtiva.obterZoneId())
            : request.dataVenda();
    Venda venda =
        new Venda(
            empresaId,
            cliente,
            dataVenda,
            normalizarObservacao(request.observacao()),
            clock.instant());
    venda.substituirItens(criarItens(venda, empresaId, request.itens()), clock.instant());
    try {
      return respostaCompleta(vendaRepositorio.salvar(venda));
    } catch (ObjectOptimisticLockingFailureException exception) {
      throw ErroVenda.versaoDesatualizada();
    }
  }

  @Transactional(readOnly = true)
  public VendaResponses.VendaResponse consultar(UUID id) {
    return respostaCompleta(buscar(id));
  }

  @Transactional
  public VendaResponses.VendaResponse atualizar(UUID id, AtualizarVendaRequest request) {
    UUID empresaId = empresaAtiva.obterId();
    Venda venda = buscar(id);
    validarVersao(venda, request.versao());
    if (venda.getStatus() != StatusVenda.RASCUNHO) {
      throw ErroVenda.statusInvalido();
    }
    Cliente cliente = clienteValido(request.clienteId(), empresaId);
    LocalDate dataVenda = request.dataVenda() == null ? venda.getDataVenda() : request.dataVenda();
    venda.atualizar(
        cliente, dataVenda, normalizarObservacao(request.observacao()), clock.instant());
    venda.substituirItens(criarItens(venda, empresaId, request.itens()), clock.instant());
    try {
      return respostaCompleta(vendaRepositorio.salvar(venda));
    } catch (ObjectOptimisticLockingFailureException exception) {
      throw ErroVenda.versaoDesatualizada();
    }
  }

  @Transactional
  public void excluir(UUID id) {
    Venda venda = buscar(id);
    if (venda.getStatus() != StatusVenda.RASCUNHO) {
      throw ErroVenda.statusInvalido();
    }
    vendaRepositorio.excluir(venda);
  }

  @Transactional
  public VendaResponses.VendaResponse confirmar(
      UUID id, ConfirmarVendaRequest request, UUID usuarioId) {
    Venda venda = buscar(id);
    validarVersao(venda, request.versao());
    if (venda.getStatus() != StatusVenda.RASCUNHO) {
      throw ErroVenda.statusInvalido();
    }
    if (venda.getItens().isEmpty()) {
      throw ErroVenda.semItens();
    }
    if (venda.getTotal().compareTo(BigDecimal.ZERO) <= 0) {
      throw ErroVenda.totalZero();
    }
    UUID empresaId = venda.getEmpresaId();
    Cliente cliente = clienteValido(venda.getCliente().getId(), empresaId);
    for (ItemVenda item : venda.getItens()) {
      ItemCatalogo catalogo =
          itemRepositorio
              .buscarPorIdEEmpresa(item.getItemCatalogoId(), empresaId)
              .orElseThrow(() -> ErroVenda.itemInvalido((int) item.getOrdem()));
      if (!catalogo.isAtivo()) {
        throw ErroVenda.itemInvalido((int) item.getOrdem());
      }
    }
    int parcelas = request.parcelas() == null ? 1 : request.parcelas();
    LocalDate primeiroVencimento =
        request.primeiroVencimento() == null ? venda.getDataVenda() : request.primeiroVencimento();
    if (primeiroVencimento.isBefore(venda.getDataVenda())) {
      throw ErroVenda.parametroInvalido(
          "primeiroVencimento", "não pode ser anterior à data da venda");
    }
    if (contasReceber.isEmpty()) {
      throw new ErroDeNegocio(
          422,
          "SALE_RECEIVABLE_GENERATION_FAILED",
          "Geração indisponível",
          "Nenhuma implementação da porta ContasReceberDaVenda está registrada.");
    }
    Instant agora = clock.instant();
    int numero = vendaRepositorio.incrementarNumero(empresaId);
    venda.confirmar(numero, usuarioId, agora);
    vendaRepositorio.registrar(
        new RegistroAuditoria(
            empresaId, "VENDA", venda.getId(), "VENDA_CONFIRMADA", usuarioId, agora, null));
    List<ContasReceberDaVenda.ContaReceberResumo> contas;
    try {
      contas =
          contasReceber
              .get(0)
              .gerar(
                  venda.getId(),
                  numero,
                  cliente.getId(),
                  venda.getTotal(),
                  parcelas,
                  primeiroVencimento);
      if (contas.isEmpty()) {
        throw new ErroDeNegocio(
            422,
            "SALE_RECEIVABLE_GENERATION_FAILED",
            "Falha na geração",
            "A porta não gerou contas a receber para a venda.");
      }
    } catch (RuntimeException exception) {
      throw exception;
    }
    try {
      return respostaCompleta(vendaRepositorio.salvar(venda), contas);
    } catch (ObjectOptimisticLockingFailureException exception) {
      throw ErroVenda.versaoDesatualizada();
    }
  }

  @Transactional
  public VendaResponses.VendaResponse cancelar(
      UUID id, CancelarVendaRequest request, UUID usuarioId) {
    Venda venda = buscar(id);
    validarVersao(venda, request.versao());
    if (venda.getStatus() != StatusVenda.CONFIRMADA) {
      throw ErroVenda.statusInvalido();
    }
    Instant agora = clock.instant();
    for (ContasReceberDaVenda porta : contasReceber) {
      porta.cancelar(venda.getId(), usuarioId);
    }
    venda.cancelar(usuarioId, request.motivo().trim(), agora);
    vendaRepositorio.registrar(
        new RegistroAuditoria(
            venda.getEmpresaId(),
            "VENDA",
            venda.getId(),
            "VENDA_CANCELADA",
            usuarioId,
            agora,
            request.motivo().trim()));
    try {
      return respostaCompleta(vendaRepositorio.salvar(venda));
    } catch (ObjectOptimisticLockingFailureException exception) {
      throw ErroVenda.versaoDesatualizada();
    }
  }

  private List<ItemVenda> criarItens(Venda venda, UUID empresaId, List<ItemVendaRequest> requests) {
    if (requests == null) {
      return List.of();
    }
    if (requests.size() > 100) {
      throw ErroVenda.parametroInvalido("itens", "devem ser no máximo 100 itens");
    }
    List<ItemVenda> itens = new ArrayList<>();
    BigDecimal totalVenda = BigDecimal.ZERO.setScale(2);
    Instant agora = clock.instant();
    for (int indice = 0; indice < requests.size(); indice++) {
      final int indiceLinha = indice;
      ItemVendaRequest request = requests.get(indice);
      ItemCatalogo catalogo =
          itemRepositorio
              .buscarPorIdEEmpresa(request.itemCatalogoId(), empresaId)
              .orElseThrow(() -> ErroVenda.itemInvalido(indiceLinha));
      if (!catalogo.isAtivo()) {
        throw ErroVenda.itemInvalido(indice);
      }
      BigDecimal quantidade = parseQuantidade(request.quantidade(), indice);
      BigDecimal preco =
          request.precoUnitario() == null
              ? catalogo.getPreco().setScale(2)
              : parsePreco(request.precoUnitario(), indice);
      BigDecimal totalItem = quantidade.multiply(preco).setScale(2, RoundingMode.HALF_UP);
      if (totalItem.compareTo(LIMITE_MONETARIO) > 0) {
        throw ErroVenda.limiteTotal();
      }
      totalVenda = totalVenda.add(totalItem);
      if (totalVenda.compareTo(LIMITE_MONETARIO) > 0) {
        throw ErroVenda.limiteTotal();
      }
      itens.add(new ItemVenda(empresaId, catalogo, indice, quantidade, preco, totalItem, agora));
    }
    return itens;
  }

  private Cliente clienteValido(UUID clienteId, UUID empresaId) {
    return clienteRepositorio
        .buscarPorIdEEmpresa(clienteId, empresaId)
        .filter(Cliente::isAtivo)
        .orElseThrow(ErroVenda::clienteInvalido);
  }

  private Venda buscar(UUID id) {
    return vendaRepositorio
        .buscarPorIdEEmpresa(id, empresaAtiva.obterId())
        .orElseThrow(ErroVenda::naoEncontrada);
  }

  private static void validarVersao(Venda venda, long versao) {
    if (venda.getVersao() != versao) {
      throw ErroVenda.versaoDesatualizada();
    }
  }

  private static BigDecimal parseQuantidade(String valor, int indice) {
    try {
      BigDecimal quantidade = new BigDecimal(valor);
      if (quantidade.compareTo(BigDecimal.ZERO) <= 0) {
        throw ErroVenda.parametroInvalido(
            "itens[" + indice + "].quantidade", "deve ser maior que zero");
      }
      if (quantidade.scale() > 3 || quantidade.compareTo(new BigDecimal("999999.999")) > 0) {
        throw ErroVenda.parametroInvalido(
            "itens[" + indice + "].quantidade", "deve ter até 3 casas e máximo 999999.999");
      }
      return quantidade.setScale(3);
    } catch (NumberFormatException exception) {
      throw ErroVenda.parametroInvalido(
          "itens[" + indice + "].quantidade", "deve ser um número válido");
    }
  }

  private static BigDecimal parsePreco(String valor, int indice) {
    try {
      BigDecimal preco = new BigDecimal(valor);
      if (preco.compareTo(BigDecimal.ZERO) < 0) {
        throw ErroVenda.parametroInvalido(
            "itens[" + indice + "].precoUnitario", "deve ser maior ou igual a zero");
      }
      if (preco.scale() > 2 || preco.compareTo(LIMITE_MONETARIO) > 0) {
        throw ErroVenda.parametroInvalido(
            "itens[" + indice + "].precoUnitario", "deve ter até 2 casas e máximo 9999999999.99");
      }
      return preco.setScale(2);
    } catch (NumberFormatException exception) {
      throw ErroVenda.parametroInvalido(
          "itens[" + indice + "].precoUnitario", "deve ser um número válido");
    }
  }

  private static String normalizarObservacao(String observacao) {
    return observacao == null || observacao.isBlank() ? null : observacao.trim();
  }

  private static StatusVenda parseStatus(String status) {
    if (status == null || status.isBlank()) {
      return null;
    }
    if ("TODAS".equalsIgnoreCase(status.trim())) {
      return null;
    }
    try {
      StatusVenda valor = StatusVenda.valueOf(status.trim().toUpperCase(Locale.ROOT));
      return valor;
    } catch (IllegalArgumentException exception) {
      throw ErroVenda.parametroInvalido(
          "status", "deve ser RASCUNHO, CONFIRMADA, CANCELADA ou TODAS");
    }
  }

  private VendaResponses.VendaResponse respostaCompleta(Venda venda) {
    List<ContasReceberDaVenda.ContaReceberResumo> contas =
        venda.getStatus() == StatusVenda.CONFIRMADA && !contasReceber.isEmpty()
            ? contasReceber.get(0).resumir(venda.getId())
            : List.of();
    return respostaCompleta(venda, contas);
  }

  private VendaResponses.VendaResponse respostaCompleta(
      Venda venda, List<ContasReceberDaVenda.ContaReceberResumo> contasPorta) {
    Cliente cliente = venda.getCliente();
    List<VendaResponses.ItemVendaResponse> itens =
        venda.getItens().stream()
            .map(
                item ->
                    new VendaResponses.ItemVendaResponse(
                        item.getId(),
                        item.getItemCatalogoId(),
                        item.getCodigo(),
                        item.getNome(),
                        item.getTipo(),
                        item.getUnidade(),
                        item.getQuantidade().setScale(3).toPlainString(),
                        item.getPrecoUnitario().setScale(2).toPlainString(),
                        item.getTotal().setScale(2).toPlainString()))
            .toList();
    List<VendaResponses.ContaReceberResumo> contas =
        venda.getStatus() == StatusVenda.RASCUNHO
            ? List.of()
            : contasPorta.stream()
                .map(
                    conta ->
                        new VendaResponses.ContaReceberResumo(
                            conta.id(),
                            conta.parcela(),
                            conta.totalParcelas(),
                            conta.valor().setScale(2).toPlainString(),
                            conta.vencimento()))
                .toList();
    List<VendaResponses.HistoricoResponse> historico =
        vendaRepositorio.historico(venda.getEmpresaId(), venda.getId()).stream()
            .map(
                registro ->
                    new VendaResponses.HistoricoResponse(
                        registro.getAcao(),
                        nomeUsuario(registro.getUsuarioId()),
                        registro.getOcorridoEm(),
                        registro.getDetalhe()))
            .toList();
    return new VendaResponses.VendaResponse(
        venda.getId(),
        venda.getNumero(),
        venda.getStatus().name(),
        new VendaResponses.ClienteResumo(
            cliente.getId(), cliente.getNome(), cliente.getDocumento()),
        venda.getDataVenda(),
        venda.getObservacao(),
        itens,
        venda.getTotal().setScale(2).toPlainString(),
        venda.getConfirmadaEm(),
        usuarioResumo(venda.getConfirmadaPor()),
        venda.getCanceladaEm(),
        usuarioResumo(venda.getCanceladaPor()),
        venda.getMotivoCancelamento(),
        contas,
        historico,
        venda.getCriadoEm(),
        venda.getAtualizadoEm(),
        venda.getVersao());
  }

  private VendaResponses.UsuarioResumo usuarioResumo(UUID usuarioId) {
    if (usuarioId == null) {
      return null;
    }
    return usuarioRepositorio
        .buscarPorId(usuarioId)
        .map(usuario -> new VendaResponses.UsuarioResumo(usuario.getId(), usuario.getNome()))
        .orElse(new VendaResponses.UsuarioResumo(usuarioId, "Usuário"));
  }

  private String nomeUsuario(UUID usuarioId) {
    return usuarioRepositorio.buscarPorId(usuarioId).map(Usuario::getNome).orElse("Usuário");
  }
}
