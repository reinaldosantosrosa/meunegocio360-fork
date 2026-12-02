import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from 'react-bootstrap'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { ApiError } from '../../../shared/lib/http.js'
import { safeInternalPath } from '../../../shared/lib/safeInternalPath.js'
import { usePageTitle } from '../../../shared/lib/usePageTitle.js'
import { ErrorAlert } from '../../../shared/ui/ErrorAlert.jsx'
import { LoadingPage } from '../../../shared/ui/LoadingPage.jsx'
import {
  atualizarItemCatalogo,
  cadastrarItemCatalogo,
  obterItemCatalogo,
} from '../api/catalogoApi.js'
import { CatalogoForm } from '../components/CatalogoForm.jsx'
import { CATALOGO_QUERY_KEY, chaveItemCatalogo } from '../queryKeys.js'

function urlParaLista(nome, situacao) {
  const params = new URLSearchParams({
    q: nome,
    situacao,
    page: '0',
  })
  return `/catalogo?${params}`
}

export default function CatalogoFormPage() {
  const { id } = useParams()
  const isEditing = Boolean(id)
  const location = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const itemQuery = useQuery({
    queryKey: chaveItemCatalogo(id),
    queryFn: () => obterItemCatalogo(id),
    enabled: isEditing,
    retry: false,
  })
  const saveMutation = useMutation({
    mutationFn: (values) =>
      isEditing
        ? atualizarItemCatalogo(id, values)
        : cadastrarItemCatalogo(values),
  })
  const item = itemQuery.data
  const isNotFound =
    itemQuery.error instanceof ApiError &&
    itemQuery.error.status === 404 &&
    itemQuery.error.code === 'ITEM_NOT_FOUND'

  usePageTitle(
    isNotFound
      ? 'Item não encontrado'
      : isEditing
        ? 'Editar item'
        : 'Novo item',
  )

  const returnTo = safeInternalPath(location.state?.returnTo || '/catalogo')

  async function handleSave(values) {
    const saved = await saveMutation.mutateAsync(values)
    if (isEditing) {
      queryClient.setQueryData(chaveItemCatalogo(id), saved)
    }
    await queryClient.invalidateQueries({ queryKey: CATALOGO_QUERY_KEY })
    navigate(urlParaLista(saved.nome, isEditing ? 'TODOS' : 'ATIVO'), {
      replace: true,
      state: {
        successMessage: isEditing
          ? 'Item atualizado com sucesso.'
          : 'Item cadastrado com sucesso.',
      },
    })
  }

  if (isEditing && itemQuery.isPending) {
    return <LoadingPage message="Carregando os dados do item..." />
  }

  if (isEditing && itemQuery.isError) {
    if (isNotFound) {
      return (
        <div className="container app-page py-4 py-md-5">
          <section className="app-card card shadow-sm">
            <div className="card-body p-4 p-md-5">
              <h1 className="h2">Item não encontrado</h1>
              <p>Este item não existe ou não está mais disponível.</p>
              <Link to="/catalogo" className="btn btn-primary min-touch-target">
                Voltar ao catálogo
              </Link>
            </div>
          </section>
        </div>
      )
    }

    return (
      <div className="container app-page py-4 py-md-5">
        <h1 className="h2 mb-4">Erro ao carregar item</h1>
        <ErrorAlert
          onRetry={
            itemQuery.error.status === 0 || itemQuery.error.status >= 500
              ? () => itemQuery.refetch()
              : undefined
          }
        >
          {itemQuery.error.status === 403 ||
          itemQuery.error.code === 'ACCESS_DENIED'
            ? 'Você não tem permissão para acessar o catálogo.'
            : 'Não foi possível carregar os dados do item.'}
        </ErrorAlert>
        <Button
          type="button"
          variant="outline-dark"
          className="min-touch-target"
          onClick={() => navigate(returnTo)}
        >
          Voltar ao catálogo
        </Button>
      </div>
    )
  }

  return (
    <div className="container app-page py-4 py-md-5">
      <section className="app-card card shadow-sm">
        <div className="card-body p-4 p-md-5">
          <h1 className="h2 mb-4">{isEditing ? 'Editar item' : 'Novo item'}</h1>
          <CatalogoForm
            item={item}
            onSave={handleSave}
            isPending={saveMutation.isPending}
            onCancel={() => navigate(returnTo)}
            onReload={() => itemQuery.refetch()}
          />
        </div>
      </section>
    </div>
  )
}
