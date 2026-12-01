import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from 'react-bootstrap'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { ApiError } from '../../../shared/lib/http.js'
import { safeInternalPath } from '../../../shared/lib/safeInternalPath.js'
import { usePageTitle } from '../../../shared/lib/usePageTitle.js'
import { ErrorAlert } from '../../../shared/ui/ErrorAlert.jsx'
import { LoadingPage } from '../../../shared/ui/LoadingPage.jsx'
import {
  atualizarFornecedor,
  cadastrarFornecedor,
  obterFornecedor,
} from '../api/fornecedoresApi.js'
import { FornecedorForm } from '../components/FornecedorForm.jsx'
import { chaveFornecedor, FORNECEDORES_QUERY_KEY } from '../queryKeys.js'

function urlParaLista(nome, situacao) {
  const params = new URLSearchParams({
    q: nome,
    situacao,
    page: '0',
  })
  return `/fornecedores?${params}`
}

export default function FornecedorFormPage() {
  const { id } = useParams()
  const isEditing = Boolean(id)
  const location = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const fornecedorQuery = useQuery({
    queryKey: chaveFornecedor(id),
    queryFn: () => obterFornecedor(id),
    enabled: isEditing,
    retry: false,
  })
  const saveMutation = useMutation({
    mutationFn: (values) =>
      isEditing ? atualizarFornecedor(id, values) : cadastrarFornecedor(values),
  })

  const fornecedor = fornecedorQuery.data
  const isNotFound =
    fornecedorQuery.error instanceof ApiError &&
    fornecedorQuery.error.status === 404 &&
    fornecedorQuery.error.code === 'SUPPLIER_NOT_FOUND'
  usePageTitle(
    isNotFound
      ? 'Fornecedor não encontrado'
      : isEditing
        ? 'Editar fornecedor'
        : 'Novo fornecedor',
  )

  const returnTo = safeInternalPath(location.state?.returnTo || '/fornecedores')

  async function handleSave(values) {
    const saved = await saveMutation.mutateAsync(values)
    if (isEditing) {
      queryClient.setQueryData(chaveFornecedor(id), saved)
    }
    await queryClient.invalidateQueries({ queryKey: FORNECEDORES_QUERY_KEY })
    navigate(urlParaLista(saved.nome, isEditing ? 'TODOS' : 'ATIVO'), {
      replace: true,
      state: {
        successMessage: isEditing
          ? 'Fornecedor atualizado com sucesso.'
          : 'Fornecedor cadastrado com sucesso.',
      },
    })
  }

  if (isEditing && fornecedorQuery.isPending) {
    return <LoadingPage message="Carregando os dados do fornecedor..." />
  }

  if (isEditing && fornecedorQuery.isError) {
    if (
      fornecedorQuery.error instanceof ApiError &&
      fornecedorQuery.error.status === 404 &&
      fornecedorQuery.error.code === 'SUPPLIER_NOT_FOUND'
    ) {
      return (
        <div className="container app-page py-4 py-md-5">
          <section className="app-card card shadow-sm">
            <div className="card-body p-4 p-md-5">
              <h1 className="h2">Fornecedor não encontrado</h1>
              <p>Este fornecedor não existe ou não está mais disponível.</p>
              <Link
                to="/fornecedores"
                className="btn btn-primary min-touch-target"
              >
                Voltar para fornecedores
              </Link>
            </div>
          </section>
        </div>
      )
    }

    return (
      <div className="container app-page py-4 py-md-5">
        <h1 className="h2 mb-4">Erro ao carregar fornecedor</h1>
        <ErrorAlert
          onRetry={
            fornecedorQuery.error.status === 0 ||
            fornecedorQuery.error.status >= 500
              ? () => fornecedorQuery.refetch()
              : undefined
          }
        >
          {fornecedorQuery.error.status === 403 ||
          fornecedorQuery.error.code === 'ACCESS_DENIED'
            ? 'Você não tem permissão para acessar fornecedores.'
            : 'Não foi possível carregar os dados do fornecedor.'}
        </ErrorAlert>
        <Button
          type="button"
          variant="outline-dark"
          className="min-touch-target"
          onClick={() => navigate(returnTo)}
        >
          Voltar para fornecedores
        </Button>
      </div>
    )
  }

  return (
    <div className="container app-page py-4 py-md-5">
      <section className="app-card card shadow-sm">
        <div className="card-body p-4 p-md-5">
          <h1 className="h2 mb-4">
            {isEditing ? 'Editar fornecedor' : 'Novo fornecedor'}
          </h1>
          <FornecedorForm
            fornecedor={fornecedor}
            onSave={handleSave}
            isPending={saveMutation.isPending}
            onCancel={() => navigate(returnTo)}
            onReload={() => fornecedorQuery.refetch()}
          />
        </div>
      </section>
    </div>
  )
}
