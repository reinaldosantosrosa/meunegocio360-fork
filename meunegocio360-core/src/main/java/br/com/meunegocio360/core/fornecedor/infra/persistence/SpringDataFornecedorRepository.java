package br.com.meunegocio360.core.fornecedor.infra.persistence;

import br.com.meunegocio360.core.fornecedor.domain.Fornecedor;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SpringDataFornecedorRepository extends JpaRepository<Fornecedor, UUID> {

  @Query(
      value =
          """
          select f.*
          from fornecedor f
          where f.empresa_id = :empresaId
            and (:ativo is null or f.ativo = :ativo)
            and (
              :busca is null
              or lower(unaccent(f.nome collate "C")) collate "C"
                  like lower(unaccent(concat('%', :busca, '%') collate "C")) collate "C"
              or (
                :buscaDocumento is not null
                and f.documento like concat('%', :buscaDocumento, '%')
              )
            )
            and (:sort = 'nome' or :sort = 'criadoEm')
          order by
            case when :sort = 'nome'
              then lower(unaccent(f.nome collate "C")) collate "C"
            end,
            case when :sort = 'criadoEm' then f.criado_em end,
            f.id asc
          """,
      countQuery =
          """
          select count(*)
          from fornecedor f
          where f.empresa_id = :empresaId
            and (:ativo is null or f.ativo = :ativo)
            and (
              :busca is null
              or lower(unaccent(f.nome collate "C")) collate "C"
                  like lower(unaccent(concat('%', :busca, '%') collate "C")) collate "C"
              or (
                :buscaDocumento is not null
                and f.documento like concat('%', :buscaDocumento, '%')
              )
            )
            and (:sort = 'nome' or :sort = 'criadoEm')
          """,
      nativeQuery = true)
  Page<Fornecedor> listar(
      @Param("empresaId") UUID empresaId,
      @Param("ativo") Boolean ativo,
      @Param("busca") String busca,
      @Param("buscaDocumento") String buscaDocumento,
      @Param("sort") String sort,
      Pageable pageable);

  Optional<Fornecedor> findByIdAndEmpresaId(UUID id, UUID empresaId);

  Optional<Fornecedor> findByDocumentoAndEmpresaId(String documento, UUID empresaId);

  Optional<Fornecedor> findByDocumentoAndEmpresaIdAndIdNot(
      String documento, UUID empresaId, UUID id);
}
