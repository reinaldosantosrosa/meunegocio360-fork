import { useContext, useEffect, useRef, useState } from 'react'
import { Button, Container, Dropdown, Nav, Navbar } from 'react-bootstrap'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import brandLogo from '../../../assets/logo_meunegocio360_v1_branca.png'
import { getNavigationItems } from '../../../app/navigation.js'
import {
  ACCESS_PROFILES,
  ACCESS_PROFILE_LABELS,
} from '../../../shared/lib/accessProfiles.js'
import { AppFooter } from '../../../shared/ui/AppFooter.jsx'
import { useAuth } from '../../auth/index.js'
import { EmpresaContext } from '../context/EmpresaContext.js'

function MenuIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      focusable="false"
    >
      <path
        d="M4 6h16M4 12h16M4 18h16"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2"
      />
    </svg>
  )
}

function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      focusable="false"
    >
      <circle
        cx="10.8"
        cy="10.8"
        r="6.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="m16 16 4 4"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2"
      />
    </svg>
  )
}

function SignOutButton({ isSigningOut, onSignOut, className = '' }) {
  return (
    <Button
      type="button"
      variant="outline-dark"
      className={`min-touch-target ${className}`.trim()}
      onClick={onSignOut}
      disabled={isSigningOut}
    >
      {isSigningOut ? 'Saindo...' : 'Sair'}
    </Button>
  )
}

function NavigationLinks({ items, onNavigate }) {
  return items.map((item) => (
    <Nav.Link
      as={NavLink}
      to={item.path}
      end={item.end}
      key={item.path}
      onClick={onNavigate}
    >
      {item.label}
    </Nav.Link>
  ))
}

export function AppLayout({ children }) {
  const empresaState = useContext(EmpresaContext)
  const empresa = empresaState?.empresa
  const empresaStatus = empresaState?.status || 'erro'
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [expanded, setExpanded] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const toggleRef = useRef(null)
  const collapseRef = useRef(null)
  const mainRef = useRef(null)
  const brandRef = useRef(null)
  const previousPathRef = useRef(location.pathname)
  const hasActiveCompany = empresaStatus === 'ativa'
  const accountName = user?.nome || user?.email || 'Usuário'
  const firstName = accountName.trim().split(/\s+/)[0]
  const profileLabel = ACCESS_PROFILE_LABELS[user?.perfil] || 'Usuário'
  const companyName =
    empresa?.nomeFantasia ||
    empresa?.razaoSocial ||
    (empresaStatus === 'ausente' ? 'Sem empresa ativa' : 'Não disponível')
  const visibleItems =
    empresaStatus === 'ativa'
      ? getNavigationItems(user?.perfil, true)
      : empresaStatus === 'ausente'
        ? getNavigationItems(user?.perfil, false)
        : []
  const brandPath =
    empresaStatus === 'ausente' && user?.perfil === ACCESS_PROFILES.ADMIN
      ? '/empresa/cadastro'
      : '/'

  useEffect(() => {
    if (previousPathRef.current === location.pathname) return

    previousPathRef.current = location.pathname
    setExpanded(false)
    mainRef.current?.focus()

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    })
  }, [location.pathname])

  useEffect(() => {
    if (!expanded) return undefined

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setExpanded(false)
        toggleRef.current?.focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [expanded])

  useEffect(() => {
    if (!expanded) return undefined

    function handlePointerDown(event) {
      const target = event.target
      if (
        target instanceof Node &&
        !collapseRef.current?.contains(target) &&
        !toggleRef.current?.contains(target)
      ) {
        setExpanded(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [expanded])

  useEffect(() => {
    function closeAtDesktopWidth() {
      if (window.innerWidth >= 992) setExpanded(false)
    }

    window.addEventListener('resize', closeAtDesktopWidth)
    return () => window.removeEventListener('resize', closeAtDesktopWidth)
  }, [])

  async function handleSignOut() {
    if (isSigningOut) return
    setIsSigningOut(true)
    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch {
      navigate('/login', { replace: true, state: { logoutError: true } })
    } finally {
      setIsSigningOut(false)
    }
  }

  return (
    <div className="app-shell">
      <a
        className="visually-hidden-focusable app-skip-link"
        href="#conteudo-principal"
        onClick={(event) => {
          event.preventDefault()
          mainRef.current?.focus()
        }}
      >
        Ir para o conteúdo principal
      </a>

      <header>
        <Navbar
          as="nav"
          aria-label="Navegação principal"
          expand="lg"
          expanded={expanded}
          onToggle={setExpanded}
          className="app-navbar"
        >
          <Container fluid className="px-3 px-lg-4">
            <div className="app-navbar-head">
              <Navbar.Toggle
                ref={toggleRef}
                aria-controls="app-navigation"
                aria-expanded={expanded}
                label={
                  expanded
                    ? 'Fechar menu de navegação'
                    : 'Abrir menu de navegação'
                }
              >
                <MenuIcon />
              </Navbar.Toggle>
              <Navbar.Brand
                as={Link}
                to={brandPath}
                ref={brandRef}
                className="app-navbar-brand"
                aria-label={
                  brandPath === '/'
                    ? 'MeuNegocio360 — início'
                    : 'MeuNegocio360 — cadastrar empresa'
                }
              >
                <img src={brandLogo} alt="" width="2752" height="1536" />
              </Navbar.Brand>
              <span className="app-navbar-search" aria-hidden="true">
                <SearchIcon />
              </span>
            </div>

            <Navbar.Collapse id="app-navigation" ref={collapseRef}>
              <Nav className="app-navbar-links">
                <NavigationLinks
                  items={visibleItems}
                  onNavigate={() => setExpanded(false)}
                />
              </Nav>

              <div className="app-navbar-meta d-none d-lg-flex">
                {hasActiveCompany && (
                  <span className="app-navbar-company" title={companyName}>
                    {companyName}
                  </span>
                )}
                <Dropdown align="end">
                  <Dropdown.Toggle
                    variant="link"
                    className="app-account-toggle"
                    aria-label={`Menu da conta de ${accountName}`}
                  >
                    {firstName}
                  </Dropdown.Toggle>
                  <Dropdown.Menu className="app-account-menu">
                    <Dropdown.Header>{accountName}</Dropdown.Header>
                    <span className="dropdown-item-text">{profileLabel}</span>
                    <span className="dropdown-item-text">{companyName}</span>
                    <Dropdown.Divider />
                    <div className="px-3 py-2">
                      <SignOutButton
                        isSigningOut={isSigningOut}
                        onSignOut={handleSignOut}
                        className="w-100"
                      />
                    </div>
                  </Dropdown.Menu>
                </Dropdown>
              </div>

              <div className="app-mobile-account d-lg-none">
                <span className="app-mobile-account-company">
                  {companyName}
                </span>
                <span>{accountName}</span>
                <span>{profileLabel}</span>
                <SignOutButton
                  isSigningOut={isSigningOut}
                  onSignOut={handleSignOut}
                  className="w-100"
                />
              </div>
            </Navbar.Collapse>
          </Container>
        </Navbar>
      </header>

      <main
        id="conteudo-principal"
        ref={mainRef}
        className="app-main flex-grow-1"
        tabIndex="-1"
      >
        {children ?? <Outlet />}
      </main>
      <AppFooter brandRef={brandRef} />
    </div>
  )
}
