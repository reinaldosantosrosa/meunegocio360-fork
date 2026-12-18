import { Button } from 'react-bootstrap'
import { Link, useParams } from 'react-router'
import { usePageTitle } from '../../../shared/lib/usePageTitle.js'
import { ErrorAlert } from '../../../shared/ui/ErrorAlert.jsx'
import { LoadingPage } from '../../../shared/ui/LoadingPage.jsx'
import { VendaDetalhe } from '../components/VendaDetalhe.jsx'
import { VendaForm } from '../components/VendaForm.jsx'
import { useVenda } from '../hooks/useVendas.js'

export default function VendaPage() {
  const { id } = useParams()
  const query = useVenda(id, Boolean(id))
  const venda = query.data
  usePageTitle(
    venda?.numero ? `Venda nº ${venda.numero}` : id ? 'Venda' : 'Nova venda',
  )

  if (id && query.isPending) {
    return <LoadingPage message="Carregando os dados da venda..." />
  }

  if (id && query.isError) {
    if (query.error.status === 404 && query.error.code === 'SALE_NOT_FOUND') {
      return (
        <div className="container app-page py-4 py-md-5">
          <section className="app-card card shadow-sm">
            <div className="card-body p-4 p-md-5">
              <h1 className="h2">Venda não encontrada</h1>
              <p>Esta venda não existe ou não está mais disponível.</p>
              <Button
                as={Link}
                to="/vendas"
                variant="primary"
                className="min-touch-target"
              >
                Voltar para vendas
              </Button>
            </div>
          </section>
        </div>
      )
    }

    return (
      <div className="container app-page py-4 py-md-5">
        <ErrorAlert
          onRetry={
            query.error.status === 403 || query.error.code === 'ACCESS_DENIED'
              ? undefined
              : () => query.refetch()
          }
        >
          {query.error.status === 403 || query.error.code === 'ACCESS_DENIED'
            ? 'Você não tem permissão para acessar esta venda.'
            : 'Não foi possível carregar os dados da venda.'}
        </ErrorAlert>
        <Button
          as={Link}
          to="/vendas"
          variant="outline-dark"
          className="min-touch-target"
        >
          Voltar para vendas
        </Button>
      </div>
    )
  }

  if (venda && venda.status !== 'RASCUNHO') {
    return <VendaDetalhe venda={venda} onReload={() => query.refetch()} />
  }

  return <VendaForm venda={venda ?? null} id={id} />
}
