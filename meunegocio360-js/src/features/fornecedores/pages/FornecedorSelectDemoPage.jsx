import { useState } from 'react'
import { FornecedorSelect } from '../components/FornecedorSelect.jsx'

export default function FornecedorSelectDemoPage() {
  const [fornecedor, setFornecedor] = useState(null)

  return (
    <main className="container app-page py-4 py-md-5">
      <section className="app-card card shadow-sm">
        <div className="card-body p-4 p-md-5">
          <h1 className="h2 mb-4">Demonstração do seletor de fornecedores</h1>
          <FornecedorSelect
            label="Fornecedor"
            value={fornecedor}
            onChange={setFornecedor}
          />
          {fornecedor && (
            <p className="mt-3" role="status">
              Fornecedor selecionado: {fornecedor.nome}
            </p>
          )}
        </div>
      </section>
    </main>
  )
}
