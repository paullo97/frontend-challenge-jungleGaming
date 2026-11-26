const decimalPattern = /^(\d+)(?:\.(\d+))?$/

function parseETH(value: string) {
  const match = decimalPattern.exec(value)
  if (!match) {
    throw new Error(`Valor de ETH inválido: ${value}`)
  }
  return { whole: match[1], fraction: match[2] ?? '' }
}

function formatUnits(units: bigint, scale: number) {
  const value = units.toString().padStart(scale + 1, '0')
  if (!scale) return value
  const splitAt = value.length - scale
  return `${value.slice(0, splitAt)}.${value.slice(splitAt)}`
}

export function formatETH(value: string) {
  parseETH(value)
  return value.replace('.', ',')
}

export function multiplyETH(value: string, quantity: number) {
  const { whole, fraction } = parseETH(value)
  if (!Number.isSafeInteger(quantity) || quantity < 0) {
    throw new RangeError(`Quantidade inválida para cálculo de ETH: ${quantity}`)
  }

  const units = BigInt(`${whole}${fraction}`) * BigInt(quantity)
  return formatUnits(units, fraction.length)
}

export function addETH(values: string[]) {
  const parsed = values.map(parseETH)
  const scale = Math.max(0, ...parsed.map(({ fraction }) => fraction.length))
  const total = parsed.reduce((sum, { whole, fraction }) => {
    return sum + BigInt(`${whole}${fraction.padEnd(scale, '0')}`)
  }, 0n)
  return formatUnits(total, scale)
}
