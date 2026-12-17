package br.com.meunegocio360.core.venda.infra.persistence;

import br.com.meunegocio360.core.venda.domain.ContadorNumeracao;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SpringDataContadorNumeracaoRepository
    extends JpaRepository<ContadorNumeracao, ContadorNumeracao.Chave> {

  @Modifying
  @Query(
      value =
          """
          insert ignore into contador_numeracao
            (empresa_id, tipo, ultimo_numero)
          values (:empresaId, 'VENDA', 0)
          """,
      nativeQuery = true)
  void criarSeAusente(@Param("empresaId") UUID empresaId);

  @Modifying
  @Query(
      value =
          """
          update contador_numeracao
          set ultimo_numero = ultimo_numero + 1
          where empresa_id = :empresaId and tipo = 'VENDA'
          """,
      nativeQuery = true)
  int incrementar(@Param("empresaId") UUID empresaId);

  @Query(
      value =
          """
          select ultimo_numero
          from contador_numeracao
          where empresa_id = :empresaId and tipo = 'VENDA'
          """,
      nativeQuery = true)
  Integer ultimoNumero(@Param("empresaId") UUID empresaId);
}
