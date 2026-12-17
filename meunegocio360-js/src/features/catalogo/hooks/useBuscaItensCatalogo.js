import { useQuery } from '@tanstack/react-query'
import { listarItensCatalogo } from '../api/catalogoApi.js'

const ITENS_CATALOGO_QUERY_KEY = ['itens-catalogo']

export function useBuscaItensCatalogo({
  q = '',
  tipo = '',
  situacao = 'ATIVO',
  page = 0,
  size = 10,
  enabled = true,
}) {
  return useQuery({
    queryKey: [...ITENS_CATALOGO_QUERY_KEY, { q, tipo, situacao, page, size }],
    queryFn: () => listarItensCatalogo({ q, tipo, situacao, page, size }),
    enabled,
  })
}
