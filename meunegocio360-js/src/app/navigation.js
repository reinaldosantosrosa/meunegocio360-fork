import { ACCESS_PROFILES } from '../shared/lib/accessProfiles.js'

const allProfiles = Object.values(ACCESS_PROFILES)

export const navigationItems = Object.freeze([
  Object.freeze({
    label: 'Início',
    path: '/',
    profiles: allProfiles,
    end: true,
  }),
  Object.freeze({
    label: 'Clientes',
    path: '/clientes',
    profiles: [ACCESS_PROFILES.ADMIN, ACCESS_PROFILES.OPERADOR_COMERCIAL],
  }),
  Object.freeze({
    label: 'Fornecedores',
    path: '/fornecedores',
    profiles: [ACCESS_PROFILES.ADMIN, ACCESS_PROFILES.OPERADOR_FINANCEIRO],
  }),
  Object.freeze({
    label: 'Catálogo',
    path: '/catalogo',
    profiles: [ACCESS_PROFILES.ADMIN, ACCESS_PROFILES.OPERADOR_COMERCIAL],
  }),
  Object.freeze({
    label: 'Vendas',
    path: '/vendas',
    profiles: [ACCESS_PROFILES.ADMIN, ACCESS_PROFILES.OPERADOR_COMERCIAL],
  }),
  Object.freeze({
    label: 'Empresa',
    path: '/empresa',
    profiles: allProfiles,
  }),
  Object.freeze({
    label: 'Cadastrar empresa',
    path: '/empresa/cadastro',
    profiles: [ACCESS_PROFILES.ADMIN],
    showWithoutCompany: true,
  }),
])

export function getNavigationItems(profile, hasActiveCompany) {
  return navigationItems.filter(
    (item) =>
      item.profiles.includes(profile) &&
      (hasActiveCompany ? !item.showWithoutCompany : item.showWithoutCompany),
  )
}
