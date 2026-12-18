import { apiRequest } from '../../../shared/lib/http.js'

export function listarVendas({
  q = '',
  status = 'TODAS',
  clienteId = '',
  de = '',
  ate = '',
  page = 0,
  size = 20,
  sort = 'dataVenda,desc',
}) {
  const params = new URLSearchParams({
    q,
    status,
    page: String(page),
    size: String(size),
    sort,
  })
  if (clienteId) params.set('clienteId', clienteId)
  if (de) params.set('de', de)
  if (ate) params.set('ate', ate)
  return apiRequest(`/vendas?${params}`)
}

export function obterVenda(id) {
  return apiRequest(`/vendas/${encodeURIComponent(id)}`)
}

export function cadastrarRascunho(dados) {
  return apiRequest('/vendas', { method: 'POST', body: dados })
}

export function atualizarRascunho(id, dados) {
  return apiRequest(`/vendas/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: dados,
  })
}

export function excluirRascunho(id) {
  return apiRequest(`/vendas/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export function confirmarVenda(id, dados) {
  return apiRequest(`/vendas/${encodeURIComponent(id)}/confirmacao`, {
    method: 'POST',
    body: dados,
  })
}

export function cancelarVenda(id, dados) {
  return apiRequest(`/vendas/${encodeURIComponent(id)}/cancelamento`, {
    method: 'POST',
    body: dados,
  })
}
