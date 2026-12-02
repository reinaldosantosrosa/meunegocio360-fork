function normalizarEntradaMonetaria(value) {
  const raw = String(value ?? '')
    .replace(/R\$/gi, '')
    .trim()
  if (!raw) return null

  const negative = raw.startsWith('-')
  const unsigned = raw.replace(/^[+-]/, '').replace(/\s/g, '')
  if (!/^[\d.,]+$/.test(unsigned)) return null

  let integerPart
  let decimalPart = ''
  const commaIndex = unsigned.lastIndexOf(',')

  if (commaIndex >= 0) {
    if (unsigned.indexOf(',') !== commaIndex) return null
    integerPart = removerAgrupadores(unsigned.slice(0, commaIndex))
    decimalPart = unsigned.slice(commaIndex + 1)
    if (
      integerPart === null ||
      decimalPart.length > 2 ||
      !/^\d*$/.test(decimalPart)
    ) {
      return null
    }
  } else if (unsigned.includes('.')) {
    const parts = unsigned.split('.')
    const hasGrouping =
      parts.length > 1 &&
      /^\d{1,3}$/.test(parts[0]) &&
      parts.slice(1).every((part) => /^\d{3}$/.test(part))
    if (hasGrouping) {
      integerPart = parts.join('')
    } else if (parts.length === 2 && /^\d{1,2}$/.test(parts[1])) {
      integerPart = parts[0]
      decimalPart = parts[1]
    } else {
      return null
    }
  } else {
    integerPart = unsigned
  }

  if (!/^\d*$/.test(integerPart) || (!integerPart && !decimalPart)) return null
  const integer = integerPart.replace(/^0+(?=\d)/, '') || '0'
  const cents = decimalPart.padEnd(2, '0')
  return `${negative ? '-' : ''}${integer}.${cents}`
}

function removerAgrupadores(value) {
  if (!value.includes('.')) return /^\d*$/.test(value) ? value : null
  const parts = value.split('.')
  if (
    !/^\d{1,3}$/.test(parts[0]) ||
    !parts.slice(1).every((part) => /^\d{3}$/.test(part))
  ) {
    return null
  }
  return parts.join('')
}

function dividirPreco(value) {
  const decimal = normalizarEntradaMonetaria(value)
  if (!decimal) return null

  const negative = decimal.startsWith('-')
  const [integer, cents] = decimal.replace(/^-/, '').split('.')
  return { decimal, negative, integer, cents }
}

function agruparInteiro(integer) {
  return integer.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

export function converterPrecoBRLParaDecimal(value) {
  return normalizarEntradaMonetaria(value)
}

export function formatarPrecoParaEdicao(value) {
  const price = dividirPreco(value)
  if (!price) return String(value ?? '')
  return `${price.negative ? '-' : ''}${agruparInteiro(price.integer)},${price.cents}`
}

export function formatarPrecoBRL(value) {
  const price = dividirPreco(value)
  if (!price) return '—'
  return `R$ ${price.negative ? '-' : ''}${agruparInteiro(price.integer)},${price.cents}`
}

export function precoDentroDoLimite(value) {
  const price = dividirPreco(value)
  if (!price || price.negative) return false
  if (price.integer.length < 10) return true
  if (price.integer.length > 10) return false
  return price.integer <= '9999999999'
}
