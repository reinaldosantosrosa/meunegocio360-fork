function separarSinal(value) {
  const raw = String(value ?? '').trim()
  const negative = raw.startsWith('-')
  return {
    negative,
    unsigned: raw.replace(/^[+-]/, '').replace(/R\$/gi, '').replace(/\s/g, ''),
  }
}

function agruparInteiro(integer) {
  return integer.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

export function moedaParaCentavos(value) {
  const { negative, unsigned } = separarSinal(value)
  if (!unsigned || !/^[\d.,]+$/.test(unsigned)) return null

  let integer
  let fraction = ''
  const commaIndex = unsigned.lastIndexOf(',')

  if (commaIndex >= 0) {
    const integerPart = unsigned.slice(0, commaIndex)
    fraction = unsigned.slice(commaIndex + 1)
    if (
      unsigned.indexOf(',') !== commaIndex ||
      fraction.length > 2 ||
      !/^\d*$/.test(fraction)
    ) {
      return null
    }
    if (integerPart.includes('.')) {
      const groups = integerPart.split('.')
      if (
        !/^\d{1,3}$/.test(groups[0]) ||
        !groups.slice(1).every((part) => /^\d{3}$/.test(part))
      ) {
        return null
      }
      integer = groups.join('')
    } else {
      integer = integerPart
    }
  } else if (unsigned.includes('.')) {
    const groups = unsigned.split('.')
    const grouped =
      groups.length > 1 &&
      /^\d{1,3}$/.test(groups[0]) &&
      groups.slice(1).every((part) => /^\d{3}$/.test(part))

    if (grouped) {
      integer = groups.join('')
    } else if (groups.length === 2 && /^\d{1,2}$/.test(groups[1])) {
      integer = groups[0]
      fraction = groups[1]
    } else {
      return null
    }
  } else {
    integer = unsigned
  }

  if (!/^\d+$/.test(integer)) return null
  const cents = BigInt(integer) * 100n + BigInt(fraction.padEnd(2, '0') || '0')
  return negative ? -cents : cents
}

export function quantidadeParaMilesimos(value) {
  const raw = String(value ?? '')
    .trim()
    .replace(',', '.')
  if (!raw || !/^\d*(?:\.\d{0,3})?$/.test(raw) || raw === '.') return null
  const [integer = '0', fraction = ''] = raw.split('.')
  if (!integer && !fraction) return null
  return BigInt(integer || '0') * 1000n + BigInt(fraction.padEnd(3, '0') || '0')
}

export function decimalParaCentavos(value) {
  const cents = moedaParaCentavos(value)
  if (cents === null || cents < 0n) return null
  return cents
}

export function centavosParaDecimal(value) {
  const cents = BigInt(value)
  const negative = cents < 0n
  const absolute = negative ? -cents : cents
  const integer = absolute / 100n
  const fraction = String(absolute % 100n).padStart(2, '0')
  return `${negative ? '-' : ''}${integer}.${fraction}`
}

export function calcularTotalItemCentavos(quantidade, precoCentavos) {
  const quantity = BigInt(quantidade)
  const price = BigInt(precoCentavos)
  const product = quantity * price
  return (product + 500n) / 1000n
}

export function formatarCentavos(value, includeCurrency = true) {
  if (value === null || value === undefined) return '—'
  const cents = BigInt(value)
  const negative = cents < 0n
  const absolute = negative ? -cents : cents
  const integer = agruparInteiro(String(absolute / 100n))
  const fraction = String(absolute % 100n).padStart(2, '0')
  const amount = `${negative ? '-' : ''}${integer},${fraction}`
  return includeCurrency ? `R$ ${amount}` : amount
}

export function formatarMoeda(value) {
  const cents = moedaParaCentavos(value)
  return cents === null ? '—' : formatarCentavos(cents)
}

export function formatarMoedaParaEdicao(value) {
  const cents = moedaParaCentavos(value)
  return cents === null ? String(value ?? '') : formatarCentavos(cents, false)
}

export function mascararMoeda(value) {
  const raw = String(value ?? '')
    .replace(/R\$/gi, '')
    .trim()
  const negative = raw.startsWith('-')
  const unsigned = raw.replace(/^[+-]/, '').replace(/[^\d.,]/g, '')
  if (!unsigned) return negative ? '-' : ''

  const commaIndex = unsigned.lastIndexOf(',')
  let integer
  if (commaIndex >= 0) {
    integer = unsigned.slice(0, commaIndex).replace(/\D/g, '')
    const fraction = unsigned
      .slice(commaIndex + 1)
      .replace(/\D/g, '')
      .slice(0, 2)
    return `${negative ? '-' : ''}${integer ? agruparInteiro(integer) : '0'},${fraction}`
  }

  if (unsigned.includes('.')) {
    const groups = unsigned.split('.')
    const grouped =
      groups.length > 1 &&
      /^\d{1,3}$/.test(groups[0]) &&
      groups.slice(1).every((part) => /^\d{3}$/.test(part))
    if (!grouped && groups.length === 2 && groups[1].length <= 2) {
      integer = groups[0].replace(/\D/g, '')
      const fraction = groups[1].replace(/\D/g, '')
      return `${negative ? '-' : ''}${integer || '0'},${fraction}`
    }
  }

  integer = unsigned.replace(/\D/g, '')
  return `${negative ? '-' : ''}${agruparInteiro(integer)}`
}

export function formatarQuantidade(value) {
  const raw = String(value ?? '')
    .trim()
    .replace(',', '.')
  if (!/^\d+(?:\.\d{1,3})?$/.test(raw)) return String(value ?? '—')
  const [integer, fraction = ''] = raw.split('.')
  const normalizedFraction = fraction.replace(/0+$/, '')
  return `${agruparInteiro(integer)}${normalizedFraction ? `,${normalizedFraction}` : ''}`
}

export function formatarQuantidadeParaApi(value) {
  const millis = quantidadeParaMilesimos(value)
  if (millis === null) return null
  const integer = millis / 1000n
  const fraction = String(millis % 1000n).padStart(3, '0')
  return `${integer}.${fraction}`
}
