import { useRef, useState, useEffect } from 'react'

import moe from '../data/awards.json'
import getchu from '../data/getchu.json'
import special from '../data/moe-special.json'

const departments: Record<string, string> = {
  total: '综合',
  scenario: '剧本',
  system: '系统',
  graphic: '画面',
  music: '音乐',
  movie: '影片',
  chara: '角色',
  naming: '作品命名',
  voice: '配音',
  theme: '主题曲',
  vocal: '演唱',
  bgm: '背景音乐',
}
const prizes: Record<string, string> = {
  grand: '大赏',
  semi: '准大赏',
  gold: '大赏金奖',
  silver: '大赏银奖',
  bronze: '大赏铜奖',
  nominee: '大赏提名',
}

const rankings = getchu.map((row) => ({
  ...row,
  group: departments[row.dept],
  label: '第 ' + row.rank + ' 名',
  first: row.rank === 1,
}))
const winners = [
  ...moe.map((row) => ({
    ...row,
    group: '年度大赏',
    label: prizes[row.prize],
    first: ['grand', 'gold'].includes(row.prize),
  })),
  ...special.map((row) => ({ ...row, group: '单项奖', label: row.award, first: false })),
]

export function useGameAwards() {
  const [isMoe, setMoe] = useState(false)
  const [year, setYearState] = useState('')
  const [group, setGroup] = useState('')
  const [direction, setDirection] = useState(1)
  const rows = isMoe ? winners : rankings
  const years = Array.from(new Set(rows.map((row) => String(row.year))))
    .sort()
    .reverse()
  const selected = year || years[0]
  const rail = useRef<HTMLDivElement>(null)
  const index = years.indexOf(selected)
  useEffect(() => {
    const bar = rail.current
    const active = bar?.querySelector<HTMLElement>('[aria-current="true"]')
    if (bar && active)
      bar.scrollLeft = active.offsetLeft - (bar.clientWidth - active.offsetWidth) / 2
  }, [selected, isMoe])
  const annual = rows.filter((row) => String(row.year) === selected)
  const groups = Array.from(new Set(annual.map((row) => row.group)))
  const current = groups.includes(group) ? group : groups[0]
  const category = annual.filter((row) => row.group === current)
  const individual = isMoe && current === '单项奖'
  const main = individual ? [] : isMoe ? category : category.slice(0, 3)
  const items = category.slice(main.length)
  function setYear(nextYear?: string) {
    if (!nextYear || nextYear === selected) return
    const nextIndex = years.indexOf(nextYear)
    setDirection(nextIndex < index ? 1 : -1)
    setYearState(nextYear)
  }
  function switchAward(next: boolean) {
    if (next === isMoe) return
    setDirection(next ? 1 : -1)
    setMoe(next)
    setYearState('')
    setGroup('')
  }
  return {
    rail,
    direction,
    previous: years[index + 1],
    next: years[index - 1],
    main,
    isMoe,
    switchAward,
    years,
    selected,
    setYear,
    groups,
    current,
    setGroup,
    items,
  }
}
