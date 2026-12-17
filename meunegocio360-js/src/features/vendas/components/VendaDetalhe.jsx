import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Alert, Badge, Button, Form, Modal, Table } from 'react-bootstrap'
import { Link, useLocation } from 'react-router'
import { useAuth } from '../../auth/index.js'
import { useEmpresa } from '../../empresa/index.js'
import { formatarDocumento } from '../../../shared/lib/documento.js'
import { ApiError } from '../../../shared/lib/http.js'
import { formatarMoeda, formatarQuantidade } from '../../../shared/lib/money.js'
import { safeInternalPath } from '../../../shared/lib/safeInternalPath.js'
import { ErrorAlert } from '../../../shared/ui/ErrorAlert.jsx'
import { cancelarVenda } from '../api/vendasApi.js'
import { chaveVenda } from '../queryKeys.js'
import { cancelamentoSchema } from '../schemas.js'

function dataPorExtenso(data) {
  if (!data) return '—'
  const [ano, mes, dia] = data.split('-').map(Number)
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(ano, mes - 1, dia)))
}

function dataHoraNoFuso(value, timeZone) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone,
  }).format(new Date(value))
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

function acaoHistorico(acao) {
  return (
    {
      VENDA_CONFIRMADA: 'Venda confirmada',
      VENDA_CANCELADA: 'Venda cancelada',
    }[acao] ?? acao
  )
}

function mensagemCancelamento(error) {
  if (error.code === 'SALE_HAS_PAID_RECEIVABLES') {
    return 'Esta venda possui contas a receber já pagas e não pode ser cancelada. O financeiro precisa estornar os pagamentos antes.'
  }
  if (error.code === 'SALE_INVALID_STATUS') {
    return 'Esta venda mudou de situação e a operação não é mais possível.'
  }
  if (error.code === 'VERSION_CONFLICT') {
    return 'Os dados da venda foram alterados. Recarregue os dados antes de cancelar.'
  }
  if (error.status === 403 || error.code === 'ACCESS_DENIED') {
    return 'Você não tem permissão para cancelar esta venda.'
  }
  return 'Não foi possível cancelar a venda. Verifique sua conexão e tente novamente.'
}

