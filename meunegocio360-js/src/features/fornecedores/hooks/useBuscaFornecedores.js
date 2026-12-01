import { useQuery } from '@tanstack/react-query'
import { listarFornecedores } from '../api/fornecedoresApi.js'
import { chaveListaFornecedores } from '../queryKeys.js'

export function useBuscaFornecedores({
  q = '',
  situacao = 'ATIVO',
  page = 0,
  size = 20,
  sort = 'nome',
  enabled = true,
}) {
  const params = { q, situacao, page, size, sort }
  return useQuery({
    queryKey: chaveListaFornecedores(params),
    queryFn: () => listarFornecedores(params),
    enabled,
  })
}
