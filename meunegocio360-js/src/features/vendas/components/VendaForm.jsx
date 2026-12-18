import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo, useState } from 'react'
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, Form, Modal, Table } from 'react-bootstrap'
import { Link, useLocation, useNavigate } from 'react-router'
import { ClienteSelect } from '../../clientes/index.js'
import { ItemCatalogoSelect } from '../../catalogo/index.js'
import { useEmpresa } from '../../empresa/index.js'
import { ApiError } from '../../../shared/lib/http.js'
import {
  calcularTotalItemCentavos,
  centavosParaDecimal,
  formatarCentavos,
  formatarMoedaParaEdicao,
  formatarQuantidade,
  formatarQuantidadeParaApi,
  moedaParaCentavos,
  quantidadeParaMilesimos,
} from '../../../shared/lib/money.js'
import { safeInternalPath } from '../../../shared/lib/safeInternalPath.js'
import { ConfirmModal } from '../../../shared/ui/ConfirmModal.jsx'
import { ErrorAlert } from '../../../shared/ui/ErrorAlert.jsx'
import { MoneyInput } from '../../../shared/ui/MoneyInput.jsx'
import {
  cadastrarRascunho,
  atualizarRascunho,
  confirmarVenda,
  excluirRascunho,
  obterVenda,
} from '../api/vendasApi.js'
import { chaveVenda } from '../queryKeys.js'
import { confirmacaoSchema, vendaSchema } from '../schemas.js'

function dataHojeNoFuso(timeZone) {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const valores = Object.fromEntries(
    partes
      .filter((parte) => parte.type !== 'literal')
      .map((parte) => [parte.type, parte.value]),
  )
  return `${valores.year}-${valores.month}-${valores.day}`
}

function valoresIniciais(venda, hoje) {
  return {
    cliente: venda?.cliente
      ? {
          id: venda.cliente.id,
          nome: venda.cliente.nome,
          documento: venda.cliente.documento,
        }
      : null,
    dataVenda: venda?.dataVenda ?? hoje,
    observacao: venda?.observacao ?? '',
    itens:
      venda?.itens?.map((item) => ({
        itemCatalogo: {
          id: item.itemCatalogoId,
          nome: item.nome,
          codigo: item.codigo,
          tipo: item.tipo,
          unidade: item.unidade,
          preco: item.precoUnitario,
        },
        quantidade: formatarQuantidade(item.quantidade),
        precoUnitario: formatarMoedaParaEdicao(item.precoUnitario),
      })) ?? [],
  }
}

function payloadRascunho(values) {
  return {
    clienteId: values.cliente.id,
    dataVenda: values.dataVenda,
    observacao: values.observacao.trim() || null,
    itens: values.itens.map((item) => ({
      itemCatalogoId: item.itemCatalogo.id,
      quantidade: formatarQuantidadeParaApi(item.quantidade),
      precoUnitario: centavosParaDecimal(moedaParaCentavos(item.precoUnitario)),
    })),
  }
}

function totalDaLinha(item) {
  const quantidade = quantidadeParaMilesimos(item?.quantidade)
  const preco = moedaParaCentavos(item?.precoUnitario)
  if (quantidade === null || quantidade <= 0n || preco === null || preco < 0n) {
    return null
  }
  return calcularTotalItemCentavos(quantidade, preco)
}

