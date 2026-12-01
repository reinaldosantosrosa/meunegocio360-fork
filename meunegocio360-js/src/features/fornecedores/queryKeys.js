export const FORNECEDORES_QUERY_KEY = ['fornecedores']

export function chaveListaFornecedores(params) {
  return [...FORNECEDORES_QUERY_KEY, 'lista', params]
}

export function chaveFornecedor(id) {
  return [...FORNECEDORES_QUERY_KEY, 'detalhe', id]
}
