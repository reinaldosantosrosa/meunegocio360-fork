import { useState } from 'react'
import { formatarDocumento } from '../../../shared/lib/documento.js'
import { SearchCombobox } from '../../../shared/ui/SearchCombobox.jsx'
import { useBuscaClientes } from '../hooks/useBuscaClientes.js'

const clienteKey = (cliente) => cliente.id

export function ClienteSelect({
  value,
  onChange,
  invalid = false,
  disabled = false,
  label,
  inputRef,
}) {
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const query = useBuscaClientes({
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
      onChange={(cliente) =>
        onChange(
          cliente
            ? {
                id: cliente.id,
                nome: cliente.nome,
                documento: cliente.documento,
              }
            : null,
        )
      }
      onSearchChange={setDebouncedSearch}
      onOpenChange={setIsOpen}
      options={suggestions}
      getOptionKey={clienteKey}
      renderOption={(cliente) => (
        <>
          <span className="d-block">{cliente.nome}</span>
          <small>
            {formatarDocumento(cliente.tipoPessoa, cliente.documento)}
          </small>
        </>
      )}
      label={label}
      listLabel="Sugestões de clientes ativos"
      invalid={invalid}
      disabled={disabled}
      inputRef={inputRef}
      isPending={query.isPending}
      isError={query.isError}
      onRetry={() => query.refetch()}
      minSearchMessage="Digite ao menos 2 caracteres."
      emptyMessage="Nenhum cliente encontrado."
    />
  )
}
