export const VENDAS_QUERY_KEY = ['vendas']

export function chaveListaVendas(params) {
  return [...VENDAS_QUERY_KEY, 'lista', params]
}

export function chaveVenda(id) {
  return [...VENDAS_QUERY_KEY, 'detalhe', id]
}
