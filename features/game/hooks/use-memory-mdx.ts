'use client'

import { useState, useEffect } from 'react'

async function compile(markdown: string) {
  const [{ serialize }, { default: remarkGfm }, { default: rehypeHighlight }] = await Promise.all([
    import('next-mdx-remote/serialize'),
    import('remark-gfm'),
    import('rehype-highlight'),
  ])
  const source = (markdown || '（无内容）').replace(/==([^=]+)==/g, '<mark>$1</mark>')
  return serialize(source, {
    mdxOptions: {
      format: 'mdx',
      remarkPlugins: [remarkGfm],
      rehypePlugins: [[rehypeHighlight, { ignoreMissing: true }]],
    },
    parseFrontmatter: false,
  })
}

const cache = new Map<string, ReturnType<typeof compile>>()
function cachedCompile(markdown: string) {
  const hit = cache.get(markdown)
  if (hit) cache.delete(markdown)
  const result = hit ?? compile(markdown)
  if (markdown.length <= 250000) {
    if (cache.size >= 8) cache.delete(cache.keys().next().value!)
    cache.set(markdown, result)
  }
  return result
}

export function useMemoryMdx(markdown: string) {
  const [state, setState] = useState<{
    source: string
    compiled: Awaited<ReturnType<typeof compile>> | null
  }>()
  useEffect(() => {
    let cancelled = false
    const pending = cachedCompile(markdown)
    pending.then(
      (compiled) => {
        if (!cancelled) setState({ source: markdown, compiled })
      },
      () => {
        if (cache.get(markdown) === pending) cache.delete(markdown)
        if (!cancelled) setState({ source: markdown, compiled: null })
      },
    )
    return () => {
      cancelled = true
    }
  }, [markdown])
  const compiledSource = state?.source === markdown ? state.compiled : undefined
  return {
    compiledSource,
    errorText: compiledSource === null ? 'Markdown 渲染失败，请检查语法' : '',
  }
}
