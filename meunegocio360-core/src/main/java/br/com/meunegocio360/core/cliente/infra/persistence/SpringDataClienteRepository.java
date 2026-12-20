package br.com.meunegocio360.core.cliente.infra.persistence;

import br.com.meunegocio360.core.cliente.domain.Cliente;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SpringDataClienteRepository extends JpaRepository<Cliente, UUID> {

  @Query(
      value =
          """
          select c.*
          from cliente c
          where c.empresa_id = :empresaId
            and (:ativo is null or c.ativo = :ativo)
            and (
              :nome is null
              or lower(unaccent(c.nome collate "C")) collate "C"
                  like lower(unaccent(concat('%', :nome, '%') collate "C")) collate "C"
              or (
                :documento is not null
                and c.documento like concat('%', :documento, '%')
              )
            )
          order by
            case when :ordenacao = 'nome' and :direcao = 'ASC'
              then lower(unaccent(c.nome collate "C")) collate "C" end asc,
            case when :ordenacao = 'nome' and :direcao = 'DESC'
              then lower(unaccent(c.nome collate "C")) collate "C" end desc,
            case when :ordenacao = 'criadoEm' and :direcao = 'ASC'
              then c.criado_em end asc,
            case when :ordenacao = 'criadoEm' and :direcao = 'DESC'
              then c.criado_em end desc,
            c.id asc
          """,
      countQuery =
          """
          select count(*)
          from cliente c
          where c.empresa_id = :empresaId
            and (:ativo is null or c.ativo = :ativo)
            and (
              :nome is null
              or lower(unaccent(c.nome collate "C")) collate "C"
                  like lower(unaccent(concat('%', :nome, '%') collate "C")) collate "C"
              or (
                :documento is not null
                and c.documento like concat('%', :documento, '%')
              )
            )
          """,
      nativeQuery = true)
  Page<Cliente> pesquisar(
      @Param("empresaId") UUID empresaId,
      @Param("nome") String nome,
      @Param("documento") String documento,
      @Param("ativo") Boolean ativo,
      @Param("ordenacao") String ordenacao,
      @Param("direcao") String direcao,
      Pageable pageable);

  Optional<Cliente> findByIdAndEmpresaId(UUID id, UUID empresaId);

  boolean existsByEmpresaIdAndDocumento(UUID empresaId, String documento);
}
