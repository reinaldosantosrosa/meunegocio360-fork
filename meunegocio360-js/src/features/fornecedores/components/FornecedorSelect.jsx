import { useState } from 'react'
import { formatarDocumento } from '../../../shared/lib/documento.js'
import { SearchCombobox } from '../../../shared/ui/SearchCombobox.jsx'
import { useBuscaFornecedores } from '../hooks/useBuscaFornecedores.js'

const fornecedorKey = (fornecedor) => fornecedor.id
const fornecedorLabel = (fornecedor) => fornecedor?.nome ?? ''

export function FornecedorSelect({
  value,
  onChange,
  invalid = false,
  disabled = false,
  label,
}) {
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const query = useBuscaFornecedores({
    q: debouncedSearch,
    situacao: 'ATIVO',
    page: 0,
    size: 10,
    enabled: isOpen && debouncedSearch.length >= 2,
  })
  const suggestions = query.data?.content ?? []

  return (
    <SearchCombobox
      value={value}
      valueLabel={value?.nome ?? ''}
      getOptionLabel={fornecedorLabel}
      onChange={(fornecedor) =>
        onChange(
          fornecedor
            ? {
                id: fornecedor.id,
                nome: fornecedor.nome,
                documento: fornecedor.documento,
              }
            : null,
        )
      }
      onSearchChange={setDebouncedSearch}
      onOpenChange={setIsOpen}
      options={suggestions}
      getOptionKey={fornecedorKey}
      renderOption={(fornecedor) => (
        <>
          <span className="d-block">{fornecedor.nome}</span>
          <small>
            {formatarDocumento(fornecedor.tipoPessoa, fornecedor.documento)}
          </small>
        </>
      )}
      label={label}
      listLabel="Sugestões de fornecedores ativos"
      invalid={invalid}
      disabled={disabled}
      isPending={query.isPending}
      isError={query.isError}
      onRetry={() => query.refetch()}
      minSearchMessage="Digite ao menos 2 caracteres."
      emptyMessage="Nenhum fornecedor encontrado."
    />
  )
}
