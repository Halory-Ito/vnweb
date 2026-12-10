'use client'

import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAtom } from 'jotai'
import {
  Dice5Icon,
  EyeIcon,
  EyeOffIcon,
  MoonIcon,
  PlayIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  SparklesIcon,
  SunIcon,
  type LucideIcon,
} from 'lucide-react'
import { useTheme } from 'next-themes'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'

import { launchGameById } from '@/api'
import { showNsfwAtom } from '@/atom/global'
import {
  pickRandomGameApi,
  searchCommandPaletteApi,
  type CommandPaletteGameItem,
} from '@/features/command-palette/command-palette-api'
import {
  commandPaletteOpenAtom,
  matchesCommandQuery,
  NAVIGATION_COMMANDS,
  OPEN_AGENT_EVENT,
  SETTINGS_COMMANDS,
} from '@/features/command-palette/lib/command-palette-config'
import { useSpoilerProtectionEditor } from '@/features/settings'

export type CommandQuickAction = {
  id: string
  label: string
  badge?: string
  icon: LucideIcon
  keywords: string[]
  onSelect: () => void
}

const SEARCH_DEBOUNCE_MS = 300

export function useCommandPalette() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [open, setOpen] = useAtom(commandPaletteOpenAtom)
  const [showNsfw, setShowNsfw] = useAtom(showNsfwAtom)
  const { resolvedTheme, setTheme } = useTheme()
  const spoiler = useSpoilerProtectionEditor()

  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [isComposing, setIsComposing] = useState(false)
  const [isBusyAction, setIsBusyAction] = useState(false)

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [setOpen])

  useEffect(() => {
    if (!open || isComposing) return
    const trimmed = query.trim()
    if (!trimmed) {
      setDebouncedQuery('')
      return
    }
    const timer = window.setTimeout(() => setDebouncedQuery(trimmed), SEARCH_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [isComposing, open, query])

  const searchQuery = useQuery({
    queryKey: ['command-palette-search', debouncedQuery, showNsfw],
    queryFn: ({ signal }) =>
      searchCommandPaletteApi({ q: debouncedQuery, includeNsfw: showNsfw }, signal),
    enabled: open,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      setOpen(nextOpen)
      if (!nextOpen) {
        setQuery('')
        setDebouncedQuery('')
        setIsComposing(false)
      }
    },
    [setOpen],
  )

  const handleCompositionStart = useCallback(() => {
    setIsComposing(true)
  }, [])

  const handleCompositionEnd = useCallback((nextValue: string) => {
    setIsComposing(false)
    setQuery(nextValue)
  }, [])

  const navigate = useCallback(
    (href: string) => {
      handleOpenChange(false)
      router.push(href)
    },
    [handleOpenChange, router],
  )

  const launchGame = useCallback(
    async (game: CommandPaletteGameItem) => {
      if (isBusyAction) return
      setIsBusyAction(true)
      handleOpenChange(false)
      try {
        await launchGameById(game.id)
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['game', String(game.id)] }),
          queryClient.invalidateQueries({ queryKey: ['game-sidebar'] }),
          queryClient.invalidateQueries({ queryKey: ['collections'] }),
        ])
        toast.success(`正在启动「${game.title}」`)
      } catch (error) {
        const message =
          (error as { response?: { data?: { error?: string } }; message?: string })?.response?.data
            ?.error || '启动游戏失败'
        toast.error(message)
      } finally {
        setIsBusyAction(false)
      }
    },
    [handleOpenChange, isBusyAction, queryClient],
  )

  const pickRandomGame = useCallback(async () => {
    if (isBusyAction) return
    setIsBusyAction(true)
    try {
      const game = await pickRandomGameApi({ includeNsfw: showNsfw })
      if (!game) {
        toast.info('当前游戏库暂无可抽取的游戏')
        return
      }
      handleOpenChange(false)
      router.push(game.href)
      toast.success(`今日推荐：${game.title}`)
    } catch {
      toast.error('随机抽选游戏失败')
    } finally {
      setIsBusyAction(false)
    }
  }, [handleOpenChange, isBusyAction, router, showNsfw])

  const lastLaunchableGame = useMemo(
    () => searchQuery.data?.recentGames.find((game) => game.hasExe) ?? null,
    [searchQuery.data],
  )

  const isDark = resolvedTheme === 'dark'

  const quickActions = useMemo<CommandQuickAction[]>(() => {
    const items: CommandQuickAction[] = []
    if (lastLaunchableGame) {
      items.push({
        id: 'action-resume-last',
        label: `继续游玩：${lastLaunchableGame.title}`,
        badge: '启动',
        icon: PlayIcon,
        keywords: ['play', 'resume', 'launch', '继续', '启动', '上次', lastLaunchableGame.title],
        onSelect: () => {
          void launchGame(lastLaunchableGame)
        },
      })
    }

    items.push(
      {
        id: 'action-random-game',
        label: '随机抽一款游戏',
        icon: Dice5Icon,
        keywords: ['random', 'lucky', '随机', '盲盒', '今天玩什么', '抽选'],
        onSelect: () => {
          void pickRandomGame()
        },
      },
      {
        id: 'action-open-agent',
        label: '打开 AI 助手',
        icon: SparklesIcon,
        keywords: ['ai', 'agent', 'assistant', '助手', '对话'],
        onSelect: () => {
          handleOpenChange(false)
          window.dispatchEvent(new CustomEvent(OPEN_AGENT_EVENT))
        },
      },
      {
        id: 'action-toggle-theme',
        label: isDark ? '切换为浅色主题' : '切换为深色主题',
        icon: isDark ? SunIcon : MoonIcon,
        keywords: ['theme', 'dark', 'light', '深色', '浅色', '主题', '夜间'],
        onSelect: () => {
          setTheme(isDark ? 'light' : 'dark')
          handleOpenChange(false)
        },
      },
      {
        id: 'action-toggle-spoiler',
        label: spoiler.enabled ? '关闭防剧透模式' : '开启防剧透模式',
        icon: spoiler.enabled ? ShieldCheckIcon : ShieldAlertIcon,
        keywords: ['spoiler', 'blur', '防剧透', '剧透', '模糊'],
        onSelect: () => {
          spoiler.handleToggle(!spoiler.enabled)
          handleOpenChange(false)
        },
      },
      {
        id: 'action-toggle-nsfw',
        label: showNsfw ? '隐藏 NSFW 游戏' : '显示 NSFW 游戏',
        icon: showNsfw ? EyeOffIcon : EyeIcon,
        keywords: ['nsfw', 'r18', '隐藏', '显示'],
        onSelect: () => {
          setShowNsfw((prev) => !prev)
          handleOpenChange(false)
        },
      },
    )

    return items.filter((item) => matchesCommandQuery(item.label, item.keywords, debouncedQuery))
  }, [
    debouncedQuery,
    handleOpenChange,
    isDark,
    lastLaunchableGame,
    launchGame,
    pickRandomGame,
    setShowNsfw,
    setTheme,
    showNsfw,
    spoiler,
  ])

  const navigationItems = useMemo(
    () =>
      NAVIGATION_COMMANDS.filter((item) =>
        matchesCommandQuery(item.label, item.keywords, debouncedQuery),
      ),
    [debouncedQuery],
  )

  const settingsItems = useMemo(
    () =>
      SETTINGS_COMMANDS.filter((item) =>
        matchesCommandQuery(item.label, item.keywords, debouncedQuery),
      ),
    [debouncedQuery],
  )

  const effectiveQuery = searchQuery.data ? searchQuery.data.query : debouncedQuery

  const hasServerResults = useMemo(() => {
    const data = searchQuery.data
    if (!data) return false
    if (!effectiveQuery.trim()) {
      return data.recentGames.length > 0 || data.recentVisits.length > 0
    }
    return (
      data.games.length > 0 ||
      data.characters.length > 0 ||
      data.memories.length > 0 ||
      data.guides.length > 0 ||
      data.osts.length > 0 ||
      data.quotes.length > 0
    )
  }, [effectiveQuery, searchQuery.data])

  const hasAnyResults =
    hasServerResults ||
    quickActions.length > 0 ||
    navigationItems.length > 0 ||
    settingsItems.length > 0

  const isDebouncing = isComposing || query.trim() !== debouncedQuery

  return {
    open,
    query,
    debouncedQuery: effectiveQuery,
    setQuery,
    handleCompositionStart,
    handleCompositionEnd,
    handleOpenChange,
    data: searchQuery.data,
    isSearching: searchQuery.isFetching,
    isDebouncing,
    quickActions,
    navigationItems,
    settingsItems,
    hasAnyResults,
    navigate,
  }
}
