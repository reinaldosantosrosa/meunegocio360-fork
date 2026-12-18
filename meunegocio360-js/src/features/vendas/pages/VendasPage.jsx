import { useCallback, useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Alert, Badge, Button, Form, Table } from 'react-bootstrap'
import { Link, useLocation, useSearchParams } from 'react-router'
import {
  ClienteSelect,
  chaveCliente,
  obterClientePorId,
} from '../../clientes/index.js'
import { usePageTitle } from '../../../shared/lib/usePageTitle.js'
import { formatarMoeda } from '../../../shared/lib/money.js'
import { ErrorAlert } from '../../../shared/ui/ErrorAlert.jsx'
import { Paginacao } from '../../../shared/ui/Paginacao.jsx'
import { useBuscaVendas } from '../hooks/useVendas.js'

const PAGE_SIZE = 20
const STATUS_VALIDOS = new Set(['TODAS', 'RASCUNHO', 'CONFIRMADA', 'CANCELADA'])

function lerPagina(value) {
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : 0
}

function formatarData(data) {
  if (!data) return '—'
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano}`
}

function rotuloStatus(status) {
  return (
    {
      RASCUNHO: 'Rascunho',
      CONFIRMADA: 'Confirmada',
      CANCELADA: 'Cancelada',
    }[status] ?? status
  )
}

function classeStatus(status) {
  return (
    {
      RASCUNHO: 'secondary',
      CONFIRMADA: 'success',
      CANCELADA: 'danger',
    }[status] ?? 'secondary'
  )
}

export default function VendasPage() {
  usePageTitle('Vendas')
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const q = searchParams.get('q') ?? ''
  const statusValue = searchParams.get('status')
  const status = STATUS_VALIDOS.has(statusValue) ? statusValue : 'TODAS'
  const clienteId = searchParams.get('clienteId') ?? ''
  const de = searchParams.get('de') ?? ''
  const ate = searchParams.get('ate') ?? ''
  const page = lerPagina(searchParams.get('page'))
  const [searchDraft, setSearchDraft] = useState({ source: q, text: q })
  const searchText = searchDraft.source === q ? searchDraft.text : q

  const atualizarFiltros = useCallback(
    (updates) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)
          const values = {
            q: current.get('q') ?? '',
            status: STATUS_VALIDOS.has(current.get('status'))
              ? current.get('status')
              : 'TODAS',
            clienteId: current.get('clienteId') ?? '',
            de: current.get('de') ?? '',
            ate: current.get('ate') ?? '',
            page: String(lerPagina(current.get('page'))),
            ...updates,
          }
          for (const [key, value] of Object.entries(values)) {
            if (value) next.set(key, String(value))
            else next.delete(key)
          }
          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      if (searchText.trim() !== q) atualizarFiltros({ q: searchText.trim() })
    }, 400)
    return () => window.clearTimeout(timeout)
  }, [atualizarFiltros, q, searchText])

  const params = { q, status, clienteId, de, ate, page, size: PAGE_SIZE }
  const query = useBuscaVendas(params)
  const clienteQuery = useQuery({
    queryKey: chaveCliente(clienteId),
    queryFn: () => obterClientePorId(clienteId),
    enabled: Boolean(clienteId),
    retry: false,
  })
  const clienteSelecionado = clienteId
    ? {
        id: clienteId,
        nome: clienteQuery.data?.nome ?? 'Carregando cliente…',
        documento: clienteQuery.data?.documento,
      }
    : null
  const vendas = query.data?.content ?? []
  const hasFilters = Boolean(q || clienteId || de || ate || status !== 'TODAS')

  function limparFiltros() {
    setSearchDraft({ source: '', text: '' })
    setSearchParams({}, { replace: true })
  }

  return (
    <div className="container app-page py-4 py-md-5">
      <section className="app-card card shadow-sm">
        <div className="card-body p-4 p-md-5">
          <header className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
            <h1 className="h2 mb-0">Vendas</h1>
            <Button
              as={Link}
              to="/vendas/nova"
              state={{ returnTo: `${location.pathname}${location.search}` }}
              variant="primary"
              className="min-touch-target"
            >
              Nova venda
            </Button>
          </header>
          {location.state?.successMessage && (
            <Alert variant="success" role="status">
              {location.state.successMessage}
            </Alert>
          )}

          <div className="row g-3 mb-4">
            <div className="col-12 col-lg-4">
              <Form.Label htmlFor="vendas-busca">
                Buscar por número ou cliente
              </Form.Label>
              <Form.Control
                id="vendas-busca"
                type="search"
                value={searchText}
                onChange={(event) => {
                  setSearchDraft({ source: q, text: event.target.value })
                  atualizarFiltros({ page: 0 })
                }}
              />
            </div>
            <div className="col-12 col-sm-6 col-lg-2">
              <Form.Label htmlFor="vendas-status">Status</Form.Label>
              <Form.Select
                id="vendas-status"
                value={status}
                onChange={(event) =>
                  atualizarFiltros({ status: event.target.value, page: 0 })
                }
              >
                <option value="TODAS">Todas</option>
                <option value="RASCUNHO">Rascunho</option>
                <option value="CONFIRMADA">Confirmada</option>
                <option value="CANCELADA">Cancelada</option>
              </Form.Select>
            </div>
            <div className="col-12 col-sm-6 col-lg-3">
              <ClienteSelect
                label="Cliente"
                value={clienteSelecionado}
                onChange={(cliente) =>
                  atualizarFiltros({ clienteId: cliente?.id ?? '', page: 0 })
                }
              />
              {clienteId && (
                <Button
                  type="button"
                  variant="link"
                  className="px-0 min-touch-target"
                  onClick={() => atualizarFiltros({ clienteId: '', page: 0 })}
                >
                  Limpar cliente
                </Button>
              )}
            </div>
            <div className="col-6 col-lg-1">
              <Form.Label htmlFor="vendas-de">De</Form.Label>
              <Form.Control
                id="vendas-de"
                type="date"
                value={de}
                onChange={(event) =>
                  atualizarFiltros({ de: event.target.value, page: 0 })
                }
              />
            </div>
            <div className="col-6 col-lg-1">
              <Form.Label htmlFor="vendas-ate">Até</Form.Label>
              <Form.Control
                id="vendas-ate"
                type="date"
                value={ate}
                onChange={(event) =>
                  atualizarFiltros({ ate: event.target.value, page: 0 })
                }
              />
            </div>
          </div>

          {hasFilters && (
            <Button
              type="button"
              variant="outline-dark"
              className="min-touch-target mb-3"
              onClick={limparFiltros}
            >
              Limpar filtros
            </Button>
          )}

          {query.isPending && (
            <p role="status" aria-live="polite">
              Carregando vendas...
            </p>
          )}
          {query.isFetching && !query.isPending && (
            <p role="status" aria-live="polite">
              Atualizando lista...
            </p>
          )}
          {query.isError && (
            <ErrorAlert
              onRetry={
                query.error.status === 403 ||
                query.error.code === 'ACCESS_DENIED'
                  ? undefined
                  : () => query.refetch()
              }
            >
              {query.error.status === 403 ||
              query.error.code === 'ACCESS_DENIED'
                ? 'Você não tem permissão para acessar vendas.'
                : query.error.code === 'VALIDATION_ERROR'
                  ? 'Revise o período informado. A data inicial não pode ser posterior à data final.'
                  : 'Não foi possível carregar as vendas.'}
            </ErrorAlert>
          )}
          {query.isSuccess && vendas.length === 0 && !hasFilters && (
            <p role="status">
              Nenhuma venda registrada. Registre a primeira venda.
            </p>
          )}
          {query.isSuccess && vendas.length === 0 && hasFilters && (
            <p role="status">
              Nenhuma venda encontrada para os filtros aplicados.
            </p>
          )}
          {vendas.length > 0 && (
            <>
              <Table responsive className="align-middle">
                <caption className="visually-hidden">Lista de vendas</caption>
                <thead>
                  <tr>
                    <th scope="col">Nº</th>
                    <th scope="col">Data</th>
                    <th scope="col">Cliente</th>
                    <th scope="col">Total</th>
                    <th scope="col">Status</th>
                    <th scope="col">Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {vendas.map((venda) => (
                    <tr key={venda.id}>
                      <th scope="row">{venda.numero ?? '—'}</th>
                      <td>{formatarData(venda.dataVenda)}</td>
                      <td>{venda.cliente?.nome ?? '—'}</td>
                      <td>
                        <span
                          className={
                            venda.status === 'CANCELADA'
                              ? 'text-decoration-line-through'
                              : undefined
                          }
                        >
                          {formatarMoeda(venda.total)}
                        </span>
                      </td>
                      <td>
                        <Badge bg={classeStatus(venda.status)}>
                          {rotuloStatus(venda.status)}
                        </Badge>
                      </td>
                      <td>
                        <Button
                          as={Link}
                          to={`/vendas/${encodeURIComponent(venda.id)}`}
                          state={{
                            returnTo: `${location.pathname}${location.search}`,
                          }}
                          variant="outline-dark"
                          className="min-touch-target"
                        >
                          Abrir
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              <Paginacao
                page={query.data.page}
                totalPages={query.data.totalPages}
                isFetching={query.isFetching}
                onPageChange={(nextPage) =>
                  atualizarFiltros({ page: nextPage })
                }
                label="Paginação de vendas"
              />
            </>
          )}
        </div>
      </section>
    </div>
  )
}
