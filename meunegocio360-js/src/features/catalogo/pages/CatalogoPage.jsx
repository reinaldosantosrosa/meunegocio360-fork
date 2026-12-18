import { useCallback, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, Form, Table } from 'react-bootstrap'
import { Link, useLocation, useNavigate } from 'react-router'
import { ApiError } from '../../../shared/lib/http.js'
import { useUrlFilters } from '../../../shared/hooks/useUrlFilters.js'
import { usePageTitle } from '../../../shared/lib/usePageTitle.js'
import { formatarPrecoBRL } from '../../../shared/lib/preco.js'
import { ConfirmModal } from '../../../shared/ui/ConfirmModal.jsx'
import { ErrorAlert } from '../../../shared/ui/ErrorAlert.jsx'
import { ListToolbar } from '../../../shared/ui/ListToolbar.jsx'
import { Paginacao } from '../../../shared/ui/Paginacao.jsx'
import { StatusBadge } from '../../../shared/ui/StatusBadge.jsx'
import {
  alterarSituacaoItemCatalogo,
  excluirItemCatalogo,
} from '../api/catalogoApi.js'
import { useBuscaItensCatalogo } from '../hooks/useBuscaItensCatalogo.js'
import { useCategoriasAtivas } from '../hooks/useCategorias.js'
import { CATALOGO_QUERY_KEY, CATEGORIAS_QUERY_KEY } from '../queryKeys.js'

const PAGE_SIZE = 20
const CATALOGO_URL_FILTERS = Object.freeze({
  tipo: Object.freeze({
    defaultValue: '',
    validValues: Object.freeze(['', 'PRODUTO', 'SERVICO']),
  }),
  categoriaId: Object.freeze({ defaultValue: '' }),
})

function mensagemErroSituacao(error) {
  if (error.code === 'VERSION_CONFLICT') {
    return 'Os dados do item foram alterados. Recarregue a lista antes de tentar novamente.'
  }
  if (error.status === 403 || error.code === 'ACCESS_DENIED') {
    return 'Você não tem permissão para alterar este item.'
  }
  if (error.code === 'ITEM_NOT_FOUND') {
    return 'Este item não existe mais.'
  }
  return 'Não foi possível atualizar a situação do item. Verifique sua conexão e tente novamente.'
}

function mensagemErroExclusao(error) {
  if (error.status === 422 && error.code === 'ITEM_HAS_HISTORY') {
    return {
      kind: 'history',
      message:
        'Este item possui vendas ou compras vinculadas e não pode ser excluído. Você pode inativá-lo.',
    }
  }
  if (error.status === 404 && error.code === 'ITEM_NOT_FOUND') {
    return { kind: 'not-found', message: 'Este item não existe mais.' }
  }
  if (error.status === 409 && error.code === 'VERSION_CONFLICT') {
    return {
      kind: 'version',
      message:
        'Os dados do item foram alterados. Recarregue a lista antes de tentar novamente.',
    }
  }
  if (error.status === 403 || error.code === 'ACCESS_DENIED') {
    return {
      kind: 'error',
      message: 'Você não tem permissão para excluir este item.',
    }
  }
  return {
    kind: 'error',
    message:
      'Não foi possível excluir o item. Verifique sua conexão e tente novamente.',
    retryable: error.status === 0 || error.status >= 500,
  }
}

