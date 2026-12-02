import { zodResolver } from '@hookform/resolvers/zod'
import { useCallback, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, Form, Modal, Table } from 'react-bootstrap'
import { Link } from 'react-router'
import { useForm } from 'react-hook-form'
import { ApiError } from '../../../shared/lib/http.js'
import { useUrlFilters } from '../../../shared/hooks/useUrlFilters.js'
import { usePageTitle } from '../../../shared/lib/usePageTitle.js'
import { ConfirmModal } from '../../../shared/ui/ConfirmModal.jsx'
import { ErrorAlert } from '../../../shared/ui/ErrorAlert.jsx'
import { ListToolbar } from '../../../shared/ui/ListToolbar.jsx'
import { Paginacao } from '../../../shared/ui/Paginacao.jsx'
import { StatusBadge } from '../../../shared/ui/StatusBadge.jsx'
import {
  alterarSituacaoCategoria,
  atualizarCategoria,
  cadastrarCategoria,
  excluirCategoria,
} from '../api/catalogoApi.js'
import { useCategorias } from '../hooks/useCategorias.js'
import { CATALOGO_QUERY_KEY, CATEGORIAS_QUERY_KEY } from '../queryKeys.js'
import { categoriaSchema } from '../schemas.js'

const PAGE_SIZE = 20

function fieldProps(error, id) {
  return {
    isInvalid: Boolean(error),
    'aria-invalid': Boolean(error),
    'aria-describedby': error ? `${id}-error` : undefined,
  }
}

