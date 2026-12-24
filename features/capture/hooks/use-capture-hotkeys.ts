import { useRef, useState } from 'react'
import { toast } from 'sonner'

import { combineKeys, comboFor, keyName, type Binding } from '../lib/capture-hotkeys'

export function useCaptureHotkeys(bindings: Binding[], save: (items: Binding[]) => void) {
  const [editing, setEditing] = useState<number | null>(null)
  const [name, setName] = useState('')
  const [combo, setCombo] = useState('')
  const held = useRef(new Map<string, string>())
  function selectKey(key: string) {
    if (!key) return
    if (key === 'clear') {
      setCombo('')
      return
    }
    const parts = combo ? combo.split('+') : []
    const next = combineKeys([...parts, key])
    if (next) setCombo(next)
    else toast.error('请先清空，再选择新的组合键')
  }
  function edit(index: number | null) {
    setEditing(index)
    setName(index === null ? '' : bindings[index].name)
    setCombo(index === null ? '' : bindings[index].combo)
  }
  function record(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Tab' && !held.current.size && !event.ctrlKey && !event.altKey) return
    event.preventDefault()
    event.stopPropagation()
    if (event.repeat) return
    const value = comboFor(event.nativeEvent, [...held.current.values()])
    if (value) {
      held.current.set(event.code, keyName(event.code))
      setCombo(value)
    } else {
      setCombo('')
      toast.error('暂不支持这个按键')
    }
  }
  function submit() {
    const item = { name: name.trim(), combo }
    if (!item.name || !combo) return
    if (bindings.some((b, i) => i !== editing && (b.name === item.name || b.combo === combo))) {
      toast.error('名称或组合键已存在')
      return
    }
    save(
      editing === null ? [...bindings, item] : bindings.map((b, i) => (i === editing ? item : b)),
    )
    edit(null)
  }
  function remove(index: number) {
    save(bindings.filter((_, i) => i !== index))
    edit(null)
  }
  return {
    selectKey,
    release: (code: string) => held.current.delete(code),
    clearHeld: () => held.current.clear(),
    editing,
    name,
    setName,
    combo,
    edit,
    record,
    submit,
    remove,
  }
}
