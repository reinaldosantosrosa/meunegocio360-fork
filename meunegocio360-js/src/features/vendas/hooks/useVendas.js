import { useQuery } from '@tanstack/react-query'
import { listarVendas, obterVenda } from '../api/vendasApi.js'
import { chaveListaVendas, chaveVenda } from '../queryKeys.js'

export function useBuscaVendas(params) {
  return useQuery({
    queryKey: chaveListaVendas(params),
    queryFn: () => listarVendas(params),
  })
}

export function useVenda(id, enabled = true) {
  return useQuery({
    queryKey: chaveVenda(id),
    queryFn: () => obterVenda(id),
    enabled,
    retry: false,
  })
}
