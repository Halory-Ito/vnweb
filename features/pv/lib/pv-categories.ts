export function getPvCategories(existing: string[] = [], current = '') {
  return [...new Set([...existing, current])].filter(
    (name) => name && name !== 'uncategorized' && name !== '未分类',
  )
}
