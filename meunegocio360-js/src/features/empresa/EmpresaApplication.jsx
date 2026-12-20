import { lazy, Suspense } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { PERFIS } from '../../shared/lib/perfis.js'
import { usePageTitle } from '../../shared/lib/usePageTitle.js'
import { LoadingPage } from '../../shared/ui/LoadingPage.jsx'
import { ErrorAlert } from '../../shared/ui/ErrorAlert.jsx'
import { useAuth } from '../auth/index.js'
import { AppLayout } from './components/AppLayout.jsx'
import { EmpresaProvider } from './components/EmpresaProvider.jsx'
import { RequireEmpresa } from './components/RequireEmpresa.jsx'
import { RequireRole, AccessDeniedPage } from './components/RequireRole.jsx'
import { useEmpresa } from './hooks/useEmpresa.js'

const HomePage = lazy(() => import('../home/pages/HomePage.jsx'))
const EmpresaPage = lazy(() => import('./pages/EmpresaPage.jsx'))
const CadastroEmpresaPage = lazy(
  () => import('./pages/CadastroEmpresaPage.jsx'),
)
const ClientesPage = lazy(() =>
  import('../clientes/index.js').then((feature) =>
    feature.carregarPaginaClientes(),
  ),
)
const ClienteFormPage = lazy(() =>
  import('../clientes/index.js').then((feature) =>
    feature.carregarPaginaFormularioCliente(),
  ),
)
const ClienteSelectDemoPage = lazy(() =>
  import('../clientes/index.js').then((feature) =>
    feature.carregarPaginaDemonstracaoClienteSelect(),
  ),
)
const FornecedoresPage = lazy(() =>
  import('../fornecedores/index.js').then((feature) =>
    feature.carregarPaginaFornecedores(),
  ),
)
const FornecedorFormPage = lazy(() =>
  import('../fornecedores/index.js').then((feature) =>
    feature.carregarPaginaFormularioFornecedor(),
  ),
)
const FornecedorSelectDemoPage = lazy(() =>
  import('../fornecedores/index.js').then((feature) =>
    feature.carregarPaginaDemonstracaoFornecedorSelect(),
  ),
)
const VendasPage = lazy(() =>
  import('../vendas/index.js').then((feature) =>
    feature.carregarPaginaVendas(),
  ),
)
const VendaPage = lazy(() =>
  import('../vendas/index.js').then((feature) => feature.carregarPaginaVenda()),
)
const CatalogoPage = lazy(() =>
  import('../catalogo/index.js').then((feature) =>
    feature.carregarPaginaCatalogo(),
  ),
)
const CatalogoFormPage = lazy(() =>
  import('../catalogo/index.js').then((feature) =>
    feature.carregarPaginaFormularioCatalogo(),
  ),
)
const CategoriasCatalogoPage = lazy(() =>
  import('../catalogo/index.js').then((feature) =>
    feature.carregarPaginaCategoriasCatalogo(),
  ),
)
const ItemCatalogoSelectDemoPage = lazy(() =>
  import('../catalogo/index.js').then((feature) =>
    feature.carregarPaginaDemonstracaoItemCatalogo(),
  ),
)
const NotFoundPage = lazy(() => import('../../shared/ui/NotFoundPage.jsx'))

const CLIENTES_ROLES = [PERFIS.ADMIN, PERFIS.OPERADOR_COMERCIAL]
const FORNECEDORES_ROLES = [PERFIS.ADMIN, PERFIS.OPERADOR_FINANCEIRO]
const VENDAS_ROLES = [PERFIS.ADMIN, PERFIS.OPERADOR_COMERCIAL]
const CATALOGO_ROLES = [PERFIS.ADMIN, PERFIS.OPERADOR_COMERCIAL]

function EmpresaLoadErrorPage({ onRetry }) {
  usePageTitle('Empresa')

  return (
    <AppLayout>
      <div className="container app-page py-4">
        <h1 className="h2 mb-4">Não foi possível carregar a empresa</h1>
        <ErrorAlert onRetry={onRetry}>
          Não foi possível carregar os dados da empresa.
        </ErrorAlert>
      </div>
    </AppLayout>
  )
}

