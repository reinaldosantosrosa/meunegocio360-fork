package br.com.meunegocio360.core.venda.infra.persistence;

import br.com.meunegocio360.core.venda.domain.StatusVenda;
import br.com.meunegocio360.core.venda.domain.Venda;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SpringDataVendaRepository extends JpaRepository<Venda, UUID> {

  @EntityGraph(attributePaths = {"cliente", "itens", "itens.itemCatalogo"})
  Optional<Venda> findByIdAndEmpresaId(UUID id, UUID empresaId);

  boolean existsByCliente_Id(UUID clienteId);

  @Query("select count(i) > 0 from ItemVenda i where i.itemCatalogo.id = :itemId")
  boolean existsByItemCatalogoId(@Param("itemId") UUID itemId);

  @EntityGraph(attributePaths = {"cliente", "itens", "itens.itemCatalogo"})
  @Query(
      value =
          """
          select v from Venda v
          where v.empresaId = :empresaId
            and (:status is null or v.status = :status)
            and (:clienteId is null or v.cliente.id = :clienteId)
            and (:de is null or v.dataVenda >= :de)
            and (:ate is null or v.dataVenda <= :ate)
            and (:q is null
              or (:numero is not null and v.numero = :numero)
              or lower(v.cliente.nome) like lower(concat('%', :q, '%')))
          """,
      countQuery =
          """
          select count(v) from Venda v
          where v.empresaId = :empresaId
            and (:status is null or v.status = :status)
            and (:clienteId is null or v.cliente.id = :clienteId)
            and (:de is null or v.dataVenda >= :de)
            and (:ate is null or v.dataVenda <= :ate)
            and (:q is null
              or (:numero is not null and v.numero = :numero)
              or lower(v.cliente.nome) like lower(concat('%', :q, '%')))
          """)
  Page<Venda> listar(
      @Param("empresaId") UUID empresaId,
      @Param("status") StatusVenda status,
      @Param("clienteId") UUID clienteId,
      @Param("de") LocalDate de,
      @Param("ate") LocalDate ate,
      @Param("q") String q,
      @Param("numero") Integer numero,
      Pageable pageable);
}
