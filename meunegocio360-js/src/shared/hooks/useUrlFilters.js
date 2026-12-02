import { useCallback } from 'react'
import { useSearchParams } from 'react-router'

const SITUACOES_VALIDAS = new Set(['ATIVO', 'INATIVO', 'TODOS'])
const EMPTY_EXTRA_FILTERS = Object.freeze({})

function valorValido(value, validValues) {
  return !validValues || validValues.has(value)
}

function lerPagina(value) {
  const page = Number(value)
  return Number.isSafeInteger(page) && page >= 0 ? page : 0
}

export function useUrlFilters(options) {
  const extraFilters = options?.extraFilters ?? EMPTY_EXTRA_FILTERS
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') ?? ''
  const situacaoParam = searchParams.get('situacao')
  const situacao = SITUACOES_VALIDAS.has(situacaoParam)
    ? situacaoParam
    : 'ATIVO'
  const page = lerPagina(searchParams.get('page'))
  const extraValues = Object.fromEntries(
    Object.entries(extraFilters).map(([name, config]) => {
      const value = searchParams.get(name)
      const validValues = config.validValues
        ? new Set(config.validValues)
        : null
      return [
        name,
        valorValido(value, validValues)
          ? (value ?? config.defaultValue ?? '')
          : (config.defaultValue ?? ''),
      ]
    }),
  )

  const setFilters = useCallback(
    (updates) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)
          const currentSituation = current.get('situacao')
          const knownFilters = {
            q: updates.q ?? current.get('q') ?? '',
            situacao:
              updates.situacao ??
              (SITUACOES_VALIDAS.has(currentSituation)
                ? currentSituation
                : 'ATIVO'),
            page: String(updates.page ?? lerPagina(current.get('page'))),
          }
          for (const [name, config] of Object.entries(extraFilters)) {
            const value = updates[name] ?? current.get(name)
            const validValues = config.validValues
              ? new Set(config.validValues)
              : null
            knownFilters[name] = valorValido(value, validValues)
              ? (value ?? config.defaultValue ?? '')
              : (config.defaultValue ?? '')
          }
          for (const [name, value] of Object.entries(knownFilters)) {
            next.set(name, value)
          }
          return next
        },
        { replace: true },
      )
    },
    [extraFilters, setSearchParams],
  )

  const clearFilters = useCallback(() => {
    setFilters({
      q: '',
      situacao: 'ATIVO',
      page: 0,
      ...Object.fromEntries(
        Object.entries(extraFilters).map(([name, config]) => [
          name,
          config.defaultValue ?? '',
        ]),
      ),
    })
  }, [extraFilters, setFilters])

  return { q, situacao, page, ...extraValues, setFilters, clearFilters }
}
