import { Form } from 'react-bootstrap'
import { mascararMoeda } from '../lib/money.js'

export function MoneyInput({
  value,
  onChange,
  label,
  id,
  invalid = false,
  errorId,
  disabled = false,
  onBlur,
  name,
  inputRef,
}) {
  return (
    <>
      <Form.Label htmlFor={id}>{label}</Form.Label>
      <Form.Control
        id={id}
        name={name}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={value ?? ''}
        disabled={disabled}
        isInvalid={invalid}
        aria-invalid={invalid}
        aria-describedby={invalid ? errorId : undefined}
        onBlur={onBlur}
        ref={inputRef}
        onChange={(event) => onChange(mascararMoeda(event.target.value))}
      />
    </>
  )
}
