import { useQuery } from '@tanstack/react-query'
import { listarItensCatalogo } from '../api/catalogoApi.js'
import { chaveListaItensCatalogo } from '../queryKeys.js'

export function useBuscaItensCatalogo({
  q = '',
  tipo = '',
  categoriaId = '',
  situacao = 'ATIVO',
  page = 0,
  size = 20,
  sort = 'nome',
  enabled = true,
}) {
  const params = { q, tipo, categoriaId, situacao, page, size, sort }
  return useQuery({
    queryKey: chaveListaItensCatalogo(params),
    queryFn: () => listarItensCatalogo(params),
    enabled,
  })
}
