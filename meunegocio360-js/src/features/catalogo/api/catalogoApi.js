import { apiRequest } from '../../../shared/lib/http.js'

export function listarItensCatalogo({
  q = '',
  tipo = '',
  situacao = 'ATIVO',
  page = 0,
  size = 10,
}) {
  const params = new URLSearchParams({
    q,
    situacao,
    page: String(page),
    size: String(size),
  })
  if (tipo) params.set('tipo', tipo)
  return apiRequest(`/itens-catalogo?${params}`)
}
