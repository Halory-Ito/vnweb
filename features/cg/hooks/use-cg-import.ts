'use client'

import { useQuery } from '@tanstack/react-query'
import { useAtomValue } from 'jotai'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'

import { getGameCardList } from '@/api'
import { showNsfwAtom } from '@/atom/global'
import {
  addGameCgUrlsApi,
  importGameCgsFromDirectoryApi,
  uploadGameCgsApi,
} from '@/features/cg/cg-api'
import { getCgErrorMessage, pickCgDirectory } from '@/features/cg/lib/cg-format'
import { useGameImageSearch } from '@/hooks/use-game-image-search'

import type { GameSearchImageItem } from '@/types'

export type CgImportTab = 'upload' | 'directory' | 'search' | 'url'

export type PendingCgUploadFile = {
  id: string
  file: File
  previewUrl: string
}

type UseCgImportOptions = {
  open: boolean
  fixedGameId?: number | null
  initialGameId?: number | null
  defaultKeyword?: string
  onCompleted?: (gameId: number) => Promise<void> | void
  onClose: () => void
}

const UPLOAD_CHUNK_SIZE = 8
const IMAGE_EXT_RE = /\.(png|jpe?g|webp|gif|bmp|avif)$/i

const isValidImageFile = (file: File) =>
  file.type.startsWith('image/') || IMAGE_EXT_RE.test(file.name)

const isValidInputUrl = (value: string) =>
  /^https?:\/\//i.test(value) ||
  (value.startsWith('/assets/') && !value.includes('..') && !value.includes('\\'))

