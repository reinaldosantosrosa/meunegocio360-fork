import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useRef, useState } from 'react'
import { Button, Form } from 'react-bootstrap'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Link } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { ApiError } from '../../../shared/lib/http.js'
import {
  formatarPrecoParaEdicao,
  precoDentroDoLimite,
} from '../../../shared/lib/preco.js'
import { ErrorAlert } from '../../../shared/ui/ErrorAlert.jsx'
import { useCategoriasAtivas } from '../hooks/useCategorias.js'
import { CATEGORIAS_QUERY_KEY } from '../queryKeys.js'
import { itemCatalogoSchema } from '../schemas.js'

function valoresIniciais(item) {
  const tipo = item?.tipo ?? 'PRODUTO'
  return {
    tipo,
    codigo: item?.codigo ?? '',
    nome: item?.nome ?? '',
    descricao: item?.descricao ?? '',
    categoriaId: item?.categoria?.id ?? item?.categoriaId ?? '',
    unidade: item?.unidade ?? (tipo === 'SERVICO' ? 'H' : 'UN'),
    preco: item?.preco ? formatarPrecoParaEdicao(item.preco) : '',
  }
}

function fieldProps(error, id) {
  return {
    isInvalid: Boolean(error),
    'aria-invalid': Boolean(error),
    'aria-describedby': error ? `${id}-error` : undefined,
  }
}

function aplicarErrosServidor(error, setError, setFocus, queryClient) {
  if (error.status === 409 && error.code === 'ITEM_CODE_DUPLICATE') {
    setError('codigo', {
      type: 'server',
      message: 'Já existe um item com este código.',
    })
    setFocus('codigo')
    return null
  }

  if (error.status === 422 && error.code === 'CATEGORY_INVALID') {
    setError('categoriaId', {
      type: 'server',
      message: 'Selecione uma categoria ativa.',
    })
    setFocus('categoriaId')
    queryClient.invalidateQueries({ queryKey: CATEGORIAS_QUERY_KEY })
    return null
  }

  if (
    error.status === 400 &&
    error.code === 'VALIDATION_ERROR' &&
    Array.isArray(error.errors)
  ) {
    const fields = new Set([
      'tipo',
      'codigo',
      'nome',
      'descricao',
      'categoriaId',
      'unidade',
      'preco',
    ])
    let firstField = null
    for (const fieldError of error.errors) {
      if (
        fields.has(fieldError.field) &&
        typeof fieldError.message === 'string'
      ) {
        setError(fieldError.field, {
          type: 'server',
          message: fieldError.message,
        })
        firstField ||= fieldError.field
      }
    }
    if (firstField) {
      setFocus(firstField)
      return null
    }
  }

  if (error.status === 409 && error.code === 'VERSION_CONFLICT') {
    return {
      message:
        'Os dados do item foram alterados. Recarregue os dados antes de salvar novamente.',
      reload: true,
    }
  }
  if (error.status === 422 && error.code === 'ITEM_TYPE_IMMUTABLE') {
    return {
      message: 'O tipo do item não pode ser alterado depois de criado.',
    }
  }
  if (error.status === 422 && error.code === 'COMPANY_NOT_ACTIVE') {
    return {
      message: 'Cadastre ou ative a empresa para continuar.',
      companyInactive: true,
    }
  }
  if (error.status === 403 || error.code === 'ACCESS_DENIED') {
    return {
      message: 'Você não tem permissão para acessar esta funcionalidade.',
    }
  }
  return {
    message:
      'Não foi possível salvar o item. Verifique sua conexão e tente novamente.',
    retryable: error.status === 0 || error.status >= 500,
  }
}

