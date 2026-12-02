import { useCallback, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, Table } from 'react-bootstrap'
import { useLocation, useNavigate } from 'react-router'
import { ApiError } from '../../../shared/lib/http.js'
import { formatarDocumento } from '../../../shared/lib/documento.js'
import { formatarTelefone } from '../../../shared/lib/empresaFormat.js'
import { usePageTitle } from '../../../shared/lib/usePageTitle.js'
import { useUrlFilters } from '../../../shared/hooks/useUrlFilters.js'
import { ConfirmModal } from '../../../shared/ui/ConfirmModal.jsx'
import { ErrorAlert } from '../../../shared/ui/ErrorAlert.jsx'
import { ListToolbar } from '../../../shared/ui/ListToolbar.jsx'
import { Paginacao } from '../../../shared/ui/Paginacao.jsx'
import { StatusBadge } from '../../../shared/ui/StatusBadge.jsx'
import {
  alterarSituacaoFornecedor,
  excluirFornecedor,
} from '../api/fornecedoresApi.js'
import { useBuscaFornecedores } from '../hooks/useBuscaFornecedores.js'
import { FORNECEDORES_QUERY_KEY } from '../queryKeys.js'

const PAGE_SIZE = 20

function mensagemErroSituacao(error) {
  if (error.code === 'VERSION_CONFLICT') {
    return 'Os dados do fornecedor foram alterados. Recarregue a lista antes de tentar novamente.'
  }
  if (error.status === 403 || error.code === 'ACCESS_DENIED') {
    return 'Você não tem permissão para alterar este fornecedor.'
  }
  if (error.code === 'SUPPLIER_NOT_FOUND') {
    return 'Este fornecedor não existe mais.'
  }
  return 'Não foi possível atualizar a situação do fornecedor. Verifique sua conexão e tente novamente.'
}

