export type Binding = { name: string; combo: string }
const keys: Record<string, number> = {
  Win: 91,
  Ctrl: 17,
  Shift: 16,
  Alt: 18,
  Space: 32,
  Enter: 13,
  Esc: 27,
  Tab: 9,
  Backspace: 8,
  Delete: 46,
  Home: 36,
  End: 35,
  PageUp: 33,
  PageDown: 34,
  Left: 37,
  Up: 38,
  Right: 39,
  Down: 40,
  Insert: 45,
}
const modifiers = ['Win', 'Ctrl', 'Alt', 'Shift']
export const selectableKeys = [
  ...Object.keys(keys),
  ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
  ...Array.from({ length: 12 }, (_, i) => 'F' + (i + 1)),
]
export function combineKeys(parts: string[]) {
  const unique = [...new Set(parts)]
  const combo = [
    ...modifiers.filter((m) => unique.includes(m)),
    ...unique.filter((k) => !modifiers.includes(k)),
  ].join('+')
  return parseCombo(combo) ? combo : null
}
export function parseCombo(combo: string) {
  const parts = combo.split('+')
  if (parts.length > 4 || new Set(parts).size !== parts.length) return null
  const codes: number[] = []
  // Preserve existing four-key modifier shortcuts.
  if (parts.length === 4 && !parts.slice(0, 3).every((key) => modifiers.includes(key))) return null
  for (const key of parts) {
    if (Object.hasOwn(keys, key)) codes.push(keys[key])
    else if (/^[A-Z0-9]$/.test(key)) codes.push(key.charCodeAt(0))
    else if (/^F([1-9]|1[0-2])$/.test(key)) codes.push(111 + Number(key.slice(1)))
    else return null
  }
  return codes
}
export function keyName(code: string) {
  return code
    .replace(/^(Key|Digit|Arrow)/, '')
    .replace(/^Meta(Left|Right)$/, 'Win')
    .replace(/^Control(Left|Right)$/, 'Ctrl')
    .replace(/^(Alt|Shift)(Left|Right)$/, '$1')
    .replace(/^Escape$/, 'Esc')
}
export function comboFor(e: KeyboardEvent, held: string[] = []) {
  if (e.isComposing || e.getModifierState('AltGraph')) return null
  const key = keyName(e.code)
  return combineKeys(
    [
      ...held,
      e.metaKey && 'Win',
      e.ctrlKey && 'Ctrl',
      e.altKey && 'Alt',
      e.shiftKey && 'Shift',
      key,
    ].filter((item): item is string => Boolean(item)),
  )
}
export function cleanBindings(data: unknown): Binding[] {
  const result: Binding[] = []
  if (Array.isArray(data))
    for (const item of data) {
      const name = typeof item?.name === 'string' ? item.name.trim() : ''
      if (
        name &&
        name.length <= 24 &&
        typeof item.combo === 'string' &&
        parseCombo(item.combo) &&
        !result.some((b) => b.name === name || b.combo === item.combo)
      )
        result.push({ name, combo: item.combo })
    }
  return result
}
