export { FornecedorSelect } from './components/FornecedorSelect.jsx'

export function carregarPaginaFornecedores() {
  return import('./pages/FornecedoresPage.jsx')
}

export function carregarPaginaFormularioFornecedor() {
  return import('./pages/FornecedorFormPage.jsx')
}

export function carregarPaginaDemonstracaoFornecedorSelect() {
  return import('./pages/FornecedorSelectDemoPage.jsx')
}
