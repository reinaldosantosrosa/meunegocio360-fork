import { useEffect, useId, useRef, useState } from 'react'
import { Alert, Button, Form } from 'react-bootstrap'

const noop = () => {}
const defaultOptionLabel = (option) => option?.nome ?? ''

export function SearchCombobox({
  value,
  valueLabel = '',
  onChange,
  onSearchChange = noop,
  onOpenChange = noop,
  options = [],
  getOptionKey,
  getOptionLabel = defaultOptionLabel,
  renderOption,
  label,
  listLabel,
  invalid = false,
  disabled = false,
  inputRef,
  isPending = false,
  isError = false,
  onRetry,
  minSearchLength = 2,
  minSearchMessage,
  loadingMessage = 'Buscando…',
  emptyMessage,
  errorMessage = 'Erro ao buscar.',
}) {
  const id = useId()
  const skipValueSync = useRef(false)
  const [searchText, setSearchText] = useState(valueLabel)
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const normalizedSearch = searchText.trim()
  const searchSettled = normalizedSearch === debouncedSearch
  const visibleOptions =
    isOpen && searchSettled && debouncedSearch.length >= minSearchLength
      ? options
      : []
  const activeOptionIndex =
    activeIndex >= 0 && activeIndex < visibleOptions.length ? activeIndex : -1
  const listboxId = `${id}-listbox`
  const activeOptionId =
    activeOptionIndex >= 0 ? `${id}-option-${activeOptionIndex}` : undefined

  useEffect(() => {
    if (skipValueSync.current) {
      skipValueSync.current = false
      return
    }
    setSearchText(valueLabel)
  }, [value?.id, valueLabel])

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const nextSearch = searchText.trim()
      setDebouncedSearch(nextSearch)
      onSearchChange(nextSearch)
    }, 400)
    return () => window.clearTimeout(timeout)
  }, [onSearchChange, searchText])

  function setOpen(open) {
    setIsOpen(open)
    onOpenChange(open)
  }

  function choose(option) {
    onChange(option)
    setSearchText(getOptionLabel(option))
    setActiveIndex(-1)
    setOpen(false)
  }

  function handleKeyDown(event) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setActiveIndex((current) =>
        visibleOptions.length
          ? Math.min(current + 1, visibleOptions.length - 1)
          : -1,
      )
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      setActiveIndex(
        visibleOptions.length
          ? activeOptionIndex <= 0
            ? visibleOptions.length - 1
            : activeOptionIndex - 1
          : -1,
      )
    } else if (event.key === 'Enter' && isOpen && visibleOptions.length > 0) {
      event.preventDefault()
      choose(visibleOptions[activeOptionIndex < 0 ? 0 : activeOptionIndex])
    } else if (event.key === 'Escape') {
      setOpen(false)
      setActiveIndex(-1)
    }
  }

  return (
    <div className="position-relative">
      <Form.Label htmlFor={`${id}-input`}>{label}</Form.Label>
      <Form.Control
        id={`${id}-input`}
        type="text"
        role="combobox"
        autoComplete="off"
        value={searchText}
        disabled={disabled}
        ref={inputRef}
        isInvalid={invalid}
        aria-invalid={invalid}
        aria-autocomplete="list"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listboxId : undefined}
        aria-activedescendant={isOpen ? activeOptionId : undefined}
        onFocus={() => {
          if (searchText.trim().length >= minSearchLength) setOpen(true)
        }}
        onChange={(event) => {
          const nextText = event.target.value
          setSearchText(nextText)
          setOpen(true)
          setActiveIndex(-1)
          if (value?.id) {
            skipValueSync.current = true
            onChange(null)
          }
        }}
        onKeyDown={handleKeyDown}
        onBlur={(event) => {
          if (
            !event.currentTarget.parentElement?.contains(event.relatedTarget)
          ) {
            setOpen(false)
            setActiveIndex(-1)
          }
        }}
      />

      {isOpen && (
        <div className="position-absolute start-0 end-0 top-100 z-3 mt-1 rounded border bg-body shadow">
          {normalizedSearch.length < minSearchLength && (
            <p className="mb-0 p-2" role="status" aria-live="polite">
              {minSearchMessage}
            </p>
          )}
          {normalizedSearch.length >= minSearchLength &&
            (!searchSettled || isPending) && (
              <p className="mb-0 p-2" role="status" aria-live="polite">
                {loadingMessage}
              </p>
            )}
          {normalizedSearch.length >= minSearchLength &&
            searchSettled &&
            isError && (
              <Alert variant="danger" className="m-2" role="alert">
                <span>{errorMessage}</span>{' '}
                <Button
                  type="button"
                  variant="link"
                  className="p-0 min-touch-target"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={onRetry}
                >
                  Tentar novamente
                </Button>
              </Alert>
            )}
          {normalizedSearch.length >= minSearchLength &&
            searchSettled &&
            !isPending &&
            !isError &&
            options.length === 0 && (
              <p className="mb-0 p-2" role="status" aria-live="polite">
                {emptyMessage}
              </p>
            )}
          <ul
            id={listboxId}
            role="listbox"
            aria-label={listLabel}
            className="list-group list-group-flush"
          >
            {visibleOptions.map((option, index) => (
              <li
                key={getOptionKey(option)}
                id={`${id}-option-${index}`}
                role="option"
                aria-selected={value?.id === getOptionKey(option)}
                className={`list-group-item list-group-item-action ${
                  index === activeOptionIndex ? 'active' : ''
                }`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(option)}
              >
                {renderOption(option)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
