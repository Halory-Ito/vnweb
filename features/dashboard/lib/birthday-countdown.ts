export function birthdayCountdown(today: string, month: number | null, day: number | null) {
  if (
    !month ||
    !day ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > new Date(Date.UTC(2000, month, 0)).getUTCDate()
  )
    return null
  const start = Date.parse(today)
  const year = new Date(start).getUTCFullYear()
  for (let y = year; y <= year + 8; y++) {
    const target: number = Date.UTC(y, month - 1, day)
    if (target >= start && new Date(target).getUTCDate() === day) return (target - start) / 86400000
  }
  return null
}
