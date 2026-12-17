package br.com.meunegocio360.core.venda.domain;

import br.com.meunegocio360.core.cliente.domain.Cliente;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.hibernate.annotations.UuidGenerator;

@Entity
@Table(name = "venda")
public class Venda {

  @Id
  @UuidGenerator
  @Column(name = "id")
  private UUID id;

  @Column(name = "empresa_id", nullable = false)
  private UUID empresaId;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "cliente_id", nullable = false)
  private Cliente cliente;

  @Column private Integer numero;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 10)
  private StatusVenda status;

  @Column(name = "data_venda", nullable = false)
  private LocalDate dataVenda;

  @Column(length = 500)
  private String observacao;

  @Column(nullable = false, precision = 12, scale = 2)
  private BigDecimal total;

  @Column(name = "confirmada_em")
  private Instant confirmadaEm;

  @Column(name = "confirmada_por")
  private UUID confirmadaPor;

  @Column(name = "cancelada_em")
  private Instant canceladaEm;

  @Column(name = "cancelada_por")
  private UUID canceladaPor;

  @Column(name = "motivo_cancelamento", length = 300)
  private String motivoCancelamento;

  @Column(name = "criado_em", nullable = false)
  private Instant criadoEm;

  @Column(name = "atualizado_em", nullable = false)
  private Instant atualizadoEm;

  @Version
  @Column(nullable = false)
  private long versao;

  @OneToMany(mappedBy = "venda", cascade = CascadeType.ALL, orphanRemoval = true)
  @OrderBy("ordem ASC")
  private List<ItemVenda> itens = new ArrayList<>();

  protected Venda() {}

  public Venda(
      UUID empresaId, Cliente cliente, LocalDate dataVenda, String observacao, Instant agora) {
    this.empresaId = empresaId;
    this.cliente = cliente;
    this.status = StatusVenda.RASCUNHO;
    this.dataVenda = dataVenda;
    this.observacao = observacao;
    this.total = BigDecimal.ZERO.setScale(2);
    this.criadoEm = agora;
    this.atualizadoEm = agora;
  }

  public void substituirItens(List<ItemVenda> novosItens, Instant agora) {
    itens.clear();
    for (ItemVenda item : novosItens) {
      item.definirVenda(this);
      itens.add(item);
    }
    recalcularTotal();
    atualizadoEm = agora;
  }

  public void atualizar(Cliente cliente, LocalDate dataVenda, String observacao, Instant agora) {
    this.cliente = cliente;
    this.dataVenda = dataVenda;
    this.observacao = observacao;
    atualizadoEm = agora;
  }

  public void confirmar(int numero, UUID usuarioId, Instant agora) {
    this.numero = numero;
    this.status = StatusVenda.CONFIRMADA;
    this.confirmadaEm = agora;
    this.confirmadaPor = usuarioId;
    atualizadoEm = agora;
  }

  public void cancelar(UUID usuarioId, String motivo, Instant agora) {
    this.status = StatusVenda.CANCELADA;
    this.canceladaEm = agora;
    this.canceladaPor = usuarioId;
    this.motivoCancelamento = motivo;
    atualizadoEm = agora;
  }

  public void recalcularTotal() {
    total =
        itens.stream()
            .map(ItemVenda::getTotal)
            .reduce(BigDecimal.ZERO.setScale(2), BigDecimal::add)
            .setScale(2);
  }

  public UUID getId() {
    return id;
  }

  public UUID getEmpresaId() {
    return empresaId;
  }

  public Cliente getCliente() {
    return cliente;
  }

  public Integer getNumero() {
    return numero;
  }

  public StatusVenda getStatus() {
    return status;
  }

  public LocalDate getDataVenda() {
    return dataVenda;
  }

  public String getObservacao() {
    return observacao;
  }

  public BigDecimal getTotal() {
    return total;
  }

  public Instant getConfirmadaEm() {
    return confirmadaEm;
  }

  public UUID getConfirmadaPor() {
    return confirmadaPor;
  }

  public Instant getCanceladaEm() {
    return canceladaEm;
  }

  public UUID getCanceladaPor() {
    return canceladaPor;
  }

  public String getMotivoCancelamento() {
    return motivoCancelamento;
  }

  public Instant getCriadoEm() {
    return criadoEm;
  }

  public Instant getAtualizadoEm() {
    return atualizadoEm;
  }

  public long getVersao() {
    return versao;
  }

  public List<ItemVenda> getItens() {
    return itens;
  }
}
