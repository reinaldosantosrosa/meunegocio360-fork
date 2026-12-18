package br.com.meunegocio360.core.venda.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.util.UUID;

@Entity
@Table(name = "contador_numeracao")
@IdClass(ContadorNumeracao.Chave.class)
public class ContadorNumeracao {

  @Id
  @Column(name = "empresa_id")
  private UUID empresaId;

  @Id
  @Column(length = 20)
  private String tipo;

  @Column(name = "ultimo_numero", nullable = false)
  private int ultimoNumero;

  protected ContadorNumeracao() {}

  public ContadorNumeracao(UUID empresaId, String tipo) {
    this.empresaId = empresaId;
    this.tipo = tipo;
    this.ultimoNumero = 0;
  }

  public UUID getEmpresaId() {
    return empresaId;
  }

  public int getUltimoNumero() {
    return ultimoNumero;
  }

  public static class Chave implements Serializable {
    public UUID empresaId;
    public String tipo;

    public Chave() {}

    public Chave(UUID empresaId, String tipo) {
      this.empresaId = empresaId;
      this.tipo = tipo;
    }
  }
}
