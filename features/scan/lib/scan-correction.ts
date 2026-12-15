export function normalizeScanGameId(provider: string, value: string) {
  const numeric =
    provider === 'vndb'
      ? value.replace(/^v/i, '')
      : provider === 'ymgal'
        ? value.replace(/^ga/i, '')
        : value
  if (!/^[1-9]\d*$/.test(numeric) || !Number.isSafeInteger(Number(numeric))) return null
  return provider === 'vndb' ? 'v' + numeric : numeric
}
