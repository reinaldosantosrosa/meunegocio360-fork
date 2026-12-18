import { useState } from 'react'
import { formatarMoeda } from '../../../shared/lib/money.js'
import { SearchCombobox } from '../../../shared/ui/SearchCombobox.jsx'
import { useBuscaItensCatalogo } from '../hooks/useBuscaItensCatalogo.js'

export function ItemCatalogoSelect({
  value,
  onChange,
  tipo,
  invalid = false,
  disabled = false,
  inputRef,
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

  return (
    <SearchCombobox
      value={value}
      valueLabel={value?.nome ?? ''}
      getOptionLabel={(item) => item?.nome ?? ''}
      onChange={(item) =>
        onChange(
          item
            ? {
                id: item.id,
                nome: item.nome,
                codigo: item.codigo,
                tipo: item.tipo,
                unidade: item.unidade,
                preco: item.preco,
              }
            : null,
        )
      }
      onSearchChange={setDebouncedSearch}
      onOpenChange={setIsOpen}
      options={query.data?.content ?? []}
      getOptionKey={(item) => item.id}
      renderOption={(item) => (
        <>
          <span className="d-block">{item.nome}</span>
          <small className="d-block">
            {item.codigo || 'Sem código'} ·{' '}
            {item.tipo === 'PRODUTO' ? 'Produto' : 'Serviço'} ·{' '}
            {formatarMoeda(item.preco)}
          </small>
        </>
      )}
      label={label}
      listLabel="Sugestões de itens ativos"
      invalid={invalid}
      disabled={disabled}
      inputRef={inputRef}
      isPending={query.isPending}
      isError={query.isError}
      onRetry={() => query.refetch()}
      minSearchMessage="Digite ao menos 2 caracteres."
      emptyMessage="Nenhum item encontrado."
    />
  )
}
