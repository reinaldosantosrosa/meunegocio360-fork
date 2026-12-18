import { useQuery } from '@tanstack/react-query'
import {
  listarCategorias,
  listarTodasCategoriasAtivas,
} from '../api/catalogoApi.js'
import { CHAVE_CATEGORIAS_ATIVAS, chaveListaCategorias } from '../queryKeys.js'

export function useCategorias({
  q = '',
  situacao = 'ATIVO',
  page = 0,
  size = 20,
  sort = 'nome',
}) {
  const params = { q, situacao, page, size, sort }
  return useQuery({
    queryKey: chaveListaCategorias(params),
    queryFn: () => listarCategorias(params),
  })
}

export function useCategoriasAtivas() {
  return useQuery({
    queryKey: CHAVE_CATEGORIAS_ATIVAS,
    queryFn: listarTodasCategoriasAtivas,
  })
}