export function VendaDetalhe({ venda, onReload }) {
  const location = useLocation()
  const returnTo = safeInternalPath(location.state?.returnTo || '/vendas')
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const { empresa } = useEmpresa()
  const timeZone = empresa?.fusoHorario ?? 'America/Sao_Paulo'
  const [registroAtualizado, setRegistroAtualizado] = useState(null)
  const registro = registroAtualizado ?? venda
  const [showCancel, setShowCancel] = useState(false)
  const [cancelError, setCancelError] = useState(null)
  const [cancelRetry, setCancelRetry] = useState(null)
  const [cancelMessage, setCancelMessage] = useState('')
  const message = location.state?.successMessage ?? cancelMessage
  const form = useForm({
    resolver: zodResolver(cancelamentoSchema),
    defaultValues: { motivo: '' },
  })
  const cancelMutation = useMutation({
    mutationFn: ({ id, body }) => cancelarVenda(id, body),
  })
  const errors = form.formState.errors
  const motivoCancelamento = useWatch({
    control: form.control,
    name: 'motivo',
  })

  async function recarregarVenda() {
    const result = await onReload()
    if (result?.data) setRegistroAtualizado(result.data)
  }

  async function submitCancelamento(values) {
    setCancelError(null)
    setCancelRetry(null)
    try {
      const cancelled = await cancelMutation.mutateAsync({
        id: registro.id,
        body: { versao: registro.versao, motivo: values.motivo.trim() },
      })
      setRegistroAtualizado(cancelled)
      setCancelMessage('Venda cancelada.')
      setShowCancel(false)
      form.reset({ motivo: '' })
      queryClient.setQueryData(chaveVenda(cancelled.id), cancelled)
      queryClient.invalidateQueries({ queryKey: ['vendas'] })
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      setCancelError({
        message: mensagemCancelamento(error),
        reload:
          error.code === 'VERSION_CONFLICT' ||
          error.code === 'SALE_INVALID_STATUS',
      })
      if (error.status === 0 || error.status >= 500) {
        setCancelRetry(() => () => submitCancelamento(values))
      }
    }
  }

  const statusClass =
    registro.status === 'CONFIRMADA'
      ? 'success'
      : registro.status === 'CANCELADA'
        ? 'danger'
        : 'secondary'
  const title = registro.numero
    ? `Venda nº ${registro.numero}`
    : 'Venda em rascunho'
  const canOpenReceivable = user?.perfil === 'ADMIN'

  return (
    <div className="container app-page py-4 py-md-5">
      <section className="app-card card shadow-sm">
        <div className="card-body p-4 p-md-5">
          <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-start gap-3 mb-4">
            <div>
              <h1 className="h2">{title}</h1>
              <Badge bg={statusClass}>{rotuloStatus(registro.status)}</Badge>
            </div>
            <Button
              as={Link}
              to={returnTo}
              variant="outline-dark"
              className="min-touch-target"
            >
              Voltar para vendas
            </Button>
          </div>

          {registro.status === 'CANCELADA' && (
            <Alert variant="warning" role="status">
              Venda cancelada em{' '}
              {dataHoraNoFuso(registro.canceladaEm, timeZone)}
              {registro.canceladaPor?.nome
                ? ` por ${registro.canceladaPor.nome}`
                : ''}
              . Motivo: {registro.motivoCancelamento}
            </Alert>
          )}
          {message && (
            <Alert variant="success" role="status">
              {message}
            </Alert>
          )}
          {cancelError?.message && (
            <ErrorAlert
              onRetry={cancelRetry ?? undefined}
              onReload={cancelError.reload ? recarregarVenda : undefined}
            >
              {cancelError.message}
            </ErrorAlert>
          )}

          <dl className="row">
            <dt className="col-sm-3">Cliente</dt>
            <dd className="col-sm-9">{registro.cliente?.nome ?? '—'}</dd>
            <dt className="col-sm-3">Documento</dt>
            <dd className="col-sm-9">
              {registro.cliente
                ? formatarDocumento(
                    registro.cliente.documento?.length === 14
                      ? 'JURIDICA'
                      : 'FISICA',
                    registro.cliente.documento,
                  )
                : '—'}
            </dd>
            <dt className="col-sm-3">Data da venda</dt>
            <dd className="col-sm-9">{dataPorExtenso(registro.dataVenda)}</dd>
            <dt className="col-sm-3">Observação</dt>
            <dd className="col-sm-9">{registro.observacao || '—'}</dd>
          </dl>

          <h2 className="h4 mt-4">Itens</h2>
          <Table responsive className="align-middle">
            <caption className="visually-hidden">Itens da venda</caption>
            <thead>
              <tr>
                <th scope="col">Item</th>
                <th scope="col">Tipo</th>
                <th scope="col">Quantidade</th>
                <th scope="col">Preço unitário</th>
                <th scope="col">Total</th>
              </tr>
            </thead>
            <tbody>
              {registro.itens.map((item) => (
                <tr key={item.id}>
                  <th scope="row">
                    {item.nome}
                    {item.codigo ? ` (${item.codigo})` : ''}
                  </th>
                  <td>{item.tipo === 'PRODUTO' ? 'Produto' : 'Serviço'}</td>
                  <td>
                    {formatarQuantidade(item.quantidade)} {item.unidade}
                  </td>
                  <td>{formatarMoeda(item.precoUnitario)}</td>
                  <td>{formatarMoeda(item.total)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" colSpan={4}>
                  Total da venda
                </th>
                <td>{formatarMoeda(registro.total)}</td>
              </tr>
            </tfoot>
          </Table>

          {registro.contasReceber?.length > 0 && (
            <>
              <h2 className="h4 mt-4">Contas a receber geradas</h2>
              <Table responsive className="align-middle">
                <caption className="visually-hidden">
                  Resumo das contas a receber
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Parcela</th>
                    <th scope="col">Vencimento</th>
                    <th scope="col">Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {registro.contasReceber.map((conta) => (
                    <tr key={conta.id}>
                      <td>
                        {canOpenReceivable ? (
                          <Link
                            to={`/contas-receber/${encodeURIComponent(conta.id)}`}
                          >
                            {conta.parcela}/{conta.totalParcelas}
                          </Link>
                        ) : (
                          `${conta.parcela}/${conta.totalParcelas}`
                        )}
                      </td>
                      <td>{dataPorExtenso(conta.vencimento)}</td>
                      <td>{formatarMoeda(conta.valor)}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </>
          )}

          <h2 className="h4 mt-4">Histórico</h2>
          {registro.historico?.length ? (
            <ol>
              {registro.historico.map((event, index) => (
                <li key={`${event.acao}-${event.ocorridoEm}-${index}`}>
                  {acaoHistorico(event.acao)} por {event.usuario} em{' '}
                  {dataHoraNoFuso(event.ocorridoEm, timeZone)}
                  {event.detalhe ? `: ${event.detalhe}` : ''}
                </li>
              ))}
            </ol>
          ) : (
            <p>Sem eventos registrados.</p>
          )}

          {registro.status === 'CONFIRMADA' && (
            <Button
              type="button"
              variant="outline-danger"
              className="min-touch-target mt-3"
              onClick={() => {
                setCancelError(null)
                setCancelRetry(null)
                setShowCancel(true)
              }}
            >
              Cancelar venda
            </Button>
          )}
        </div>
      </section>

      <Modal
        show={showCancel}
        onHide={() => {
          if (cancelMutation.isPending) return
          setShowCancel(false)
          setCancelError(null)
          setCancelRetry(null)
        }}
        centered
        aria-labelledby="cancelar-venda-title"
      >
        <Form noValidate onSubmit={form.handleSubmit(submitCancelamento)}>
          <Modal.Header closeButton={!cancelMutation.isPending}>
            <Modal.Title id="cancelar-venda-title">Cancelar venda</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <p>
              As contas a receber em aberto desta venda também serão canceladas.
              Esta ação não pode ser desfeita.
            </p>
            {cancelError?.message && (
              <ErrorAlert
                onRetry={cancelRetry ?? undefined}
                onReload={cancelError.reload ? recarregarVenda : undefined}
              >
                {cancelError.message}
              </ErrorAlert>
            )}
            <Form.Group>
              <Form.Label htmlFor="venda-motivo-cancelamento">
                Motivo
              </Form.Label>
              <Form.Control
                id="venda-motivo-cancelamento"
                as="textarea"
                rows={3}
                maxLength={300}
                {...form.register('motivo')}
                isInvalid={Boolean(errors.motivo)}
                aria-invalid={Boolean(errors.motivo)}
                aria-describedby={
                  errors.motivo ? 'venda-motivo-error' : 'venda-motivo-count'
                }
              />
              <div id="venda-motivo-count" className="form-text">
                {(motivoCancelamento ?? '').length}/300
              </div>
              {errors.motivo && (
                <Form.Control.Feedback
                  id="venda-motivo-error"
                  type="invalid"
                  role="alert"
                >
                  {errors.motivo.message}
                </Form.Control.Feedback>
              )}
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button
              type="button"
              variant="outline-dark"
              className="min-touch-target"
              disabled={cancelMutation.isPending}
              onClick={() => {
                setShowCancel(false)
                setCancelError(null)
                setCancelRetry(null)
              }}
            >
              Voltar
            </Button>
            <Button
              type="submit"
              variant="danger"
              className="min-touch-target"
              disabled={cancelMutation.isPending}
            >
              {cancelMutation.isPending ? 'Cancelando...' : 'Cancelar venda'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  )
}
