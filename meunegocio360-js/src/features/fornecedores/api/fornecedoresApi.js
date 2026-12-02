import { apiRequest } from '../../../shared/lib/http.js'

export function listarFornecedores({
  q = '',
  situacao = 'ATIVO',
  page = 0,
  size = 20,
  sort = 'nome',
}) {
  const params = new URLSearchParams({
    q,
    situacao,
    page: String(page),
    size: String(size),
    sort,
  })
  return apiRequest(`/fornecedores?${params}`)
}

export function obterFornecedor(id) {
  return apiRequest(`/fornecedores/${encodeURIComponent(id)}`)
}

export function cadastrarFornecedor(dados) {
  return apiRequest('/fornecedores', {
    method: 'POST',
    body: dados,
  })
}

export function atualizarFornecedor(id, dados) {
  return apiRequest(`/fornecedores/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: dados,
  })
}

export function alterarSituacaoFornecedor(id, ativo, versao) {
  return apiRequest(`/fornecedores/${encodeURIComponent(id)}/situacao`, {
    method: 'PATCH',
    body: { ativo, versao },
  })
}

export function excluirFornecedor(id) {
  return apiRequest(`/fornecedores/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}
