import { useState } from 'react'
import { Alert } from 'react-bootstrap'
import { usePageTitle } from '../../../shared/lib/usePageTitle.js'
import { ItemCatalogoSelect } from '../components/ItemCatalogoSelect.jsx'

export default function ItemCatalogoSelectDemoPage() {
  const [item, setItem] = useState(null)
  const [product, setProduct] = useState(null)

  usePageTitle('Demonstração do seletor de catálogo')

  return (
    <div className="container app-page py-4 py-md-5">
      <section className="app-card card shadow-sm">
        <div className="card-body p-4 p-md-5">
          <h1 className="h2 mb-4">Demonstração do seletor de catálogo</h1>
          <ItemCatalogoSelect
            label="Buscar produto ou serviço"
            value={item}
            onChange={setItem}
          />
          {item && (
            <Alert variant="success" role="status" className="mt-3">
              Item selecionado: {item.nome} ({item.tipo})
            </Alert>
          )}
          <div className="mt-3">
            <ItemCatalogoSelect
              label="Buscar somente produtos"
              value={product}
              onChange={setProduct}
              tipo="PRODUTO"
            />
          </div>
        </div>
      </section>
    </div>
  )
}