function CategoryFormModal({ modal, onHide, onSave, isPending, onReload }) {
  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(categoriaSchema),
    defaultValues: { nome: modal?.categoria?.nome ?? '' },
  })
  const [serverError, setServerError] = useState(null)
  const nomeError = errors.nome

  async function submit(values) {
    if (isPending) return
    setServerError(null)
    try {
      await onSave(values)
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      if (error.status === 409 && error.code === 'CATEGORY_NAME_DUPLICATE') {
        setError('nome', {
          type: 'server',
          message: 'Já existe uma categoria com este nome.',
        })
        setFocus('nome')
        return
      }
      if (
        error.status === 400 &&
        error.code === 'VALIDATION_ERROR' &&
        Array.isArray(error.errors)
      ) {
        const nameError = error.errors.find(
          (fieldError) =>
            fieldError.field === 'nome' &&
            typeof fieldError.message === 'string',
        )
        if (nameError) {
          setError('nome', { type: 'server', message: nameError.message })
          setFocus('nome')
          return
        }
      }
      if (error.status === 409 && error.code === 'VERSION_CONFLICT') {
        setServerError({
          message:
            'Os dados da categoria foram alterados. Recarregue antes de salvar novamente.',
          reload: true,
        })
        return
      }
      if (error.status === 422 && error.code === 'COMPANY_NOT_ACTIVE') {
        setServerError({
          message: 'Cadastre ou ative a empresa para continuar.',
        })
        return
      }
      if (error.status === 403 || error.code === 'ACCESS_DENIED') {
        setServerError({
          message: 'Você não tem permissão para alterar categorias.',
        })
        return
      }
      setServerError({
        message:
          'Não foi possível salvar a categoria. Verifique sua conexão e tente novamente.',
        retryable: error.status === 0 || error.status >= 500,
      })
    }
  }

  return (
    <Modal
      show={Boolean(modal)}
      onHide={isPending ? undefined : onHide}
      centered
      aria-labelledby="categoria-modal-title"
    >
      <Form
        noValidate
        onSubmit={(event) => {
          if (isPending) {
            event.preventDefault()
            return
          }
          handleSubmit(submit)(event)
        }}
      >
        <Modal.Header closeButton={!isPending}>
          <Modal.Title id="categoria-modal-title">
            {modal?.categoria ? 'Renomear categoria' : 'Nova categoria'}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {serverError?.message && (
            <ErrorAlert
              onRetry={serverError.retryable ? handleSubmit(submit) : undefined}
              onReload={
                serverError.reload
                  ? async () => {
                      setServerError(null)
                      await onReload?.()
                    }
                  : undefined
              }
            >
              {serverError.message}
              {serverError.companyInactive && (
                <>
                  {' '}
                  <Link to="/empresa">Acessar cadastro da empresa</Link>
                </>
              )}
            </ErrorAlert>
          )}
          <Form.Group controlId="categoria-nome">
            <Form.Label>Nome</Form.Label>
            <Form.Control
              type="text"
              maxLength={80}
              autoFocus
              {...register('nome')}
              {...fieldProps(nomeError, 'categoria-nome')}
            />
            {nomeError && (
              <Form.Control.Feedback
                id="categoria-nome-error"
                type="invalid"
                role="alert"
              >
                {nomeError.message}
              </Form.Control.Feedback>
            )}
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button
            type="button"
            variant="outline-dark"
            className="min-touch-target"
            onClick={onHide}
            disabled={isPending}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="primary"
            className="min-touch-target"
            disabled={isPending}
          >
            {isPending ? 'Salvando...' : 'Salvar'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

function mensagemErroSituacao(error) {
  if (error.code === 'VERSION_CONFLICT') {
    return 'Os dados da categoria foram alterados. Recarregue a lista antes de tentar novamente.'
  }
  if (error.status === 403 || error.code === 'ACCESS_DENIED') {
    return 'Você não tem permissão para alterar esta categoria.'
  }
  if (error.code === 'CATEGORY_NOT_FOUND') {
    return 'Esta categoria não existe mais.'
  }
  return 'Não foi possível atualizar a categoria. Verifique sua conexão e tente novamente.'
}

export default function CategoriasPage() {
  const { q, situacao, page, setFilters, clearFilters } = useUrlFilters()
  const queryClient = useQueryClient()
  const modalSequence = useRef(0)
  const [notice, setNotice] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [categoryModal, setCategoryModal] = useState(null)
  const [deactivateTarget, setDeactivateTarget] = useState(null)
  const [deactivateError, setDeactivateError] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteError, setDeleteError] = useState(null)

  usePageTitle('Categorias')

  const categoriesQuery = useCategorias({
    q,
    situacao,
    page,
    size: PAGE_SIZE,
    sort: 'nome',
  })
  const saveMutation = useMutation({
    mutationFn: ({ category, values }) =>
      category
        ? atualizarCategoria(category.id, {
            ...values,
            versao: category.versao,
          })
        : cadastrarCategoria(values),
  })
  const statusMutation = useMutation({
    mutationFn: ({ id, ativo, versao }) =>
      alterarSituacaoCategoria(id, ativo, versao),
  })
  const deleteMutation = useMutation({ mutationFn: excluirCategoria })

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

  function abrirModalCategoria(categoria = null) {
    modalSequence.current += 1
    setCategoryModal({ categoria, key: modalSequence.current })
  }

  async function atualizarListas() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: CATEGORIAS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: CATALOGO_QUERY_KEY }),
    ])
  }

  async function recarregarAlvo(id, setTarget, clearError) {
    const result = await categoriesQuery.refetch()
    const current = result.data?.content.find((category) => category.id === id)
    setTarget(current ?? null)
    clearError(null)
  }

  async function recarregarCategoriaEditada() {
    await atualizarListas()
    setCategoryModal(null)
    setNotice({
      message: 'Lista atualizada. Abra a categoria novamente para continuar.',
      variant: 'info',
    })
  }

  async function salvarCategoria(values) {
    const category = categoryModal?.categoria ?? null
    await saveMutation.mutateAsync({ category, values })
    setCategoryModal(null)
    setNotice({
      message: category
        ? 'Categoria atualizada com sucesso.'
        : 'Categoria cadastrada com sucesso.',
      variant: 'success',
    })
    await atualizarListas()
  }

  async function alterarSituacao(category, ativo, modal = null) {
    setNotice(null)
    if (modal === 'delete') setDeleteError(null)
    else if (modal === 'deactivate') setDeactivateError(null)
    else setActionError(null)

    try {
      await statusMutation.mutateAsync({
        id: category.id,
        ativo,
        versao: category.versao,
      })
      setNotice({
        message: ativo ? 'Categoria reativada.' : 'Categoria inativada.',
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
        retry: { category, ativo },
      }
      if (modal === 'delete') setDeleteError({ ...errorState, kind: 'action' })
      else if (modal === 'deactivate') setDeactivateError(errorState)
      else setActionError(errorState)
    }
  }

  async function excluirSelecionada() {
    if (!deleteTarget) return
    setDeleteError(null)
    setNotice(null)
    try {
      await deleteMutation.mutateAsync(deleteTarget.id)
      setNotice({ message: 'Categoria excluída.', variant: 'success' })
      setDeleteTarget(null)
      await atualizarListas()
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      if (error.status === 422 && error.code === 'CATEGORY_IN_USE') {
        setDeleteError({
          kind: 'in-use',
          message:
            'Esta categoria possui itens vinculados e não pode ser excluída. Você pode inativá-la.',
        })
      } else if (error.status === 409 && error.code === 'VERSION_CONFLICT') {
        setDeleteError({
          kind: 'version',
          message:
            'Os dados da categoria foram alterados. Recarregue a lista antes de tentar novamente.',
        })
      } else if (error.status === 404 && error.code === 'CATEGORY_NOT_FOUND') {
        setNotice({
          message: 'Esta categoria não existe mais.',
          variant: 'info',
        })
        setDeleteTarget(null)
        await atualizarListas()
      } else {
        setDeleteError({
          kind: 'error',
          message:
            error.status === 403 || error.code === 'ACCESS_DENIED'
              ? 'Você não tem permissão para excluir esta categoria.'
              : 'Não foi possível excluir a categoria. Verifique sua conexão e tente novamente.',
          retryable: error.status === 0 || error.status >= 500,
        })
      }
    }
  }

  const categories = categoriesQuery.data?.content ?? []
  const hasFilters = Boolean(q.trim()) || situacao !== 'ATIVO'

  return (
    <div className="container app-page py-4 py-md-5">
      <section className="app-card card shadow-sm">
        <div className="card-body p-4 p-md-5">
          <header className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
            <h1 className="h2 mb-0">Categorias</h1>
            <div className="d-flex flex-wrap gap-2">
              <Link
                to="/catalogo"
                className="btn btn-outline-dark min-touch-target"
              >
                Voltar ao catálogo
              </Link>
              <Button
                type="button"
                variant="primary"
                className="min-touch-target"
                onClick={() => abrirModalCategoria()}
              >
                Nova categoria
              </Button>
            </div>
          </header>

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
                        actionError.retry.category,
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
            searchIdPrefix="categorias"
            searchLabel="Buscar por nome"
          />

          {categoriesQuery.isPending && (
            <p role="status" aria-live="polite">
              Carregando categorias...
            </p>
          )}
          {categoriesQuery.isFetching && !categoriesQuery.isPending && (
            <p role="status" aria-live="polite">
              Atualizando categorias...
            </p>
          )}
          {categoriesQuery.isError && (
            <ErrorAlert
              onRetry={
                categoriesQuery.error.status !== 403 &&
                categoriesQuery.error.code !== 'ACCESS_DENIED'
                  ? () => categoriesQuery.refetch()
                  : undefined
              }
            >
              {categoriesQuery.error.status === 403 ||
              categoriesQuery.error.code === 'ACCESS_DENIED'
                ? 'Você não tem permissão para acessar categorias.'
                : 'Não foi possível carregar as categorias.'}
            </ErrorAlert>
          )}
          {categoriesQuery.isSuccess &&
            categories.length === 0 &&
            !hasFilters && <p role="status">Nenhuma categoria cadastrada.</p>}
          {categoriesQuery.isSuccess &&
            categories.length === 0 &&
            hasFilters && (
              <div>
                <p role="status">Nenhuma categoria encontrada.</p>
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
          {categories.length > 0 && (
            <>
              <Table responsive className="align-middle">
                <caption className="visually-hidden">
                  Categorias do catálogo
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Nome</th>
                    <th scope="col">Situação</th>
                    <th scope="col">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((category) => (
                    <tr key={category.id}>
                      <th scope="row">{category.nome}</th>
                      <td>
                        <StatusBadge active={category.ativo} />
                      </td>
                      <td>
                        <div className="d-flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="outline-dark"
                            className="min-touch-target"
                            onClick={() => abrirModalCategoria(category)}
                          >
                            Renomear
                          </Button>
                          {category.ativo ? (
                            <Button
                              type="button"
                              variant="outline-dark"
                              className="min-touch-target"
                              onClick={() => {
                                setDeactivateError(null)
                                setDeactivateTarget(category)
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
                              onClick={() => alterarSituacao(category, true)}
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
                              setDeleteTarget(category)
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
                page={categoriesQuery.data.page}
                totalPages={categoriesQuery.data.totalPages}
                isFetching={categoriesQuery.isFetching}
                onPageChange={handlePageChange}
                label="Paginação de categorias"
              />
            </>
          )}
        </div>
      </section>

      <CategoryFormModal
        key={categoryModal?.key ?? 'fechada'}
        modal={categoryModal}
        onHide={() => setCategoryModal(null)}
        onSave={salvarCategoria}
        isPending={saveMutation.isPending}
        onReload={recarregarCategoriaEditada}
      />

      <ConfirmModal
        show={Boolean(deactivateTarget)}
        title={`Inativar ${deactivateTarget?.nome ?? 'categoria'}?`}
        onCancel={() => {
          setDeactivateTarget(null)
          setDeactivateError(null)
        }}
        onConfirm={() =>
          deactivateTarget &&
          alterarSituacao(deactivateTarget, false, 'deactivate')
        }
        isPending={statusMutation.isPending}
        confirmLabel="Inativar categoria"
        pendingLabel="Inativando..."
      >
        {deactivateError && (
          <ErrorAlert
            onRetry={
              deactivateError.retryable
                ? () =>
                    alterarSituacao(
                      deactivateError.retry.category,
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
        As categorias inativas deixam de aparecer em novos filtros e cadastros.
      </ConfirmModal>

      <ConfirmModal
        show={Boolean(deleteTarget)}
        title={`Excluir a categoria ${deleteTarget?.nome ?? ''}?`}
        onCancel={() => {
          setDeleteTarget(null)
          setDeleteError(null)
        }}
        onConfirm={excluirSelecionada}
        isPending={deleteMutation.isPending || statusMutation.isPending}
        confirmLabel="Excluir categoria"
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
                  ? deleteError.kind === 'action' && deleteError.retry
                    ? () =>
                        alterarSituacao(
                          deleteError.retry.category,
                          deleteError.retry.ativo,
                          'delete',
                        )
                    : excluirSelecionada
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
            {deleteError.kind === 'in-use' && deleteTarget && (
              <Button
                type="button"
                variant="outline-dark"
                className="min-touch-target"
                disabled={statusMutation.isPending}
                onClick={() => alterarSituacao(deleteTarget, false, 'delete')}
              >
                {statusMutation.isPending
                  ? 'Inativando...'
                  : 'Inativar categoria'}
              </Button>
            )}
          </>
        )}
      </ConfirmModal>
    </div>
  )
}
