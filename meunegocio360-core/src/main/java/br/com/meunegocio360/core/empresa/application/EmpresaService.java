package br.com.meunegocio360.core.empresa.application;

import br.com.meunegocio360.core.empresa.api.AlterarSituacaoEmpresaRequest;
import br.com.meunegocio360.core.empresa.api.AtualizarEmpresaRequest;
import br.com.meunegocio360.core.empresa.api.CriarEmpresaRequest;
import br.com.meunegocio360.core.empresa.api.EmpresaInativaResponse;
import br.com.meunegocio360.core.empresa.api.EmpresaResponse;
import br.com.meunegocio360.core.empresa.api.PaginaEmpresaResponse;
import br.com.meunegocio360.core.empresa.domain.ConflitoEmpresa;
import br.com.meunegocio360.core.empresa.domain.Empresa;
import br.com.meunegocio360.core.empresa.domain.EmpresaRepositorio;
import br.com.meunegocio360.core.empresa.domain.PaginaEmpresas;
import br.com.meunegocio360.core.shared.error.ErroDeNegocio;
import java.time.Clock;
import java.util.UUID;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EmpresaService {

  private final EmpresaRepositorio empresaRepositorio;
  private final Clock clock;

  public EmpresaService(EmpresaRepositorio empresaRepositorio, Clock clock) {
    this.empresaRepositorio = empresaRepositorio;
    this.clock = clock;
  }

  @Transactional(readOnly = true)
  public Empresa buscarAtiva() {
    return empresaRepositorio.buscarAtiva().orElseThrow(ErroEmpresa::empresaNaoRegistrada);
  }

  @Transactional(readOnly = true)
  public PaginaEmpresaResponse<EmpresaInativaResponse> listarInativas(int page, int size) {
    validarPaginacao(page, size);
    PaginaEmpresas resultado = empresaRepositorio.listarInativas(page, size);
    return new PaginaEmpresaResponse<>(
        resultado.content().stream().map(EmpresaService::respostaInativa).toList(),
        resultado.page(),
        resultado.size(),
        resultado.totalElements(),
        resultado.totalPages());
  }

  @Transactional
  public Empresa cadastrar(
      String razaoSocial,
      String nomeFantasia,
      String cnpj,
      String email,
      String telefone,
      String fusoHorario,
      String moeda) {
    if (empresaRepositorio.existePorCnpj(cnpj)) {
      throw ErroEmpresa.cnpjDuplicado();
    }
    if (empresaRepositorio.buscarAtiva().isPresent()) {
      throw ErroEmpresa.empresaAtivaJaExiste();
    }
    return empresaRepositorio.salvarEAtualizar(
        new Empresa(
            razaoSocial, nomeFantasia, cnpj, email, telefone, fusoHorario, moeda, clock.instant()));
  }

  @Transactional
  public Empresa atualizar(
      UUID id,
      long versao,
      String razaoSocial,
      String nomeFantasia,
      String cnpj,
      String email,
      String telefone,
      String fusoHorario,
      String moeda) {
    Empresa empresa =
        empresaRepositorio.buscarPorId(id).orElseThrow(ErroEmpresa::empresaNaoEncontrada);
    validarVersao(empresa, versao);
    if (!empresa.getCnpj().equals(cnpj) && empresaRepositorio.existePorCnpj(cnpj)) {
      throw ErroEmpresa.cnpjDuplicado();
    }
    empresa.atualizar(
        razaoSocial, nomeFantasia, cnpj, email, telefone, fusoHorario, moeda, clock.instant());
    return salvarComControleDeConcorrencia(empresa);
  }

  @Transactional
  public Empresa alterarSituacao(UUID id, boolean ativa, long versao) {
    Empresa empresa =
        empresaRepositorio.buscarPorId(id).orElseThrow(ErroEmpresa::empresaNaoEncontrada);
    validarVersao(empresa, versao);
    empresa.alterarSituacao(ativa, clock.instant());
    return salvarComControleDeConcorrencia(empresa);
  }

  private Empresa salvarComControleDeConcorrencia(Empresa empresa) {
    try {
      return empresaRepositorio.salvarEAtualizar(empresa);
    } catch (ObjectOptimisticLockingFailureException exception) {
      throw ErroEmpresa.versaoConflitante();
    }
  }

  private static void validarVersao(Empresa empresa, long versao) {
    if (empresa.getVersao() != versao) {
      throw ErroEmpresa.versaoConflitante();
    }
  }

  private static void validarPaginacao(int page, int size) {
    if (page < 0 || size < 1 || size > 100) {
      throw new ErroDeNegocio(
          400,
          "VALIDATION_ERROR",
          "Dados inválidos",
          "page deve ser maior ou igual a 0 e size deve estar entre 1 e 100.");
    }
  }

  private static ErroDeNegocio traduzir(ConflitoEmpresa conflito) {
    return switch (conflito.getTipo()) {
      case CNPJ_DUPLICADO -> cnpjDuplicado();
      case EMPRESA_ATIVA -> empresaAtiva();
    };
  }

  private static ErroDeNegocio cnpjDuplicado() {
    return new ErroDeNegocio(
        409,
        "COMPANY_CNPJ_DUPLICATE",
        "CNPJ já cadastrado",
        "Já existe uma empresa cadastrada com este CNPJ.");
  }

  private static ErroDeNegocio empresaAtiva() {
    return new ErroDeNegocio(
        409,
        "COMPANY_ALREADY_ACTIVE",
        "Já existe uma empresa ativa",
        "Inative a empresa atual antes de cadastrar ou reativar outra.");
  }

  private static ErroDeNegocio versaoDesatualizada() {
    return new ErroDeNegocio(
        409,
        "VERSION_CONFLICT",
        "Conflito de versão",
        "A empresa foi alterada por outra operação. Consulte os dados atuais e tente novamente.");
  }

  private static EmpresaResponse resposta(Empresa empresa) {
    return new EmpresaResponse(
        empresa.getId(),
        empresa.getRazaoSocial(),
        empresa.getNomeFantasia(),
        empresa.getCnpj(),
        empresa.getEmail(),
        empresa.getTelefone(),
        empresa.getFusoHorario(),
        empresa.getMoeda(),
        empresa.isAtiva(),
        empresa.getCriadoEm(),
        empresa.getAtualizadoEm(),
        empresa.getVersao());
  }

  private static EmpresaInativaResponse respostaInativa(Empresa empresa) {
    return new EmpresaInativaResponse(
        empresa.getId(),
        empresa.getRazaoSocial(),
        empresa.getNomeFantasia(),
        empresa.getCnpj(),
        empresa.getVersao());
  }
}