export function CatalogoForm({
  item = null,
  onSave,
  isPending = false,
  onCancel,
  onReload,
}) {
  const queryClient = useQueryClient()
  const categoriesQuery = useCategoriasAtivas()
  const unitEdited = useRef(false)
  const [serverError, setServerError] = useState(null)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    setFocus,
    setValue,
    control,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(itemCatalogoSchema),
    defaultValues: valoresIniciais(item),
  })
  const descricaoValue = useWatch({ control, name: 'descricao' })
  const nomeError = errors.nome
  const tipoError = errors.tipo
  const codigoError = errors.codigo
  const descricaoError = errors.descricao
  const categoriaError = errors.categoriaId
  const unidadeError = errors.unidade
  const precoError = errors.preco

  useEffect(() => {
    reset(valoresIniciais(item))
    unitEdited.current = false
  }, [item, reset])

  function changeTipo(event, onChange) {
    const nextTipo = event.target.value
    onChange(nextTipo)
    if (!item && !unitEdited.current) {
      setValue('unidade', nextTipo === 'SERVICO' ? 'H' : 'UN', {
        shouldValidate: true,
      })
    }
  }

  async function submit(values) {
    setServerError(null)
    try {
      await onSave({
        ...values,
        ...(item ? { versao: item.versao } : {}),
      })
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      setServerError(
        aplicarErrosServidor(error, setError, setFocus, queryClient),
      )
    }
  }

  const retrySubmit = handleSubmit(submit)
  const activeCategories = categoriesQuery.data ?? []
  const currentCategory = item?.categoria
  const selectedCategoryIsInactive =
    currentCategory &&
    !activeCategories.some((category) => category.id === currentCategory.id)
  const initialPriceIsOutOfRange =
    item?.preco && !precoDentroDoLimite(item.preco)

  return (
    <Form
      noValidate
      onSubmit={(event) => {
        if (isPending) {
          event.preventDefault()
          return
        }
        retrySubmit(event)
      }}
    >
      {serverError?.message && (
        <ErrorAlert
          onRetry={serverError.retryable ? retrySubmit : undefined}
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

      <Controller
        name="tipo"
        control={control}
        render={({ field }) => (
          <fieldset
            className="mb-3"
            disabled={Boolean(item) || isPending}
            aria-describedby={tipoError ? 'catalogo-tipo-error' : undefined}
          >
            <legend className="fs-6">Tipo</legend>
            <div className="d-flex flex-wrap gap-3">
              <Form.Check
                type="radio"
                id="catalogo-tipo-produto"
                label="Produto"
                value="PRODUTO"
                name={field.name}
                checked={field.value === 'PRODUTO'}
                onBlur={field.onBlur}
                onChange={(event) => changeTipo(event, field.onChange)}
                inputRef={field.ref}
                isInvalid={Boolean(tipoError)}
                aria-invalid={Boolean(tipoError)}
              />
              <Form.Check
                type="radio"
                id="catalogo-tipo-servico"
                label="Serviço"
                value="SERVICO"
                name={field.name}
                checked={field.value === 'SERVICO'}
                onBlur={field.onBlur}
                onChange={(event) => changeTipo(event, field.onChange)}
                isInvalid={Boolean(tipoError)}
                aria-invalid={Boolean(tipoError)}
              />
            </div>
            {tipoError && (
              <div
                id="catalogo-tipo-error"
                className="invalid-feedback d-block"
                role="alert"
              >
                {tipoError.message}
              </div>
            )}
          </fieldset>
        )}
      />

      <Form.Group className="mb-3" controlId="catalogo-codigo">
        <Form.Label>Código (opcional)</Form.Label>
        <Form.Control
          type="text"
          maxLength={40}
          {...register('codigo')}
          {...fieldProps(codigoError, 'catalogo-codigo')}
        />
        {codigoError && (
          <Form.Control.Feedback
            id="catalogo-codigo-error"
            type="invalid"
            role="alert"
          >
            {codigoError.message}
          </Form.Control.Feedback>
        )}
      </Form.Group>

      <Form.Group className="mb-3" controlId="catalogo-nome">
        <Form.Label>Nome</Form.Label>
        <Form.Control
          type="text"
          maxLength={150}
          {...register('nome')}
          {...fieldProps(nomeError, 'catalogo-nome')}
        />
        {nomeError && (
          <Form.Control.Feedback
            id="catalogo-nome-error"
            type="invalid"
            role="alert"
          >
            {nomeError.message}
          </Form.Control.Feedback>
        )}
      </Form.Group>

      <Form.Group className="mb-3" controlId="catalogo-descricao">
        <Form.Label>Descrição (opcional)</Form.Label>
        <Form.Control
          as="textarea"
          rows={3}
          maxLength={500}
          {...register('descricao')}
          {...fieldProps(descricaoError, 'catalogo-descricao')}
        />
        <Form.Text>{(descricaoValue ?? '').length}/500</Form.Text>
        {descricaoError && (
          <Form.Control.Feedback
            id="catalogo-descricao-error"
            type="invalid"
            role="alert"
          >
            {descricaoError.message}
          </Form.Control.Feedback>
        )}
      </Form.Group>

      <Form.Group className="mb-3" controlId="catalogo-categoria">
        <Form.Label>Categoria (opcional)</Form.Label>
        <Form.Select
          {...register('categoriaId')}
          {...fieldProps(categoriaError, 'catalogo-categoria')}
          disabled={categoriesQuery.isPending || categoriesQuery.isError}
        >
          <option value="">Sem categoria</option>
          {selectedCategoryIsInactive && (
            <option value={currentCategory.id}>
              {currentCategory.nome} (inativa)
            </option>
          )}
          {activeCategories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.nome}
            </option>
          ))}
        </Form.Select>
        {categoriesQuery.isPending && (
          <Form.Text role="status">Carregando categorias...</Form.Text>
        )}
        {categoriesQuery.isError && (
          <div className="mt-2">
            <ErrorAlert onRetry={() => categoriesQuery.refetch()}>
              Não foi possível carregar as categorias.
            </ErrorAlert>
          </div>
        )}
        {categoriaError && (
          <Form.Control.Feedback
            id="catalogo-categoria-error"
            type="invalid"
            role="alert"
          >
            {categoriaError.message}
          </Form.Control.Feedback>
        )}
      </Form.Group>

      <Form.Group className="mb-3" controlId="catalogo-unidade">
        <Form.Label>Unidade</Form.Label>
        <Controller
          name="unidade"
          control={control}
          render={({ field }) => (
            <Form.Control
              type="text"
              maxLength={6}
              value={field.value}
              onBlur={field.onBlur}
              onChange={(event) => {
                unitEdited.current = true
                field.onChange(event.target.value.toUpperCase())
              }}
              {...fieldProps(unidadeError, 'catalogo-unidade')}
            />
          )}
        />
        {unidadeError && (
          <Form.Control.Feedback
            id="catalogo-unidade-error"
            type="invalid"
            role="alert"
          >
            {unidadeError.message}
          </Form.Control.Feedback>
        )}
      </Form.Group>

      <Form.Group className="mb-3" controlId="catalogo-preco">
        <Form.Label>Preço (R$)</Form.Label>
        <Controller
          name="preco"
          control={control}
          render={({ field }) => (
            <Form.Control
              type="text"
              inputMode="decimal"
              placeholder="0,00"
              value={field.value}
              onChange={(event) => field.onChange(event.target.value)}
              onBlur={() => {
                field.onBlur()
                field.onChange(formatarPrecoParaEdicao(field.value))
              }}
              {...fieldProps(precoError, 'catalogo-preco')}
            />
          )}
        />
        {initialPriceIsOutOfRange && (
          <Form.Text className="d-block" role="status">
            O preço atual excede o limite aceito para novos valores.
          </Form.Text>
        )}
        {precoError && (
          <Form.Control.Feedback
            id="catalogo-preco-error"
            type="invalid"
            role="alert"
          >
            {precoError.message}
          </Form.Control.Feedback>
        )}
      </Form.Group>

      <div className="d-flex flex-wrap gap-2 mt-4">
        <Button
          type="submit"
          variant="primary"
          className="min-touch-target"
          disabled={
            isPending || categoriesQuery.isPending || categoriesQuery.isError
          }
        >
          {isPending
            ? 'Salvando...'
            : item
              ? 'Salvar alterações'
              : 'Cadastrar item'}
        </Button>
        {onCancel && (
          <Button
            type="button"
            variant="outline-dark"
            className="min-touch-target"
            onClick={onCancel}
            disabled={isPending}
          >
            Cancelar
          </Button>
        )}
      </div>
    </Form>
  )
}
