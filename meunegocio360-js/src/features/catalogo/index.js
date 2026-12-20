export { ItemCatalogoSelect } from './components/ItemCatalogoSelect.jsx'

export function carregarPaginaCatalogo() {
  return import('./pages/CatalogoPage.jsx')
}

export function carregarPaginaFormularioCatalogo() {
  return import('./pages/CatalogoFormPage.jsx')
}

export function carregarPaginaCategoriasCatalogo() {
  return import('./pages/CategoriasPage.jsx')
}

export function carregarPaginaDemonstracaoItemCatalogo() {
  return import('./pages/ItemCatalogoSelectDemoPage.jsx')
}
