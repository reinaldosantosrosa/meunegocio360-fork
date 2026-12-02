export const CATALOGO_QUERY_KEY = ['itens-catalogo']
export const CATEGORIAS_QUERY_KEY = ['categorias']

export function chaveListaItensCatalogo(params) {
  return [...CATALOGO_QUERY_KEY, 'lista', params]
}

export function chaveItemCatalogo(id) {
  return [...CATALOGO_QUERY_KEY, 'detalhe', id]
}

export function chaveListaCategorias(params) {
  return [...CATEGORIAS_QUERY_KEY, 'lista', params]
}

export const CHAVE_CATEGORIAS_ATIVAS = [
  ...CATEGORIAS_QUERY_KEY,
  'opcoes',
  'ativas',
]