function CompanyResolvedRoutes() {
  const { status, atualizarConsulta } = useEmpresa()

  if (status === 'carregando') {
    return <LoadingPage message="Carregando os dados da empresa..." asMain />
  }

  if (status === 'erro') {
    return <EmpresaLoadErrorPage onRetry={() => atualizarConsulta()} />
  }

  return (
    <Suspense fallback={<LoadingPage message="Carregando..." />}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route
            path="/"
            element={
              <RequireEmpresa>
                <HomePage />
              </RequireEmpresa>
            }
          />
          <Route
            path="/empresa"
            element={
              <RequireEmpresa>
                <EmpresaPage />
              </RequireEmpresa>
            }
          />
          <Route
            path="/empresa/cadastro"
            element={
              <RequireRole roles={[PERFIS.ADMIN]}>
                <CadastroEmpresaPage />
              </RequireRole>
            }
          />
          <Route
            path="/clientes"
            element={
              <RequireEmpresa>
                <RequireRole roles={CLIENTES_ROLES}>
                  <ClientesPage />
                </RequireRole>
              </RequireEmpresa>
            }
          />
          <Route
            path="/clientes/novo"
            element={
              <RequireEmpresa>
                <RequireRole roles={CLIENTES_ROLES}>
                  <ClienteFormPage />
                </RequireRole>
              </RequireEmpresa>
            }
          />
          <Route
            path="/clientes/:id"
            element={
              <RequireEmpresa>
                <RequireRole roles={CLIENTES_ROLES}>
                  <ClienteFormPage />
                </RequireRole>
              </RequireEmpresa>
            }
          />
          {import.meta.env.DEV && (
            <Route
              path="/dev/cliente-select"
              element={
                <RequireEmpresa>
                  <RequireRole roles={CLIENTES_ROLES}>
                    <ClienteSelectDemoPage />
                  </RequireRole>
                </RequireEmpresa>
              }
            />
          )}
          <Route
            path="/fornecedores"
            element={
              <RequireEmpresa>
                <RequireRole roles={FORNECEDORES_ROLES}>
                  <FornecedoresPage />
                </RequireRole>
              </RequireEmpresa>
            }
          />
          <Route
            path="/fornecedores/novo"
            element={
              <RequireEmpresa>
                <RequireRole roles={FORNECEDORES_ROLES}>
                  <FornecedorFormPage />
                </RequireRole>
              </RequireEmpresa>
            }
          />
          <Route
            path="/fornecedores/:id"
            element={
              <RequireEmpresa>
                <RequireRole roles={FORNECEDORES_ROLES}>
                  <FornecedorFormPage />
                </RequireRole>
              </RequireEmpresa>
            }
          />
          {import.meta.env.DEV && (
            <Route
              path="/dev/fornecedor-select"
              element={
                <RequireEmpresa>
                  <RequireRole roles={FORNECEDORES_ROLES}>
                    <FornecedorSelectDemoPage />
                  </RequireRole>
                </RequireEmpresa>
              }
            />
          )}
          <Route
            path="/catalogo"
            element={
              <RequireEmpresa>
                <RequireRole roles={CATALOGO_ROLES}>
                  <CatalogoPage />
                </RequireRole>
              </RequireEmpresa>
            }
          />
          <Route
            path="/catalogo/novo"
            element={
              <RequireEmpresa>
                <RequireRole roles={CATALOGO_ROLES}>
                  <CatalogoFormPage />
                </RequireRole>
              </RequireEmpresa>
            }
          />
          <Route
            path="/catalogo/categorias"
            element={
              <RequireEmpresa>
                <RequireRole roles={CATALOGO_ROLES}>
                  <CategoriasCatalogoPage />
                </RequireRole>
              </RequireEmpresa>
            }
          />
          <Route
            path="/catalogo/:id"
            element={
              <RequireEmpresa>
                <RequireRole roles={CATALOGO_ROLES}>
                  <CatalogoFormPage />
                </RequireRole>
              </RequireEmpresa>
            }
          />
          {import.meta.env.DEV && (
            <Route
              path="/dev/item-select"
              element={
                <RequireEmpresa>
                  <RequireRole roles={CATALOGO_ROLES}>
                    <ItemCatalogoSelectDemoPage />
                  </RequireRole>
                </RequireEmpresa>
              }
            />
          )}
          <Route
            path="/vendas"
            element={
              <RequireEmpresa>
                <RequireRole roles={VENDAS_ROLES}>
                  <VendasPage />
                </RequireRole>
              </RequireEmpresa>
            }
          />
          <Route
            path="/vendas/nova"
            element={
              <RequireEmpresa>
                <RequireRole roles={VENDAS_ROLES}>
                  <VendaPage />
                </RequireRole>
              </RequireEmpresa>
            }
          />
          <Route
            path="/vendas/:id"
            element={
              <RequireEmpresa>
                <RequireRole roles={VENDAS_ROLES}>
                  <VendaPage />
                </RequireRole>
              </RequireEmpresa>
            }
          />
          <Route
            path="*"
            element={
              <RequireEmpresa>
                <NotFoundPage />
              </RequireEmpresa>
            }
          />
        </Route>
      </Routes>
    </Suspense>
  )
}

export function EmpresaApplication() {
  const { user } = useAuth()
  const location = useLocation()
  const path = location.pathname.replace(/\/+$/, '') || '/'

  if (path === '/empresa/cadastro' && user?.perfil !== PERFIS.ADMIN) {
    return (
      <AppLayout>
        <AccessDeniedPage />
      </AppLayout>
    )
  }

  return (
    <EmpresaProvider>
      <CompanyResolvedRoutes />
    </EmpresaProvider>
  )
}