export default function CatalogoPage() {
  const { q, tipo, categoriaId, situacao, page, setFilters, clearFilters } =
    useUrlFilters({ extraFilters: CATALOGO_URL_FILTERS })
  const queryClient = useQueryClient()
  const location = useLocation()
  const navigate = useNavigate()
  const [notice, setNotice] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteError, setDeleteError] = useState(null)
  const [deactivateTarget, setDeactivateTarget] = useState(null)
  const [deactivateError, setDeactivateError] = useState(null)

  usePageTitle('Catálogo')

  const itemsQuery = useBuscaItensCatalogo({
    q,
    tipo,
    categoriaId,
    situacao,
    page,
    size: PAGE_SIZE,
    sort: 'nome',
  })
  const categoriesQuery = useCategoriasAtivas()
  const statusMutation = useMutation({
    mutationFn: ({ id, ativo, versao }) =>
      alterarSituacaoItemCatalogo(id, ativo, versao),
  })
  const deleteMutation = useMutation({ mutationFn: excluirItemCatalogo })

  const handleSearchChange = useCallback(
    (value) => setFilters({ q: value, page: 0 }),
    [setFilters],
  )
  const handleSituationChange = useCallback(
    (value) => setFilters({ situacao: value, page: 0 }),
    [setFilters],
  )
  const handlePageChange = useCallback(
    (value) => setFilters({ page: value }),
    [setFilters],
  )

  async function atualizarListas() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: CATALOGO_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: CATEGORIAS_QUERY_KEY }),
    ])
  }

  async function recarregarAlvo(id, setTarget, clearError) {
    const result = await itemsQuery.refetch()
    const current = result.data?.content.find((item) => item.id === id)
    setTarget(current ?? null)
    clearError(null)
  }

  async function alterarSituacao(item, ativo, modal = null) {
    setNotice(null)
    if (modal === 'delete') setDeleteError(null)
    else if (modal === 'deactivate') setDeactivateError(null)
    else setActionError(null)

    try {
      await statusMutation.mutateAsync({
        id: item.id,
        ativo,
        versao: item.versao,
      })
      setNotice({
        message: ativo ? 'Item reativado.' : 'Item inativado.',
        variant: 'success',
      })
      if (modal === 'delete') setDeleteTarget(null)
      else if (modal === 'deactivate') setDeactivateTarget(null)
      await atualizarListas()
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      const errorState = {
        message: mensagemErroSituacao(error),
        retryable: error.status === 0 || error.status >= 500,
        reloadRequired: error.code === 'VERSION_CONFLICT',
        retry: { item, ativo },
      }
      if (modal === 'delete') setDeleteError({ ...errorState, kind: 'action' })
      else if (modal === 'deactivate') setDeactivateError(errorState)
      else setActionError(errorState)
    }
  }

  async function excluirSelecionado() {
    if (!deleteTarget) return
    setNotice(null)
    setDeleteError(null)
    try {
      await deleteMutation.mutateAsync(deleteTarget.id)
      setNotice({ message: 'Item excluído.', variant: 'success' })
      setDeleteTarget(null)
      await atualizarListas()
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      const errorState = mensagemErroExclusao(error)
      if (errorState.kind === 'not-found') {
        setNotice({ message: errorState.message, variant: 'info' })
        setDeleteTarget(null)
        await atualizarListas()
      } else {
        setDeleteError(errorState)
      }
    }
  }

  function iniciarEdicao(item) {
    navigate(`/catalogo/${item.id}`, {
      state: { returnTo: `${location.pathname}${location.search}` },
    })
  }

  const items = itemsQuery.data?.content ?? []
  const hasFilters =
    Boolean(q.trim()) ||
    tipo !== '' ||
    categoriaId !== '' ||
    situacao !== 'ATIVO'
  const successMessage = location.state?.successMessage

  return (
    <div className="container app-page py-4 py-md-5">
      <section className="app-card card shadow-sm">
        <div className="card-body p-4 p-md-5">
          <header className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
            <h1 className="h2 mb-0">Catálogo</h1>
            <div className="d-flex flex-wrap gap-2">
              <Link
                to="/catalogo/categorias"
                className="btn btn-outline-dark min-touch-target"
              >
                Gerenciar categorias
              </Link>
              <Button
                type="button"
                variant="primary"
                className="min-touch-target"
                onClick={() =>
                  navigate('/catalogo/novo', {
                    state: {
                      returnTo: `${location.pathname}${location.search}`,
                    },
                  })
                }
              >
                Novo item
              </Button>
            </div>
          </header>

          {successMessage && (
            <Alert variant="success" role="status">
              {successMessage}
            </Alert>
          )}
          {notice && (
            <Alert variant={notice.variant} role="status">
              {notice.message}
            </Alert>
          )}
          {actionError && (
            <ErrorAlert
              onRetry={
                actionError.retryable
                  ? () =>
                      alterarSituacao(
                        actionError.retry.item,
                        actionError.retry.ativo,
                      )
                  : undefined
              }
              onReload={
                actionError.reloadRequired
                  ? async () => {
                      setActionError(null)
                      await atualizarListas()
                    }
                  : undefined
              }
            >
              {actionError.message}
            </ErrorAlert>
          )}

          <ListToolbar
            key={q}
            query={q}
            onQueryChange={handleSearchChange}
            situation={situacao}
            onSituationChange={handleSituationChange}
            onClear={clearFilters}
            hasFilters={hasFilters}
            searchIdPrefix="catalogo"
            searchLabel="Buscar por nome ou código"
          />
          <div className="row g-3 align-items-end mb-3">
            <Form.Group className="col-12 col-sm-6 col-lg-3">
              <Form.Label htmlFor="catalogo-tipo">Tipo</Form.Label>
              <Form.Select
                id="catalogo-tipo"
                value={tipo}
                onChange={(event) =>
                  setFilters({ tipo: event.target.value, page: 0 })
                }
              >
                <option value="">Todos</option>
                <option value="PRODUTO">Produtos</option>
                <option value="SERVICO">Serviços</option>
              </Form.Select>
            </Form.Group>
            <Form.Group className="col-12 col-sm-6 col-lg-3">
              <Form.Label htmlFor="catalogo-categoria">Categoria</Form.Label>
              <Form.Select
                id="catalogo-categoria"
                value={categoriaId}
                onChange={(event) =>
                  setFilters({ categoriaId: event.target.value, page: 0 })
                }
                disabled={categoriesQuery.isPending || categoriesQuery.isError}
              >
                <option value="">Sem filtro</option>
                {(categoriesQuery.data ?? []).map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.nome}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
          </div>
          {categoriesQuery.isError && (
            <ErrorAlert onRetry={() => categoriesQuery.refetch()}>
              Não foi possível carregar as categorias para o filtro.
            </ErrorAlert>
          )}

          {itemsQuery.isPending && (
            <p role="status" aria-live="polite">
              Carregando catálogo...
            </p>
          )}
          {itemsQuery.isFetching && !itemsQuery.isPending && (
            <p role="status" aria-live="polite">
              Atualizando catálogo...
            </p>
          )}
          {itemsQuery.isError && (
            <ErrorAlert
              onRetry={
                itemsQuery.error.status !== 403 &&
                itemsQuery.error.code !== 'ACCESS_DENIED'
                  ? () => itemsQuery.refetch()
                  : undefined
              }
            >
              {itemsQuery.error.status === 403 ||
              itemsQuery.error.code === 'ACCESS_DENIED'
                ? 'Você não tem permissão para acessar o catálogo.'
                : 'Não foi possível carregar o catálogo.'}
            </ErrorAlert>
          )}
          {itemsQuery.isSuccess && items.length === 0 && !hasFilters && (
            <p role="status">
              O catálogo está vazio. Cadastre o primeiro produto ou serviço.
            </p>
          )}
          {itemsQuery.isSuccess && items.length === 0 && hasFilters && (
            <p role="status">
              Nenhum item encontrado para os filtros aplicados.
            </p>
          )}
          {items.length > 0 && (
            <>
              <Table responsive className="align-middle">
                <caption className="visually-hidden">Itens do catálogo</caption>
                <thead>
                  <tr>
                    <th scope="col">Código</th>
                    <th scope="col">Nome</th>
                    <th scope="col">Tipo</th>
                    <th scope="col">Categoria</th>
                    <th scope="col">Unidade</th>
                    <th scope="col">Preço</th>
                    <th scope="col">Situação</th>
                    <th scope="col">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td>{item.codigo || '—'}</td>
                      <th scope="row">{item.nome}</th>
                      <td>
                        <span className="badge text-bg-light border text-dark">
                          {item.tipo === 'PRODUTO' ? 'Produto' : 'Serviço'}
                        </span>
                      </td>
                      <td>{item.categoria?.nome || '—'}</td>
                      <td>{item.unidade}</td>
                      <td>{formatarPrecoBRL(item.preco)}</td>
                      <td>
                        <StatusBadge active={item.ativo} />
                      </td>
                      <td>
                        <div className="d-flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="outline-dark"
                            className="min-touch-target"
                            onClick={() => iniciarEdicao(item)}
                          >
                            Editar
                          </Button>
                          {item.ativo ? (
                            <Button
                              type="button"
                              variant="outline-dark"
                              className="min-touch-target"
                              onClick={() => {
                                setDeactivateError(null)
                                setDeactivateTarget(item)
                              }}
                              disabled={statusMutation.isPending}
                            >
                              Inativar
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              variant="outline-dark"
                              className="min-touch-target"
                              onClick={() => alterarSituacao(item, true)}
                              disabled={statusMutation.isPending}
                            >
                              {statusMutation.isPending
                                ? 'Reativando...'
                                : 'Reativar'}
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="outline-dark"
                            className="min-touch-target"
                            onClick={() => {
                              setDeleteError(null)
                              setDeleteTarget(item)
                            }}
                            disabled={
                              deleteMutation.isPending ||
                              statusMutation.isPending
                            }
                          >
                            Excluir
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              <Paginacao
                page={itemsQuery.data.page}
                totalPages={itemsQuery.data.totalPages}
                isFetching={itemsQuery.isFetching}
                onPageChange={handlePageChange}
                label="Paginação do catálogo"
              />
            </>
          )}
        </div>
      </section>

      <ConfirmModal
        show={Boolean(deactivateTarget)}
        title={`Inativar ${deactivateTarget?.nome ?? 'item'}?`}
        onCancel={() => {
          setDeactivateTarget(null)
          setDeactivateError(null)
        }}
        onConfirm={() =>
          deactivateTarget &&
          alterarSituacao(deactivateTarget, false, 'deactivate')
        }
        isPending={statusMutation.isPending}
        confirmLabel="Inativar item"
        pendingLabel="Inativando..."
      >
        {deactivateError && (
          <ErrorAlert
            onRetry={
              deactivateError.retryable
                ? () =>
                    alterarSituacao(
                      deactivateError.retry.item,
                      deactivateError.retry.ativo,
                      'deactivate',
                    )
                : undefined
            }
            onReload={
              deactivateError.reloadRequired
                ? () =>
                    recarregarAlvo(
                      deactivateTarget?.id,
                      setDeactivateTarget,
                      setDeactivateError,
                    )
                : undefined
            }
          >
            {deactivateError.message}
          </ErrorAlert>
        )}
        Ao inativar, o item deixa de aparecer na lista de ativos, mas seus dados
        são preservados para consulta e histórico.
      </ConfirmModal>

      <ConfirmModal
        show={Boolean(deleteTarget)}
        title={`Excluir o item ${deleteTarget?.nome ?? ''}?`}
        onCancel={() => {
          setDeleteTarget(null)
          setDeleteError(null)
        }}
        onConfirm={excluirSelecionado}
        isPending={deleteMutation.isPending || statusMutation.isPending}
        confirmLabel="Excluir item"
        pendingLabel={
          statusMutation.isPending ? 'Inativando...' : 'Excluindo...'
        }
      >
        <p>Esta ação não pode ser desfeita.</p>
        {deleteError && (
          <>
            <ErrorAlert
              onRetry={
                deleteError.retryable
                  ? deleteError.retry
                    ? () =>
                        alterarSituacao(
                          deleteError.retry.item,
                          deleteError.retry.ativo,
                          'delete',
                        )
                    : excluirSelecionado
                  : undefined
              }
              onReload={
                deleteError.reloadRequired || deleteError.kind === 'version'
                  ? () =>
                      recarregarAlvo(
                        deleteTarget?.id,
                        setDeleteTarget,
                        setDeleteError,
                      )
                  : undefined
              }
            >
              {deleteError.message}
            </ErrorAlert>
            {deleteError.kind === 'history' && deleteTarget && (
              <Button
                type="button"
                variant="outline-dark"
                className="min-touch-target"
                disabled={statusMutation.isPending}
                onClick={() => alterarSituacao(deleteTarget, false, 'delete')}
              >
                {statusMutation.isPending ? 'Inativando...' : 'Inativar item'}
              </Button>
            )}
          </>
        )}
      </ConfirmModal>
    </div>
  )
}
