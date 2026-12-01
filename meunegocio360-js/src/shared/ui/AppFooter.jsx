import { Button, Container } from 'react-bootstrap'

export function AppFooter({ brandRef }) {
  function handleBackToTop() {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    })
    brandRef?.current?.focus()
  }

  return (
    <footer className="app-footer bg-footer py-3">
      <Container>
        <div className="row align-items-center gy-3 text-center text-md-start">
          <div className="col-12 col-md">
            <strong>MeuNegocio360</strong>
            <p className="mb-0">Gestão simples para o seu negócio.</p>
          </div>
          <div className="col-12 col-md-auto d-flex flex-column flex-md-row align-items-center gap-2 gap-md-3">
            <span>© {new Date().getFullYear()} MeuNegocio360</span>
            <Button
              type="button"
              variant="link"
              className="app-footer-top-link"
              onClick={handleBackToTop}
            >
              Voltar ao topo
            </Button>
          </div>
        </div>
      </Container>
    </footer>
  )
}