export function useCgImport({
  open,
  fixedGameId,
  initialGameId,
  defaultKeyword,
  onCompleted,
  onClose,
}: UseCgImportOptions) {
  const showNsfw = useAtomValue(showNsfwAtom)

  const [activeTab, setActiveTab] = useState<CgImportTab>('upload')
  const [selectedGameId, setSelectedGameId] = useState<string>('')
  const [category, setCategory] = useState<string>('cg')

  const [pendingFiles, setPendingFiles] = useState<PendingCgUploadFile[]>([])
  const pendingFilesRef = useRef<PendingCgUploadFile[]>([])
  const [uploadSource, setUploadSource] = useState('本地上传')
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null)
  const [isUploading, setIsUploading] = useState(false)

  const [directory, setDirectory] = useState('')
  const [recursive, setRecursive] = useState(false)
  const [isImportingDir, setIsImportingDir] = useState(false)

  const imageSearch = useGameImageSearch('bg')
  const {
    prepareSearch: prepareImageSearch,
    handleSearch: executeImageSearch,
    handleSourceChange: changeImageSearchSource,
    setIncludeNsfw: setImageSearchIncludeNsfw,
    images: searchImages,
    source: searchSource,
  } = imageSearch
  const [selectedSearchImages, setSelectedSearchImages] = useState<GameSearchImageItem[]>([])
  const selectedUrls = useMemo(
    () => selectedSearchImages.map((item) => item.url),
    [selectedSearchImages],
  )
  const [searchSaveToLocal, setSearchSaveToLocal] = useState(true)
  const [isImportingSearch, setIsImportingSearch] = useState(false)

  const [urlText, setUrlText] = useState('')
  const [urlName, setUrlName] = useState('')
  const [urlSource, setUrlSource] = useState('')
  const [urlSaveToLocal, setUrlSaveToLocal] = useState(true)
  const [isImportingUrls, setIsImportingUrls] = useState(false)

  const gamesQuery = useQuery({
    queryKey: ['cg-import-games', showNsfw],
    queryFn: () => getGameCardList({ includeNsfw: showNsfw }),
    enabled: open && !fixedGameId,
  })

  const games = useMemo(() => gamesQuery.data ?? [], [gamesQuery.data])

  const effectiveGameId = useMemo(() => {
    if (fixedGameId && fixedGameId > 0) {
      return fixedGameId
    }
    const parsed = Number(selectedGameId)
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null
  }, [fixedGameId, selectedGameId])

  const selectedGameTitle = useMemo(() => {
    if (fixedGameId && defaultKeyword?.trim()) {
      return defaultKeyword.trim()
    }
    const found = games.find((item) => Number(item.id) === effectiveGameId)
    return found?.title || found?.originalTitle || ''
  }, [defaultKeyword, effectiveGameId, fixedGameId, games])

  const isBusy = isUploading || isImportingDir || isImportingSearch || isImportingUrls

  const clearPendingFiles = useCallback(() => {
    setPendingFiles((prev) => {
      for (const item of prev) {
        URL.revokeObjectURL(item.previewUrl)
      }
      pendingFilesRef.current = []
      return []
    })
  }, [])

  useEffect(() => {
    pendingFilesRef.current = pendingFiles
  }, [pendingFiles])

  useEffect(() => {
    return () => {
      for (const item of pendingFilesRef.current) {
        URL.revokeObjectURL(item.previewUrl)
      }
    }
  }, [])

  const lastSearchInitRef = useRef('')

  useEffect(() => {
    if (!open) {
      lastSearchInitRef.current = ''
      return
    }

    if (!fixedGameId) {
      if (initialGameId && initialGameId > 0) {
        setSelectedGameId(String(initialGameId))
      } else if (!selectedGameId && games.length > 0) {
        setSelectedGameId(games[0].id)
      }
    }
  }, [fixedGameId, games, initialGameId, open, selectedGameId])

  useEffect(() => {
    if (!open) {
      return
    }
    const initKey = `${effectiveGameId ?? 0}:${selectedGameTitle}`
    if (initKey !== lastSearchInitRef.current && selectedGameTitle) {
      lastSearchInitRef.current = initKey
      prepareImageSearch(selectedGameTitle)
      setSelectedSearchImages([])
    }
  }, [effectiveGameId, open, prepareImageSearch, selectedGameTitle])

  const addFiles = useCallback((fileList: FileList | File[]) => {
    const incoming = Array.from(fileList)
    const validFiles = incoming.filter(isValidImageFile)
    const rejectedCount = incoming.length - validFiles.length
    if (rejectedCount > 0) {
      toast.warning(`已跳过 ${rejectedCount} 个非图片文件`)
    }
    if (!validFiles.length) {
      return
    }

    setPendingFiles((prev) => {
      const existingKeys = new Set(
        prev.map((item) => `${item.file.name}:${item.file.size}:${item.file.lastModified}`),
      )
      const next = [...prev]
      for (const file of validFiles) {
        const key = `${file.name}:${file.size}:${file.lastModified}`
        if (existingKeys.has(key)) {
          continue
        }
        existingKeys.add(key)
        next.push({
          id: `${key}:${Math.random().toString(36).slice(2, 8)}`,
          file,
          previewUrl: URL.createObjectURL(file),
        })
      }
      return next
    })
  }, [])

  const removePendingFile = useCallback((id: string) => {
    setPendingFiles((prev) => {
      const target = prev.find((item) => item.id === id)
      if (target) {
        URL.revokeObjectURL(target.previewUrl)
      }
      return prev.filter((item) => item.id !== id)
    })
  }, [])

  const handleClose = useCallback(() => {
    if (isBusy) {
      return
    }
    clearPendingFiles()
    setSelectedSearchImages([])
    onClose()
  }, [clearPendingFiles, isBusy, onClose])

  const submitUpload = useCallback(async () => {
    if (!effectiveGameId) {
      toast.error('请先选择目标游戏')
      return
    }
    if (!pendingFiles.length) {
      toast.error('请先选择要上传的 CG 图片')
      return
    }

    setIsUploading(true)
    setUploadProgress({ done: 0, total: pendingFiles.length })
    let inserted = 0
    let skipped = 0
    let failed = 0

    try {
      for (let i = 0; i < pendingFiles.length; i += UPLOAD_CHUNK_SIZE) {
        const chunk = pendingFiles.slice(i, i + UPLOAD_CHUNK_SIZE).map((item) => item.file)
        const result = await uploadGameCgsApi({
          gameId: effectiveGameId,
          files: chunk,
          category,
          source: uploadSource.trim() || '本地上传',
        })
        inserted += result.inserted
        skipped += result.skipped
        failed += result.failed
        setUploadProgress({
          done: Math.min(i + chunk.length, pendingFiles.length),
          total: pendingFiles.length,
        })
      }

      if (inserted > 0) {
        toast.success(
          `成功上传 ${inserted} 张 CG${skipped ? `，跳过重复 ${skipped} 张` : ''}${failed ? `，失败 ${failed} 张` : ''}`,
        )
        clearPendingFiles()
        await onCompleted?.(effectiveGameId)
        onClose()
      } else {
        toast.info(`未新增 CG（跳过重复 ${skipped} 张，失败 ${failed} 张）`)
      }
    } catch (error) {
      toast.error(getCgErrorMessage(error, '上传 CG 失败'))
    } finally {
      setIsUploading(false)
      setUploadProgress(null)
    }
  }, [
    category,
    clearPendingFiles,
    effectiveGameId,
    onClose,
    onCompleted,
    pendingFiles,
    uploadSource,
  ])

  const handlePickDirectory = useCallback(async () => {
    try {
      const picked = await pickCgDirectory()
      if (picked) {
        setDirectory(picked)
      }
    } catch (error) {
      toast.error(getCgErrorMessage(error, '选择目录失败'))
    }
  }, [])

  const submitDirectory = useCallback(async () => {
    if (!effectiveGameId) {
      toast.error('请先选择目标游戏')
      return
    }
    const trimmedDir = directory.trim()
    if (!trimmedDir) {
      toast.error('请选择或输入本地图片目录')
      return
    }

    setIsImportingDir(true)
    try {
      const result = await importGameCgsFromDirectoryApi({
        gameId: effectiveGameId,
        directory: trimmedDir,
        recursive,
        category,
        source: '目录导入',
      })

      if (result.total === 0) {
        toast.info('所选目录中未找到支持的图片文件')
        return
      }

      const suffix = result.truncated ? '（已达到单次 500 张上限）' : ''
      if (result.inserted > 0) {
        toast.success(
          `导入 ${result.inserted} 张 CG${result.skipped ? `，跳过重复 ${result.skipped} 张` : ''}${result.failed ? `，失败 ${result.failed} 张` : ''}${suffix}`,
        )
        await onCompleted?.(effectiveGameId)
        onClose()
      } else {
        toast.info(
          `未新增 CG（扫描 ${result.total} 张，跳过重复 ${result.skipped} 张，失败 ${result.failed} 张）${suffix}`,
        )
      }
    } catch (error) {
      toast.error(getCgErrorMessage(error, '从目录导入 CG 失败'))
    } finally {
      setIsImportingDir(false)
    }
  }, [category, directory, effectiveGameId, onClose, onCompleted, recursive])

  const handleSearchExecute = useCallback(async () => {
    setSelectedSearchImages([])
    await executeImageSearch('bg')
  }, [executeImageSearch])

  const handleSearchSourceChange = useCallback(
    (nextSource: Parameters<typeof changeImageSearchSource>[0]) => {
      setSelectedSearchImages([])
      changeImageSearchSource(nextSource)
    },
    [changeImageSearchSource],
  )

  const handleSearchNsfwChange = useCallback(
    (enabled: boolean) => {
      setSelectedSearchImages([])
      setImageSearchIncludeNsfw(enabled)
    },
    [setImageSearchIncludeNsfw],
  )

  const toggleSelectedImage = useCallback((image: GameSearchImageItem) => {
    setSelectedSearchImages((prev) =>
      prev.some((item) => item.url === image.url)
        ? prev.filter((item) => item.url !== image.url)
        : [...prev, image],
    )
  }, [])

  const selectAllSearchImages = useCallback(() => {
    setSelectedSearchImages((prev) => {
      const selected = new Set(prev.map((item) => item.url))
      if (searchImages.every((item) => selected.has(item.url))) {
        const pageUrls = new Set(searchImages.map((item) => item.url))
        return prev.filter((item) => !pageUrls.has(item.url))
      }
      return [...prev, ...searchImages.filter((item) => !selected.has(item.url))]
    })
  }, [searchImages])

  const submitSearch = useCallback(async () => {
    if (!effectiveGameId) {
      toast.error('请先选择目标游戏')
      return
    }
    if (!selectedSearchImages.length) {
      toast.error('请先勾选至少一张搜索结果图片')
      return
    }

    const items = selectedSearchImages.map((image) => ({
      url: image.url,
      thumbnail: image.thumb || '',
      name: image.label || '',
      category,
      source: searchSource || '在线搜图',
      width: image.width || null,
      height: image.height || null,
    }))

    setIsImportingSearch(true)
    try {
      const result = await addGameCgUrlsApi({
        gameId: effectiveGameId,
        items,
        saveToLocal: searchSaveToLocal,
      })

      if (result.inserted > 0) {
        toast.success(
          `成功导入 ${result.inserted} 张 CG${result.skipped ? `，跳过重复 ${result.skipped} 张` : ''}${result.failed ? `，失败 ${result.failed} 张` : ''}`,
        )
        setSelectedSearchImages([])
        await onCompleted?.(effectiveGameId)
        onClose()
      } else {
        toast.info(`未新增 CG（跳过重复 ${result.skipped} 张，失败 ${result.failed} 张）`)
      }
    } catch (error) {
      toast.error(getCgErrorMessage(error, '导入搜图结果失败'))
    } finally {
      setIsImportingSearch(false)
    }
  }, [
    category,
    effectiveGameId,
    onClose,
    onCompleted,
    searchSaveToLocal,
    searchSource,
    selectedSearchImages,
  ])

  const parsedUrls = useMemo(() => {
    return Array.from(
      new Set(
        urlText
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean),
      ),
    )
  }, [urlText])

  const submitUrls = useCallback(async () => {
    if (!effectiveGameId) {
      toast.error('请先选择目标游戏')
      return
    }
    const validUrls = parsedUrls.filter(isValidInputUrl)
    if (!validUrls.length) {
      toast.error('请输入至少一条有效的 http(s) 或 /assets/ 图片地址')
      return
    }

    const items = validUrls.map((url, index) => ({
      url,
      name:
        validUrls.length === 1
          ? urlName.trim()
          : urlName.trim()
            ? `${urlName.trim()} #${index + 1}`
            : '',
      category,
      source: urlSource.trim() || '图片链接',
    }))

    setIsImportingUrls(true)
    try {
      const result = await addGameCgUrlsApi({
        gameId: effectiveGameId,
        items,
        saveToLocal: urlSaveToLocal,
      })

      if (result.inserted > 0) {
        toast.success(
          `成功添加 ${result.inserted} 张 CG${result.skipped ? `，跳过重复 ${result.skipped} 张` : ''}${result.failed ? `，失败 ${result.failed} 张` : ''}`,
        )
        setUrlText('')
        setUrlName('')
        await onCompleted?.(effectiveGameId)
        onClose()
      } else {
        toast.info(`未新增 CG（跳过重复 ${result.skipped} 张，失败 ${result.failed} 张）`)
      }
    } catch (error) {
      toast.error(getCgErrorMessage(error, '添加 CG 链接失败'))
    } finally {
      setIsImportingUrls(false)
    }
  }, [
    category,
    effectiveGameId,
    onClose,
    onCompleted,
    parsedUrls,
    urlName,
    urlSaveToLocal,
    urlSource,
  ])

  return {
    activeTab,
    setActiveTab,
    games,
    isLoadingGames: gamesQuery.isLoading,
    selectedGameId,
    setSelectedGameId,
    effectiveGameId,
    hasGame: Boolean(effectiveGameId),
    category,
    setCategory,
    isBusy,
    handleClose,
    // Upload tab
    pendingFiles,
    uploadSource,
    setUploadSource,
    uploadProgress,
    isUploading,
    addFiles,
    removePendingFile,
    clearPendingFiles,
    submitUpload,
    // Directory tab
    directory,
    setDirectory,
    recursive,
    setRecursive,
    isImportingDir,
    handlePickDirectory,
    submitDirectory,
    // Search tab
    imageSearch,
    selectedUrls,
    searchSaveToLocal,
    setSearchSaveToLocal,
    isImportingSearch,
    handleSearchExecute,
    handleSearchSourceChange,
    handleSearchNsfwChange,
    toggleSelectedImage,
    selectAllSearchImages,
    submitSearch,
    // URL tab
    urlText,
    setUrlText,
    urlName,
    setUrlName,
    urlSource,
    setUrlSource,
    urlSaveToLocal,
    setUrlSaveToLocal,
    parsedUrlCount: parsedUrls.filter(isValidInputUrl).length,
    isImportingUrls,
    submitUrls,
  }
}

export type CgImportController = ReturnType<typeof useCgImport>
