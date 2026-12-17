import { useState } from 'react'
import { formatarPrecoBRL } from '../../../shared/lib/preco.js'
import { SearchCombobox } from '../../../shared/ui/SearchCombobox.jsx'
import { useBuscaItensCatalogo } from '../hooks/useBuscaItensCatalogo.js'

const itemKey = (item) => item.id
const itemLabel = (item) => item?.nome ?? ''

export function ItemCatalogoSelect({
  value,
  onChange,
  tipo,
  invalid = false,
  disabled = false,
  label = 'Item do catálogo',
}) {
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const query = useBuscaItensCatalogo({
    q: debouncedSearch,
    tipo: tipo ?? '',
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
      getOptionLabel={itemLabel}
      onChange={(item) =>
        onChange(
          item
            ? {
                id: item.id,
                nome: item.nome,
                codigo: item.codigo,
                tipo: item.tipo,
                preco: item.preco,
              }
            : null,
        )
      }
      onSearchChange={setDebouncedSearch}
      onOpenChange={setIsOpen}
      options={suggestions}
      getOptionKey={itemKey}
      renderOption={(item) => (
        <>
          <span className="d-block">{item.nome}</span>
          <small className="d-block">
            {item.codigo || 'Sem código'} ·{' '}
            {item.tipo === 'PRODUTO' ? 'Produto' : 'Serviço'} ·{' '}
            {formatarPrecoBRL(item.preco)}
          </small>
        </>
      )}
      label={label}
      listLabel="Sugestões de itens ativos"
      invalid={invalid}
      disabled={disabled}
      isPending={query.isPending}
      isError={query.isError}
      onRetry={() => query.refetch()}
      minSearchMessage="Digite ao menos 2 caracteres."
      emptyMessage="Nenhum item encontrado."
    />
  )
}
