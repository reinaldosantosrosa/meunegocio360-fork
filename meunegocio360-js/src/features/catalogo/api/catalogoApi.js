import { apiRequest } from '../../../shared/lib/http.js'

export function listarItensCatalogo({
  q = '',
  tipo = '',
  categoriaId = '',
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
  if (tipo) params.set('tipo', tipo)
  if (categoriaId) params.set('categoriaId', categoriaId)
  return apiRequest(`/itens-catalogo?${params}`)
}

export function obterItemCatalogo(id) {
  return apiRequest(`/itens-catalogo/${encodeURIComponent(id)}`)
}

export function cadastrarItemCatalogo(dados) {
  return apiRequest('/itens-catalogo', {
    method: 'POST',
    body: dados,
  })
}

export function atualizarItemCatalogo(id, dados) {
  return apiRequest(`/itens-catalogo/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: dados,
  })
}

export function alterarSituacaoItemCatalogo(id, ativo, versao) {
  return apiRequest(`/itens-catalogo/${encodeURIComponent(id)}/situacao`, {
    method: 'PATCH',
    body: { ativo, versao },
  })
}

export function excluirItemCatalogo(id) {
  return apiRequest(`/itens-catalogo/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export function listarCategorias({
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
  return apiRequest(`/categorias?${params}`)
}

export function cadastrarCategoria(dados) {
  return apiRequest('/categorias', {
    method: 'POST',
    body: dados,
  })
}

export function atualizarCategoria(id, dados) {
  return apiRequest(`/categorias/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: dados,
  })
}

export function alterarSituacaoCategoria(id, ativo, versao) {
  return apiRequest(`/categorias/${encodeURIComponent(id)}/situacao`, {
    method: 'PATCH',
    body: { ativo, versao },
  })
}

export function excluirCategoria(id) {
  return apiRequest(`/categorias/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function listarTodasCategoriasAtivas() {
  const size = 100
  const firstPage = await listarCategorias({
    situacao: 'ATIVO',
    page: 0,
    size,
  })
  const categories = [...firstPage.content]

  for (let page = 1; page < firstPage.totalPages; page += 1) {
    const result = await listarCategorias({
      situacao: 'ATIVO',
      page,
      size,
    })
    categories.push(...result.content)
  }

  return categories
}
