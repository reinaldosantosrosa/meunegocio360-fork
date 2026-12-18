package br.com.meunegocio360.core.venda.api;

import br.com.meunegocio360.core.venda.application.VendaService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.net.URI;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/v1/vendas")
@Tag(name = "Vendas", description = "Registro e confirmação de vendas.")
public class VendaController {

  private final VendaService vendaService;

  public VendaController(VendaService vendaService) {
    this.vendaService = vendaService;
  }

  @GetMapping
  @PreAuthorize("hasAnyRole('ADMIN', 'OPERADOR_COMERCIAL')")
  @Operation(summary = "Listar vendas paginadas com filtros combináveis.")
  public VendaResponses.PaginaVendaResponse listar(
      @RequestParam(required = false) String q,
      @RequestParam(defaultValue = "TODAS") String status,
      @RequestParam(required = false) UUID clienteId,
      @RequestParam(required = false) LocalDate de,
      @RequestParam(required = false) LocalDate ate,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "20") int size,
      @RequestParam(defaultValue = "dataVenda,desc") String sort) {
    return vendaService.listar(q, status, clienteId, de, ate, page, size, sort);
  }

  @PostMapping
  @PreAuthorize("hasAnyRole('ADMIN', 'OPERADOR_COMERCIAL')")
  @Operation(summary = "Criar rascunho de venda.")
  public ResponseEntity<VendaResponses.VendaResponse> criar(
      @Valid @RequestBody CriarVendaRequest request) {
    VendaResponses.VendaResponse venda = vendaService.criar(request);
    URI location =
        ServletUriComponentsBuilder.fromCurrentRequestUri()
            .path("/{id}")
            .buildAndExpand(venda.id())
            .toUri();
    return ResponseEntity.created(location).body(venda);
  }

  @GetMapping("/{id}")
  @PreAuthorize("hasAnyRole('ADMIN', 'OPERADOR_COMERCIAL')")
  @Operation(summary = "Consultar venda com itens e histórico.")
  public VendaResponses.VendaResponse consultar(@PathVariable UUID id) {
    return vendaService.consultar(id);
  }

  @PutMapping("/{id}")
  @PreAuthorize("hasAnyRole('ADMIN', 'OPERADOR_COMERCIAL')")
  @Operation(summary = "Editar rascunho com substituição completa dos itens.")
  public VendaResponses.VendaResponse atualizar(
      @PathVariable UUID id, @Valid @RequestBody AtualizarVendaRequest request) {
    return vendaService.atualizar(id, request);
  }

  @DeleteMapping("/{id}")
  @PreAuthorize("hasAnyRole('ADMIN', 'OPERADOR_COMERCIAL')")
  @Operation(summary = "Excluir somente rascunho.")
  public ResponseEntity<Void> excluir(@PathVariable UUID id) {
    vendaService.excluir(id);
    return ResponseEntity.noContent().build();
  }

  @PostMapping("/{id}/confirmacao")
  @PreAuthorize("hasAnyRole('ADMIN', 'OPERADOR_COMERCIAL')")
  @Operation(summary = "Confirmar venda e atribuir número sequencial.")
  public VendaResponses.VendaResponse confirmar(
      @PathVariable UUID id,
      @Valid @RequestBody ConfirmarVendaRequest request,
      @AuthenticationPrincipal Jwt jwt) {
    return vendaService.confirmar(id, request, UUID.fromString(jwt.getSubject()));
  }

  @PostMapping("/{id}/cancelamento")
  @PreAuthorize("hasAnyRole('ADMIN', 'OPERADOR_COMERCIAL')")
  @Operation(summary = "Cancelar venda confirmada.")
  public VendaResponses.VendaResponse cancelar(
      @PathVariable UUID id,
      @Valid @RequestBody CancelarVendaRequest request,
      @AuthenticationPrincipal Jwt jwt) {
    return vendaService.cancelar(id, request, UUID.fromString(jwt.getSubject()));
  }
}