export default function FornecedoresPage() {
  const { q, situacao, page, setFilters, clearFilters } = useUrlFilters()
  const queryClient = useQueryClient()
  const location = useLocation()
  const navigate = useNavigate()
  const [notice, setNotice] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteError, setDeleteError] = useState(null)
  const [deactivateTarget, setDeactivateTarget] = useState(null)
  const [deactivateError, setDeactivateError] = useState(null)

  usePageTitle('Fornecedores')

  const fornecedoresQuery = useBuscaFornecedores({
    q,
    situacao,
    page,
    size: PAGE_SIZE,
    sort: 'nome',
  })
  const statusMutation = useMutation({
    mutationFn: ({ id, ativo, versao }) =>
      alterarSituacaoFornecedor(id, ativo, versao),
  })
  const deleteMutation = useMutation({
    mutationFn: excluirFornecedor,
  })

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

  async function atualizarLista() {
    await queryClient.invalidateQueries({ queryKey: FORNECEDORES_QUERY_KEY })
  }

  async function recarregarAlvo(id, setTarget, clearError) {
    const result = await fornecedoresQuery.refetch()
    const current = result.data?.content.find(
      (fornecedor) => fornecedor.id === id,
    )
    setTarget(current ?? null)
    clearError(null)
  }

  async function alterarSituacao(fornecedor, ativo, modal = null) {
    setNotice(null)
    if (modal === 'delete') setDeleteError(null)
    else if (modal === 'deactivate') setDeactivateError(null)
    else setActionError(null)

    try {
      await statusMutation.mutateAsync({
        id: fornecedor.id,
        ativo,
        versao: fornecedor.versao,
      })
      setNotice({
        message: ativo ? 'Fornecedor reativado.' : 'Fornecedor inativado.',
        variant: 'success',
      })
      if (modal === 'delete') setDeleteTarget(null)
      else if (modal === 'deactivate') setDeactivateTarget(null)
      await atualizarLista()
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      const errorState = {
        message: mensagemErroSituacao(error),
        retryable: error.status === 0 || error.status >= 500,
        reloadRequired: error.code === 'VERSION_CONFLICT',
        retry: { fornecedor, ativo },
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
      setNotice({ message: 'Fornecedor excluído.', variant: 'success' })
      setDeleteTarget(null)
      await atualizarLista()
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      if (error.status === 422 && error.code === 'SUPPLIER_HAS_HISTORY') {
        setDeleteError({
          kind: 'history',
          message:
            'Este fornecedor possui pedidos de compra ou contas a pagar vinculados e não pode ser excluído. Você pode inativá-lo.',
        })
      } else if (error.status === 404 && error.code === 'SUPPLIER_NOT_FOUND') {
        setNotice({
          message: 'Este fornecedor não existe mais.',
          variant: 'info',
        })
        setDeleteTarget(null)
        await atualizarLista()
      } else {
        setDeleteError({
          kind: 'action',
          message:
            error.status === 403 || error.code === 'ACCESS_DENIED'
              ? 'Você não tem permissão para excluir este fornecedor.'
              : 'Não foi possível excluir o fornecedor. Verifique sua conexão e tente novamente.',
          retryable: error.status === 0 || error.status >= 500,
        })
      }
    }
  }

  function iniciarEdicao(fornecedor) {
    navigate(`/fornecedores/${fornecedor.id}`, {
      state: { returnTo: `${location.pathname}${location.search}` },
    })
  }

  function iniciarCadastro() {
    navigate('/fornecedores/novo', {
      state: { returnTo: `${location.pathname}${location.search}` },
    })
  }

  const fornecedores = fornecedoresQuery.data?.content ?? []
  const hasFilters = Boolean(q.trim()) || situacao !== 'ATIVO'
  const successMessage = location.state?.successMessage

  return (
    <main className="container app-page py-4 py-md-5">
      <section className="app-card card shadow-sm">
        <div className="card-body p-4 p-md-5">
          <header className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
            <h1 className="h2 mb-0">Fornecedores</h1>
            <Button
              type="button"
              variant="primary"
              className="min-touch-target"
              onClick={iniciarCadastro}
            >
              Novo fornecedor
            </Button>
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
                        actionError.retry.fornecedor,
                        actionError.retry.ativo,
                      )
                  : undefined
              }
              onReload={
                actionError.reloadRequired
                  ? async () => {
                      setActionError(null)
                      await atualizarLista()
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
            searchIdPrefix="fornecedores"
          />

          {fornecedoresQuery.isPending && (
            <p role="status" aria-live="polite">
              Carregando fornecedores...
            </p>
          )}
          {fornecedoresQuery.isFetching && !fornecedoresQuery.isPending && (
            <p role="status" aria-live="polite">
              Atualizando lista...
            </p>
          )}
          {fornecedoresQuery.isError && (
            <ErrorAlert
              onRetry={
                fornecedoresQuery.error.status !== 403 &&
                fornecedoresQuery.error.code !== 'ACCESS_DENIED'
                  ? () => fornecedoresQuery.refetch()
                  : undefined
              }
            >
              {fornecedoresQuery.error.status === 403 ||
              fornecedoresQuery.error.code === 'ACCESS_DENIED'
                ? 'Você não tem permissão para acessar fornecedores.'
                : 'Não foi possível carregar os fornecedores.'}
            </ErrorAlert>
          )}
          {fornecedoresQuery.isSuccess &&
            fornecedores.length === 0 &&
            !hasFilters && (
              <p role="status">
                Nenhum fornecedor cadastrado. Cadastre o primeiro fornecedor.
              </p>
            )}
          {fornecedoresQuery.isSuccess &&
            fornecedores.length === 0 &&
            hasFilters && (
              <div>
                <p role="status">Nenhum fornecedor encontrado para a busca.</p>
                <Button
                  type="button"
                  variant="outline-dark"
                  className="min-touch-target"
                  onClick={clearFilters}
                >
                  Limpar filtros
                </Button>
              </div>
            )}
          {fornecedores.length > 0 && (
            <>
              <Table responsive className="align-middle">
                <caption className="visually-hidden">
                  Lista de fornecedores
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Nome</th>
                    <th scope="col">Documento</th>
                    <th scope="col">Telefone</th>
                    <th scope="col">E-mail</th>
                    <th scope="col">Situação</th>
                    <th scope="col">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {fornecedores.map((fornecedor) => (
                    <tr key={fornecedor.id}>
                      <th scope="row">{fornecedor.nome}</th>
                      <td>
                        {formatarDocumento(
                          fornecedor.tipoPessoa,
                          fornecedor.documento,
                        )}
                      </td>
                      <td>
                        {fornecedor.telefone
                          ? formatarTelefone(fornecedor.telefone)
                          : '—'}
                      </td>
                      <td>{fornecedor.email || '—'}</td>
                      <td>
                        <StatusBadge active={fornecedor.ativo} />
                      </td>
                      <td>
                        <div className="d-flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="outline-dark"
                            className="min-touch-target"
                            onClick={() => iniciarEdicao(fornecedor)}
                          >
                            Editar
                          </Button>
                          {fornecedor.ativo ? (
                            <Button
                              type="button"
                              variant="outline-dark"
                              className="min-touch-target"
                              onClick={() => {
                                setDeactivateError(null)
                                setDeactivateTarget(fornecedor)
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
                              onClick={() => alterarSituacao(fornecedor, true)}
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
                              setDeleteTarget(fornecedor)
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
                page={fornecedoresQuery.data.page}
                totalPages={fornecedoresQuery.data.totalPages}
                isFetching={fornecedoresQuery.isFetching}
                onPageChange={handlePageChange}
                label="Paginação de fornecedores"
              />
            </>
          )}
        </div>
      </section>

      <ConfirmModal
        show={Boolean(deactivateTarget)}
        title={`Inativar ${deactivateTarget?.nome ?? 'fornecedor'}?`}
        onCancel={() => {
          setDeactivateTarget(null)
          setDeactivateError(null)
        }}
        onConfirm={() =>
          deactivateTarget &&
          alterarSituacao(deactivateTarget, false, 'deactivate')
        }
        isPending={statusMutation.isPending}
        confirmLabel="Inativar fornecedor"
        pendingLabel="Inativando..."
      >
        {deactivateError && (
          <ErrorAlert
            onRetry={
              deactivateError.retryable
                ? () =>
                    alterarSituacao(
                      deactivateError.retry.fornecedor,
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
        Ao inativar, o fornecedor deixa de aparecer na lista de ativos, mas seus
        dados são preservados para consulta e histórico.
      </ConfirmModal>

      <ConfirmModal
        show={Boolean(deleteTarget)}
        title={`Excluir o fornecedor ${deleteTarget?.nome ?? ''}?`}
        onCancel={() => {
          setDeleteTarget(null)
          setDeleteError(null)
        }}
        onConfirm={excluirSelecionado}
        isPending={deleteMutation.isPending || statusMutation.isPending}
        confirmLabel="Excluir fornecedor"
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
                          deleteError.retry.fornecedor,
                          deleteError.retry.ativo,
                          'delete',
                        )
                    : excluirSelecionado
                  : undefined
              }
              onReload={
                deleteError.reloadRequired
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
                {statusMutation.isPending
                  ? 'Inativando...'
                  : 'Inativar fornecedor'}
              </Button>
            )}
          </>
        )}
      </ConfirmModal>
    </main>
  )
}