function dataError(error, setError, setFocus) {
  if (error.code === 'CUSTOMER_INVALID') {
    setError('cliente', {
      type: 'server',
      message: 'Selecione um cliente ativo.',
    })
    setFocus('cliente')
    return null
  }
  if (error.code === 'ITEM_INVALID') {
    const field = error.errors?.find((item) =>
      /^itens(?:\[|\.)\d+/.test(item.field ?? ''),
    )?.field
    const index = Number(field?.match(/\d+/)?.[0] ?? 0)
    const fieldName = `itens.${index}.itemCatalogo`
    setError(fieldName, {
      type: 'server',
      message:
        'Este item está inativo ou não existe mais. Remova-o ou escolha outro.',
    })
    setFocus(fieldName)
    return null
  }
  if (error.code === 'VALIDATION_ERROR' && Array.isArray(error.errors)) {
    const fieldNames = new Map([
      ['clienteId', 'cliente'],
      ['dataVenda', 'dataVenda'],
      ['observacao', 'observacao'],
    ])
    let firstField = null
    for (const fieldError of error.errors) {
      const field = fieldError.field ?? ''
      const itemMatch = field.match(/^itens(?:\[|\.)(\d+)(?:\]|\.)(.+)$/)
      const path = itemMatch
        ? `itens.${itemMatch[1]}.${itemMatch[2] === 'itemCatalogoId' ? 'itemCatalogo' : itemMatch[2]}`
        : fieldNames.get(field)
      if (path && typeof fieldError.message === 'string') {
        setError(path, { type: 'server', message: fieldError.message })
        firstField ||= path
      }
    }
    if (firstField) {
      setFocus(firstField)
      return null
    }
    return {
      message: 'Revise os dados da venda e tente novamente.',
    }
  }
  const messages = {
    COMPANY_NOT_ACTIVE: 'Cadastre ou ative a empresa para continuar.',
    SALE_WITHOUT_ITEMS: 'Adicione ao menos um item para confirmar a venda.',
    SALE_TOTAL_ZERO:
      'O total da venda precisa ser maior que zero para gerar a cobrança.',
    SALE_TOTAL_LIMIT_EXCEEDED:
      'O total do item ou da venda excede o limite permitido.',
    SALE_INVALID_STATUS:
      'Esta venda mudou de situação e a operação não é mais possível.',
    VERSION_CONFLICT:
      'Os dados da venda foram alterados. Recarregue antes de tentar novamente.',
    ACCESS_DENIED: 'Você não tem permissão para executar esta operação.',
  }
  return {
    message:
      messages[error.code] ??
      'Não foi possível salvar a venda. Verifique sua conexão e tente novamente.',
    reload:
      error.code === 'VERSION_CONFLICT' || error.code === 'SALE_INVALID_STATUS',
    companyInactive: error.code === 'COMPANY_NOT_ACTIVE',
    retryable: error.status === 0 || error.status >= 500,
  }
}

function priceError(error) {
  if (error.code === 'SALE_WITHOUT_ITEMS') {
    return 'Adicione ao menos um item para confirmar a venda.'
  }
  if (error.code === 'SALE_TOTAL_ZERO') {
    return 'O total da venda precisa ser maior que zero para gerar a cobrança.'
  }
  if (error.code === 'SALE_TOTAL_LIMIT_EXCEEDED') {
    return 'O total do item ou da venda excede o limite permitido.'
  }
  if (error.code === 'VERSION_CONFLICT') {
    return 'Os dados da venda foram alterados. Recarregue os dados antes de confirmar.'
  }
  if (error.code === 'SALE_INVALID_STATUS') {
    return 'Esta venda mudou de situação e a operação não é mais possível.'
  }
  if (error.code === 'COMPANY_NOT_ACTIVE') {
    return 'Cadastre ou ative a empresa para continuar.'
  }
  if (error.status === 403 || error.code === 'ACCESS_DENIED') {
    return 'Você não tem permissão para executar esta operação.'
  }
  return 'Não foi possível confirmar a venda. Verifique sua conexão e tente novamente.'
}

export function VendaForm({ venda, id }) {
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const { empresa } = useEmpresa()
  const hoje = dataHojeNoFuso(empresa?.fusoHorario ?? 'America/Sao_Paulo')
  const [createdVendaId, setCreatedVendaId] = useState(null)
  const [savedVenda, setSavedVenda] = useState(null)
  const vendaId = venda?.id ?? createdVendaId ?? id ?? null
  const registroVenda = savedVenda?.id === vendaId ? savedVenda : venda
  const [formAlert, setFormAlert] = useState(null)
  const [confirmAlert, setConfirmAlert] = useState(null)
  const [confirmRetry, setConfirmRetry] = useState(null)
  const [retrySave, setRetrySave] = useState(null)
  const [info, setInfo] = useState('')
  const [showConfirmationState, setShowConfirmationState] = useState(false)
  const showConfirmation =
    showConfirmationState || Boolean(location.state?.openConfirmation)
  const [showDiscard, setShowDiscard] = useState(false)
  const [showDelete, setShowDelete] = useState(false)
  const [showDeleteError, setShowDeleteError] = useState(null)
  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    setValue,
    setFocus,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(vendaSchema),
    defaultValues: valoresIniciais(venda, hoje),
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'itens' })
  const formValues = useWatch({ control })
  const currentItems = useMemo(() => formValues.itens ?? [], [formValues.itens])
  const totalCentavos = useMemo(() => {
    let total = 0n
    for (const item of currentItems) {
      const lineTotal = totalDaLinha(item)
      if (lineTotal === null) return null
      total += lineTotal
    }
    return total
  }, [currentItems])

  const saveMutation = useMutation({
    mutationFn: ({ saleId: targetId, body }) =>
      targetId ? atualizarRascunho(targetId, body) : cadastrarRascunho(body),
  })
  const confirmMutation = useMutation({
    mutationFn: ({ targetId, body }) => confirmarVenda(targetId, body),
  })
  const deleteMutation = useMutation({ mutationFn: excluirRascunho })
  const confirmForm = useForm({
    resolver: zodResolver(confirmacaoSchema),
    defaultValues: {
      parcelas: '1',
      primeiroVencimento: registroVenda?.dataVenda ?? hoje,
      dataVenda: registroVenda?.dataVenda ?? hoje,
    },
  })
  const primeiroVencimento = useWatch({
    control: confirmForm.control,
    name: 'primeiroVencimento',
  })
  const parcelasSelecionadas = useWatch({
    control: confirmForm.control,
    name: 'parcelas',
  })
  const confirmationErrors = confirmForm.formState.errors
  const isPending =
    saveMutation.isPending ||
    confirmMutation.isPending ||
    deleteMutation.isPending

  useEffect(() => {
    if (!isDirty) return undefined
    function warnBeforeUnload(event) {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warnBeforeUnload)
    return () => window.removeEventListener('beforeunload', warnBeforeUnload)
  }, [isDirty])

  function limparMensagens() {
    setFormAlert(null)
    setRetrySave(null)
    setInfo('')
  }

  function lidarComErroRascunho(error, values) {
    if (!(error instanceof ApiError)) throw error
    const result = dataError(error, setError, setFocus)
    setFormAlert(result)
    setRetrySave(
      result?.retryable ? () => () => persistirRascunho(values) : null,
    )
  }

  async function persistirRascunho(values) {
    limparMensagens()
    try {
      const body = payloadRascunho(values)
      const currentVersion =
        queryClient.getQueryData(chaveVenda(vendaId))?.versao ??
        registroVenda?.versao
      if (vendaId && currentVersion == null) {
        setFormAlert({
          message:
            'Não foi possível identificar a versão atual da venda. Recarregue os dados e tente novamente.',
          reload: true,
        })
        return null
      }
      if (vendaId) body.versao = currentVersion
      const saved = await saveMutation.mutateAsync({ saleId: vendaId, body })
      setCreatedVendaId(saved.id)
      setSavedVenda(saved)
      queryClient.setQueryData(chaveVenda(saved.id), saved)
      queryClient.invalidateQueries({ queryKey: ['vendas'] })
      reset(valoresIniciais(saved, hoje))
      return saved
    } catch (error) {
      lidarComErroRascunho(error, values)
      return null
    }
  }

  async function salvar(values) {
    const saved = await persistirRascunho(values)
    if (!saved) return
    setInfo('Rascunho salvo.')
    navigate(`/vendas/${encodeURIComponent(saved.id)}`, {
      replace: true,
      state: { ...location.state, successMessage: 'Rascunho salvo.' },
    })
  }

  async function iniciarConfirmacao(values) {
    limparMensagens()
    if (values.itens.length === 0) {
      setFormAlert({
        message: 'Adicione ao menos um item para confirmar a venda.',
      })
      return
    }
    const saved = await persistirRascunho(values)
    if (!saved) return
    confirmForm.reset({
      parcelas: '1',
      primeiroVencimento: saved.dataVenda,
      dataVenda: saved.dataVenda,
    })
    setConfirmAlert(null)
    setConfirmRetry(null)
    if (!id) {
      navigate(`/vendas/${encodeURIComponent(saved.id)}`, {
        replace: true,
        state: { ...location.state, openConfirmation: true },
      })
    }
    setShowConfirmationState(true)
  }

  function fecharConfirmacao() {
    setShowConfirmationState(false)
    if (location.state?.openConfirmation) {
      navigate(location.pathname, {
        replace: true,
        state: { ...location.state, openConfirmation: false },
      })
    }
  }

  async function enviarConfirmacao(values) {
    setConfirmAlert(null)
    setConfirmRetry(null)
    try {
      const confirmed = await confirmMutation.mutateAsync({
        targetId: vendaId,
        body: {
          versao:
            queryClient.getQueryData(chaveVenda(vendaId))?.versao ??
            registroVenda?.versao,
          parcelas: values.parcelas,
          primeiroVencimento: values.primeiroVencimento,
        },
      })
      queryClient.setQueryData(chaveVenda(confirmed.id), confirmed)
      queryClient.invalidateQueries({ queryKey: ['vendas'] })
      setShowConfirmationState(false)
      navigate(`/vendas/${encodeURIComponent(confirmed.id)}`, {
        replace: true,
        state: {
          returnTo: location.state?.returnTo,
          successMessage: `Venda nº ${confirmed.numero} confirmada.`,
        },
      })
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      setConfirmAlert({
        message: priceError(error),
        reload:
          error.code === 'VERSION_CONFLICT' ||
          error.code === 'SALE_INVALID_STATUS',
      })
      setConfirmRetry(
        error.status === 0 || error.status >= 500
          ? () => () => enviarConfirmacao(values)
          : null,
      )
    }
  }

  async function excluir() {
    if (!vendaId) return
    setShowDeleteError(null)
    try {
      await deleteMutation.mutateAsync(vendaId)
      queryClient.removeQueries({ queryKey: chaveVenda(vendaId) })
      queryClient.invalidateQueries({ queryKey: ['vendas'] })
      navigate('/vendas', {
        replace: true,
        state: { successMessage: 'Rascunho excluído.' },
      })
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      setShowDeleteError({
        message:
          error.code === 'SALE_INVALID_STATUS'
            ? 'Esta venda não é mais um rascunho e não pode ser excluída.'
            : error.status === 403 || error.code === 'ACCESS_DENIED'
              ? 'Você não tem permissão para excluir este rascunho.'
              : 'Não foi possível excluir o rascunho. Verifique sua conexão e tente novamente.',
        retryable: error.status === 0 || error.status >= 500,
      })
    }
  }

  function cancelarEdicao() {
    if (isDirty) {
      setShowDiscard(true)
      return
    }
    navigate(safeInternalPath(location.state?.returnTo || '/vendas'))
  }

  function adicionarItem() {
    append({
      itemCatalogo: null,
      quantidade: '1',
      precoUnitario: '',
    })
  }

  if (registroVenda && registroVenda.status !== 'RASCUNHO') {
    return (
      <div className="container app-page py-4 py-md-5">
        <Alert variant="warning">
          Esta venda já foi confirmada e não pode mais ser editada.
        </Alert>
        <Button
          as={Link}
          to={`/vendas/${encodeURIComponent(registroVenda.id)}`}
          variant="primary"
        >
          Abrir venda
        </Button>
      </div>
    )
  }

  const busy = isPending

  return (
    <div className="container app-page py-4 py-md-5">
      <section className="app-card card shadow-sm">
        <div className="card-body p-4 p-md-5">
          <h1 className="h2 mb-4">
            {vendaId ? 'Editar rascunho' : 'Nova venda'}
          </h1>
          {info && (
            <Alert variant="success" role="status">
              {info}
            </Alert>
          )}
          {formAlert?.message && (
            <ErrorAlert
              onRetry={retrySave ?? undefined}
              onReload={
                formAlert.reload
                  ? async () => {
                      if (vendaId) {
                        const latest = await queryClient.fetchQuery({
                          queryKey: chaveVenda(vendaId),
                          queryFn: () => obterVenda(vendaId),
                        })
                        setSavedVenda(latest)
                        reset(valoresIniciais(latest, hoje))
                      }
                      setFormAlert(null)
                    }
                  : undefined
              }
            >
              {formAlert.message}
              {formAlert.companyInactive && (
                <>
                  {' '}
                  <Link to="/empresa">Acessar cadastro da empresa</Link>
                </>
              )}
            </ErrorAlert>
          )}

          <Form
            noValidate
            onSubmit={(event) => {
              event.preventDefault()
              handleSubmit(salvar)(event)
            }}
          >
            <div className="row g-3">
              <div className="col-12 col-md-7">
                <Controller
                  name="cliente"
                  control={control}
                  render={({ field }) => (
                    <ClienteSelect
                      label="Cliente"
                      value={field.value}
                      onChange={field.onChange}
                      inputRef={field.ref}
                      invalid={Boolean(errors.cliente)}
                    />
                  )}
                />
                {errors.cliente && (
                  <div className="invalid-feedback d-block" role="alert">
                    {errors.cliente.message}
                  </div>
                )}
              </div>
              <div className="col-12 col-md-5">
                <Form.Label htmlFor="venda-data">Data da venda</Form.Label>
                <Form.Control
                  id="venda-data"
                  type="date"
                  {...register('dataVenda')}
                  isInvalid={Boolean(errors.dataVenda)}
                  aria-invalid={Boolean(errors.dataVenda)}
                  aria-describedby={
                    errors.dataVenda ? 'venda-data-error' : undefined
                  }
                />
                {errors.dataVenda && (
                  <Form.Control.Feedback
                    id="venda-data-error"
                    type="invalid"
                    role="alert"
                  >
                    {errors.dataVenda.message}
                  </Form.Control.Feedback>
                )}
              </div>
              <div className="col-12">
                <Form.Label htmlFor="venda-observacao">Observação</Form.Label>
                <Form.Control
                  id="venda-observacao"
                  as="textarea"
                  rows={3}
                  maxLength={500}
                  {...register('observacao')}
                  isInvalid={Boolean(errors.observacao)}
                  aria-invalid={Boolean(errors.observacao)}
                  aria-describedby={
                    errors.observacao
                      ? 'venda-observacao-error'
                      : 'venda-observacao-count'
                  }
                />
                <div id="venda-observacao-count" className="form-text">
                  {(formValues.observacao ?? '').length}/500
                </div>
                {errors.observacao && (
                  <Form.Control.Feedback
                    id="venda-observacao-error"
                    type="invalid"
                    role="alert"
                  >
                    {errors.observacao.message}
                  </Form.Control.Feedback>
                )}
              </div>
            </div>

            <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-end gap-3 mt-4">
              <h2 className="h4 mb-0">Itens da venda</h2>
              <Button
                type="button"
                variant="outline-dark"
                className="min-touch-target"
                onClick={() => adicionarItem()}
                disabled={busy || fields.length >= 100}
              >
                Adicionar item
              </Button>
            </div>
            {errors.itens?.message && (
              <p className="text-danger mt-2" role="alert">
                {errors.itens.message}
              </p>
            )}

            <Table responsive className="sale-item-table align-middle mt-3">
              <caption className="visually-hidden">
                Itens editáveis da venda
              </caption>
              <thead>
                <tr>
                  <th scope="col">Item</th>
                  <th scope="col">Quantidade</th>
                  <th scope="col">Preço unitário (R$)</th>
                  <th scope="col">Total (R$)</th>
                  <th scope="col">Ação</th>
                </tr>
              </thead>
              <tbody>
                {fields.map((row, index) => {
                  const line = currentItems[index] ?? {}
                  const lineError = errors.itens?.[index]
                  const itemName =
                    line.itemCatalogo?.nome ?? `linha ${index + 1}`
                  const lineTotal = totalDaLinha(line)
                  const quantityErrorId = `venda-item-${index}-quantidade-error`
                  const priceErrorId = `venda-item-${index}-preco-error`
                  return (
                    <tr key={row.id}>
                      <td data-label="Item">
                        <Controller
                          name={`itens.${index}.itemCatalogo`}
                          control={control}
                          render={({ field }) => (
                            <ItemCatalogoSelect
                              label={`Item da linha ${index + 1}`}
                              value={field.value}
                              onChange={(item) => {
                                field.onChange(item)
                                clearErrors(`itens.${index}.itemCatalogo`)
                                setValue(
                                  `itens.${index}.precoUnitario`,
                                  item
                                    ? formatarMoedaParaEdicao(item.preco)
                                    : '',
                                  { shouldDirty: true, shouldValidate: true },
                                )
                              }}
                              inputRef={field.ref}
                              disabled={busy}
                              invalid={Boolean(lineError?.itemCatalogo)}
                            />
                          )}
                        />
                        {lineError?.itemCatalogo && (
                          <div
                            className="invalid-feedback d-block"
                            role="alert"
                          >
                            {lineError.itemCatalogo.message}
                          </div>
                        )}
                      </td>
                      <td data-label="Quantidade">
                        <Form.Label
                          htmlFor={`venda-item-${index}-quantidade`}
                          className="d-md-none"
                        >
                          Quantidade
                        </Form.Label>
                        <Form.Control
                          id={`venda-item-${index}-quantidade`}
                          type="text"
                          inputMode="decimal"
                          autoComplete="off"
                          disabled={busy}
                          {...register(`itens.${index}.quantidade`)}
                          isInvalid={Boolean(lineError?.quantidade)}
                          aria-invalid={Boolean(lineError?.quantidade)}
                          aria-describedby={
                            lineError?.quantidade ? quantityErrorId : undefined
                          }
                        />
                        {lineError?.quantidade && (
                          <Form.Control.Feedback
                            id={quantityErrorId}
                            type="invalid"
                            role="alert"
                          >
                            {lineError.quantidade.message}
                          </Form.Control.Feedback>
                        )}
                      </td>
                      <td data-label="Preço unitário (R$)">
                        <Controller
                          name={`itens.${index}.precoUnitario`}
                          control={control}
                          render={({ field }) => (
                            <MoneyInput
                              id={`venda-item-${index}-preco`}
                              label="Preço unitário (R$)"
                              value={field.value}
                              onChange={field.onChange}
                              onBlur={field.onBlur}
                              name={field.name}
                              inputRef={field.ref}
                              disabled={busy}
                              invalid={Boolean(lineError?.precoUnitario)}
                              errorId={priceErrorId}
                            />
                          )}
                        />
                        {lineError?.precoUnitario && (
                          <div
                            id={priceErrorId}
                            className="invalid-feedback d-block"
                            role="alert"
                          >
                            {lineError.precoUnitario.message}
                          </div>
                        )}
                      </td>
                      <td data-label="Total (R$)">
                        <span className="d-md-none fw-semibold">
                          Total (R$)
                        </span>
                        {formatarCentavos(lineTotal)}
                      </td>
                      <td data-label="Ação">
                        <Button
                          type="button"
                          variant="outline-dark"
                          className="min-touch-target"
                          aria-label={`Remover ${itemName}`}
                          onClick={() => remove(index)}
                          disabled={busy}
                        >
                          Remover
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </Table>

            <div
              className="sale-total-box p-3 rounded border text-end"
              role="status"
              aria-live="polite"
            >
              <strong>
                Total da venda:{' '}
                {totalCentavos === null ? '—' : formatarCentavos(totalCentavos)}
              </strong>
            </div>

            <div className="d-flex flex-wrap gap-2 mt-4">
              <Button
                type="submit"
                variant="primary"
                className="min-touch-target"
                disabled={busy}
              >
                {saveMutation.isPending ? 'Salvando...' : 'Salvar rascunho'}
              </Button>
              <Button
                type="button"
                variant="outline-dark"
                className="min-touch-target"
                disabled={busy}
                onClick={handleSubmit(iniciarConfirmacao)}
              >
                {saveMutation.isPending || confirmMutation.isPending
                  ? 'Salvando...'
                  : 'Confirmar venda'}
              </Button>
              {vendaId && (
                <Button
                  type="button"
                  variant="outline-danger"
                  className="min-touch-target"
                  disabled={busy}
                  onClick={() => {
                    setShowDeleteError(null)
                    setShowDelete(true)
                  }}
                >
                  Excluir rascunho
                </Button>
              )}
              <Button
                type="button"
                variant="outline-dark"
                className="min-touch-target"
                disabled={busy}
                onClick={cancelarEdicao}
              >
                Cancelar
              </Button>
            </div>
          </Form>
        </div>
      </section>

      <Modal
        show={showConfirmation}
        onHide={() => !confirmMutation.isPending && fecharConfirmacao()}
        centered
        aria-labelledby="confirmar-venda-title"
      >
        <Form noValidate onSubmit={confirmForm.handleSubmit(enviarConfirmacao)}>
          <Modal.Header closeButton={!confirmMutation.isPending}>
            <Modal.Title id="confirmar-venda-title">
              Confirmar venda
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {confirmAlert?.message && (
              <ErrorAlert
                onRetry={confirmRetry ?? undefined}
                onReload={
                  confirmAlert.reload
                    ? async () => {
                        const latest = await obterVenda(vendaId)
                        setSavedVenda(latest)
                        queryClient.setQueryData(chaveVenda(vendaId), latest)
                        fecharConfirmacao()
                      }
                    : undefined
                }
              >
                {confirmAlert.message}
              </ErrorAlert>
            )}
            <Form.Group className="mb-3">
              <Form.Label htmlFor="venda-parcelas">Parcelas</Form.Label>
              <Form.Select
                id="venda-parcelas"
                {...confirmForm.register('parcelas')}
                isInvalid={Boolean(confirmationErrors.parcelas)}
                aria-describedby={
                  confirmationErrors.parcelas
                    ? 'venda-parcelas-error'
                    : undefined
                }
              >
                {Array.from({ length: 12 }, (_, index) => index + 1).map(
                  (count) => (
                    <option value={count} key={count}>
                      {count}
                    </option>
                  ),
                )}
              </Form.Select>
              {confirmationErrors.parcelas && (
                <Form.Control.Feedback
                  id="venda-parcelas-error"
                  type="invalid"
                  role="alert"
                >
                  {confirmationErrors.parcelas.message}
                </Form.Control.Feedback>
              )}
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label htmlFor="venda-primeiro-vencimento">
                Primeiro vencimento
              </Form.Label>
              <Form.Control
                id="venda-primeiro-vencimento"
                type="date"
                {...confirmForm.register('primeiroVencimento')}
                isInvalid={Boolean(confirmationErrors.primeiroVencimento)}
                aria-describedby={
                  confirmationErrors.primeiroVencimento
                    ? 'venda-vencimento-error'
                    : undefined
                }
              />
              {confirmationErrors.primeiroVencimento && (
                <Form.Control.Feedback
                  id="venda-vencimento-error"
                  type="invalid"
                  role="alert"
                >
                  {confirmationErrors.primeiroVencimento.message}
                </Form.Control.Feedback>
              )}
              <Form.Control
                type="hidden"
                {...confirmForm.register('dataVenda')}
              />
            </Form.Group>
            <p>
              A venda gerará {parcelasSelecionadas} conta(s) a receber, a
              primeira com vencimento em{' '}
              {primeiroVencimento
                ? `${primeiroVencimento.split('-').reverse().join('/')}`
                : '—'}
              .
            </p>
          </Modal.Body>
          <Modal.Footer>
            <Button
              type="button"
              variant="outline-dark"
              className="min-touch-target"
              disabled={confirmMutation.isPending}
              onClick={() => {
                fecharConfirmacao()
                setInfo('Rascunho salvo.')
              }}
            >
              Voltar
            </Button>
            <Button
              type="submit"
              variant="primary"
              className="min-touch-target"
              disabled={confirmMutation.isPending}
            >
              {confirmMutation.isPending ? 'Confirmando...' : 'Confirmar venda'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      <ConfirmModal
        show={showDiscard}
        title="Descartar alterações?"
        onCancel={() => setShowDiscard(false)}
        onConfirm={() =>
          navigate(safeInternalPath(location.state?.returnTo || '/vendas'))
        }
        confirmLabel="Descartar alterações"
      >
        Há alterações não salvas. Deseja sair sem salvá-las?
      </ConfirmModal>
      <ConfirmModal
        show={showDelete}
        title="Excluir rascunho?"
        onCancel={() => setShowDelete(false)}
        onConfirm={excluir}
        isPending={deleteMutation.isPending}
        confirmLabel="Excluir rascunho"
        pendingLabel="Excluindo..."
      >
        <p>Esta ação não pode ser desfeita.</p>
        {showDeleteError && (
          <ErrorAlert onRetry={showDeleteError.retryable ? excluir : undefined}>
            {showDeleteError.message}
          </ErrorAlert>
        )}
      </ConfirmModal>
    </div>
  )
}
