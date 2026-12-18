package br.com.meunegocio360.core.venda.domain;

import br.com.meunegocio360.core.catalogo.domain.ItemCatalogo;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.UuidGenerator;

@Entity
@Table(name = "item_venda")
public class ItemVenda {

  @Id @UuidGenerator private UUID id;

  @Column(name = "empresa_id", nullable = false)
  private UUID empresaId;

  @ManyToOne
  @JoinColumn(name = "venda_id", nullable = false)
  private Venda venda;

  @ManyToOne
  @JoinColumn(name = "item_catalogo_id", nullable = false)
  private ItemCatalogo itemCatalogo;

  @Column(nullable = false)
  private short ordem;

  @Column(length = 40)
  private String codigo;

  @Column(nullable = false, length = 150)
  private String nome;

  @Column(nullable = false, length = 10)
  private String tipo;

  @Column(nullable = false, length = 6)
  private String unidade;

  @Column(nullable = false, precision = 9, scale = 3)
  private BigDecimal quantidade;

  @Column(name = "preco_unitario", nullable = false, precision = 12, scale = 2)
  private BigDecimal precoUnitario;

  @Column(nullable = false, precision = 12, scale = 2)
  private BigDecimal total;

  @Column(name = "criado_em", nullable = false)
  private Instant criadoEm;

  @Column(name = "atualizado_em", nullable = false)
  private Instant atualizadoEm;

  @Version
  @Column(nullable = false)
  private long versao;

  protected ItemVenda() {}

  public ItemVenda(
      UUID empresaId,
      ItemCatalogo itemCatalogo,
      int ordem,
      BigDecimal quantidade,
      BigDecimal precoUnitario,
      BigDecimal total,
      Instant agora) {
    this.empresaId = empresaId;
    this.itemCatalogo = itemCatalogo;
    this.ordem = (short) ordem;
    this.codigo = itemCatalogo.getCodigo();
    this.nome = itemCatalogo.getNome();
    this.tipo = itemCatalogo.getTipo().name();
    this.unidade = itemCatalogo.getUnidade();
    this.quantidade = quantidade;
    this.precoUnitario = precoUnitario;
    this.total = total;
    this.criadoEm = agora;
    this.atualizadoEm = agora;
  }

  void definirVenda(Venda venda) {
    this.venda = venda;
  }

  public UUID getId() {
    return id;
  }

  public UUID getItemCatalogoId() {
    return itemCatalogo.getId();
  }

  public short getOrdem() {
    return ordem;
  }

  public String getCodigo() {
    return codigo;
  }

  public String getNome() {
    return nome;
  }

  public String getTipo() {
    return tipo;
  }

  public String getUnidade() {
    return unidade;
  }

  public BigDecimal getQuantidade() {
    return quantidade;
  }

  public BigDecimal getPrecoUnitario() {
    return precoUnitario;
  }

  public BigDecimal getTotal() {
    return total;
  }
}
