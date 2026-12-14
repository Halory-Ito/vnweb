'use client'

import { useQuery } from '@tanstack/react-query'
import { DownloadIcon, EyeIcon, RotateCcwIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import {
  DEFAULT_TEMPLATE_STYLE_OPTIONS,
  POSTER_ASPECT_RATIOS,
  TEMPLATE_PRESETS,
  TEMPLATES,
  type PosterAspectRatio,
  type TemplateProps,
  type TemplateStyleOptionsMap,
} from '../templates'
import { PosterPreviewDialog } from './poster-preview-dialog'
import { TemplateStyleCard } from './template-style-card'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { BusyLabel } from '@/components/ui/loading'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { api } from '@/lib/request-utils'
import { openExportedFile, saveExport } from '@/lib/save-export'

// 可导出的游戏信息选项
const GAME_INFO_OPTIONS = [
  { id: 'playtime', label: '游戏时长', key: '游戏时长' },
  { id: 'rating', label: '游戏评分', key: '游戏评分' },
  { id: 'lastPlayed', label: '最后游玩时间', key: '最后游玩时间' },
  { id: 'totalPlayCount', label: '游玩次数', key: '游玩次数' },
  { id: 'cover', label: '游戏封面', key: '游戏封面' },
]

type ExportConfig = {
  backgroundColor: string
  titleColor: string
  customEyebrow: string
  customTitle: string
  customSubtitle: string
  aspectRatio: PosterAspectRatio
  cardRadius: number
  selectedGameInfo: string[]
  gameCount: number
  templateId: keyof typeof TEMPLATES
  templateStyles: TemplateStyleOptionsMap
}

// 默认配置
const DEFAULT_CONFIG: ExportConfig = {
  backgroundColor: '#12100e',
  titleColor: '#f8f3e6',
  customEyebrow: '',
  customTitle: '',
  customSubtitle: '',
  aspectRatio: 'auto',
  cardRadius: 10,
  selectedGameInfo: ['playtime', 'rating', 'lastPlayed', 'totalPlayCount', 'cover'],
  gameCount: 10,
  templateId: 'classic',
  templateStyles: DEFAULT_TEMPLATE_STYLE_OPTIONS,
}

// 导出数据接口
interface ExportData {
  year: number | null
  yearLabel: string
  totalPlaySeconds: number
  totalPlayHours: number
  totalPlayCount: number
  averageRating: number
  lastPlayedDate: string
  topGames: Array<{
    title: string
    cover: string
    playtime: number
  }>
  entries: Array<{
    id: string
    title: string
    cover: string
    tags?: string[]
    totalPlayHours: number
    ratio?: number
    rating: number | null
    playCount?: number
    developer?: string
    lastPlayAt: string
  }>
}

// 生成年份选项
function generateYearOptions(): number[] {
  const currentYear = new Date().getFullYear()
  const years: number[] = []
  for (let year = currentYear; year >= currentYear - 10; year--) {
    years.push(year)
  }
  return years
}

export default function RecordExportPanel() {
  const [config, setConfig] = useState<ExportConfig>(DEFAULT_CONFIG)
  const [isExporting, setIsExporting] = useState(false)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [selectedYear, setSelectedYear] = useState<number | null>(new Date().getFullYear())
  const previewRef = useRef<HTMLDivElement>(null)
  const exportedImageUrlRef = useRef<string | null>(null)

  useEffect(() => {
    return () => {
      if (exportedImageUrlRef.current) {
        URL.revokeObjectURL(exportedImageUrlRef.current)
      }
    }
  }, [])

  // 获取导出数据
  const { data: exportData, isLoading: isLoadingData } = useQuery({
    queryKey: ['export-data', selectedYear],
    queryFn: async (): Promise<ExportData> => {
      const url = selectedYear ? `/record/export?year=${selectedYear}` : '/record/export'
      const res = await api.request({
        method: 'GET',
        url,
      })
      if (!res.status || res.status >= 400) {
        throw new Error('Failed to fetch export data')
      }
      return res.data.data
    },
    enabled: true,
  })

  const handleBackgroundColorChange = (color: string) => {
    setConfig((prev) => ({ ...prev, backgroundColor: color }))
  }

  const handleTitleColorChange = (color: string) => {
    setConfig((prev) => ({ ...prev, titleColor: color }))
  }

  const handleCustomTextChange = (
    field: 'customEyebrow' | 'customTitle' | 'customSubtitle',
    value: string,
  ) => {
    setConfig((prev) => ({ ...prev, [field]: value }))
  }

  const handleGameInfoToggle = (infoId: string, checked: boolean | 'indeterminate') => {
    if (checked === true) {
      setConfig((prev) => ({
        ...prev,
        selectedGameInfo: [...prev.selectedGameInfo, infoId],
      }))
    } else {
      setConfig((prev) => ({
        ...prev,
        selectedGameInfo: prev.selectedGameInfo.filter((id) => id !== infoId),
      }))
    }
  }

  const handleGameCountChange = (value: number[]) => {
    setConfig((prev) => ({ ...prev, gameCount: value[0] }))
  }

  const handleAspectRatioChange = (ratio: string) => {
    setConfig((prev) => ({ ...prev, aspectRatio: ratio as PosterAspectRatio }))
  }

  const handleCardRadiusChange = (value: number[]) => {
    setConfig((prev) => ({ ...prev, cardRadius: value[0] }))
  }

  const handleTemplateChange = (templateId: string) => {
    const preset = TEMPLATE_PRESETS.find((item) => item.id === templateId)
    setConfig((prev) => ({
      ...prev,
      templateId: templateId as keyof typeof TEMPLATES,
      backgroundColor: preset ? preset.defaultBg : prev.backgroundColor,
      titleColor: preset ? preset.defaultTitle : prev.titleColor,
    }))
  }

  const handleTemplateStyleChange = (key: string, value: string | boolean) => {
    setConfig((prev) => {
      const id = prev.templateId
      return {
        ...prev,
        templateStyles: {
          ...prev.templateStyles,
          [id]: {
            ...prev.templateStyles[id],
            [key]: value,
          },
        },
      }
    })
  }

  const handleReset = () => {
    setConfig(DEFAULT_CONFIG)
  }

  const handleGenerate = async () => {
    if (!previewRef.current) {
      return
    }

    setIsExporting(true)

    try {
      // 等待字体与图片加载完成，确保离屏 DOM 已完整渲染
      await document.fonts?.ready
      const { domToBlob, waitUntilLoad } = await import('modern-screenshot')
      if (!previewRef.current) return
      await waitUntilLoad(previewRef.current)

      const blob = await domToBlob(previewRef.current, {
        scale: 2, // 高清导出
        type: 'image/png',
        backgroundColor: null,
      })
      if (!blob) throw new Error('无法生成 PNG 图像')

      const saved = await saveExport(
        blob,
        `游戏报告海报_${selectedYear || '全部'}_${Date.now()}.png`,
      )
      if (saved) {
        const savedPath = saved.path
        let previewUrl: string | null = null
        if (!savedPath) {
          if (exportedImageUrlRef.current) {
            URL.revokeObjectURL(exportedImageUrlRef.current)
          }
          previewUrl = URL.createObjectURL(blob)
          exportedImageUrlRef.current = previewUrl
        }

        toast.success('报告海报导出成功', {
          action: {
            label: '查看图片',
            onClick: () => {
              if (savedPath) {
                void openExportedFile(savedPath).catch((openError) => {
                  toast.error('打开图片失败', {
                    description:
                      openError instanceof Error
                        ? openError.message
                        : typeof openError === 'string'
                          ? openError
                          : undefined,
                  })
                })
              } else if (previewUrl) {
                window.open(previewUrl, '_blank', 'noopener,noreferrer')
              }
            },
          },
        })
      }
    } catch (error) {
      console.error('导出失败:', error)
      toast.error('导出海报失败', {
        description:
          error instanceof Error ? error.message : typeof error === 'string' ? error : undefined,
      })
    } finally {
      setIsExporting(false)
    }
  }

  // 准备模板数据（优先合并 entries 中的占比、开发商、标签等富信息）
  const entryByTitle = new Map((exportData?.entries || []).map((item) => [item.title, item]))
  const templateData = exportData
    ? {
        totalHours: exportData.totalPlayHours,
        totalPlayCount: exportData.totalPlayCount,
        averageRating: exportData.averageRating,
        lastPlayedDate: exportData.lastPlayedDate,
        topGames: exportData.topGames.slice(0, config.gameCount).map((game) => {
          const matched = entryByTitle.get(game.title)
          return {
            ...game,
            ratio: matched?.ratio,
            rating: matched?.rating,
            playCount: matched?.playCount,
            developer: matched?.developer,
            tags: matched?.tags,
          }
        }),
      }
    : undefined

  const yearOptions = generateYearOptions()

  const TemplateComponent = TEMPLATES[config.templateId] as React.ComponentType<
    TemplateProps<typeof config.templateId>
  >
  const templateProps: TemplateProps<typeof config.templateId> = {
    backgroundColor: config.backgroundColor,
    titleColor: config.titleColor,
    customEyebrow: config.customEyebrow,
    customTitle: config.customTitle,
    customSubtitle: config.customSubtitle,
    aspectRatio: config.aspectRatio,
    cardRadius: config.cardRadius,
    selectedGameInfo: config.selectedGameInfo,
    gameCount: config.gameCount,
    year: selectedYear || undefined,
    data: templateData,
    styleOptions: config.templateStyles[config.templateId],
  }

  return (
    <div className="flex h-full w-full flex-col gap-6 p-6">
      {/* 顶部操作区域 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">导出游戏报告海报</h1>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={handleReset}>
            <RotateCcwIcon className="size-4" />
            重置配置项
          </Button>
          <Button variant="outline" onClick={() => setIsPreviewOpen(true)} disabled={isLoadingData}>
            <EyeIcon className="size-4" />
            预览海报
          </Button>
          <Button onClick={handleGenerate} disabled={isExporting || isLoadingData}>
            <DownloadIcon className="size-4" />
            <BusyLabel busy={isExporting}>生成海报</BusyLabel>
          </Button>
        </div>
      </div>

      {/* 配置项两栏布局 */}
      <div className="grid flex-1 grid-cols-1 items-start gap-6 lg:grid-cols-2">
        {/* 左栏：基础与配色 */}
        <div className="space-y-6">
          {/* 年份选择 */}
          <Card variant="outline">
            <CardHeader>
              <CardTitle>导出年份</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="year-select">选择要导出的年份</Label>
                <Select
                  value={selectedYear?.toString() || 'all'}
                  onValueChange={(value) =>
                    setSelectedYear(value === 'all' ? null : parseInt(value))
                  }
                >
                  <SelectTrigger id="year-select">
                    <SelectValue placeholder="选择年份" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部时间</SelectItem>
                    {yearOptions.map((year) => (
                      <SelectItem key={year} value={year.toString()}>
                        {year} 年
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {exportData && (
                <div className="text-muted-foreground text-sm">
                  当前数据：{exportData.yearLabel}，共 {exportData.totalPlayHours} 小时游戏时长
                </div>
              )}
            </CardContent>
          </Card>

          {/* 海报文案 */}
          <Card variant="outline">
            <CardHeader>
              <CardTitle>海报文案</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="poster-eyebrow">顶部眉题</Label>
                <Input
                  id="poster-eyebrow"
                  value={config.customEyebrow}
                  onChange={(e) => handleCustomTextChange('customEyebrow', e.target.value)}
                  placeholder="留空则使用模板默认眉题"
                  maxLength={48}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="poster-title">主标题</Label>
                <Input
                  id="poster-title"
                  value={config.customTitle}
                  onChange={(e) => handleCustomTextChange('customTitle', e.target.value)}
                  placeholder="留空则使用模板默认标题"
                  maxLength={40}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="poster-subtitle">副标题 / 称号</Label>
                <Input
                  id="poster-subtitle"
                  value={config.customSubtitle}
                  onChange={(e) => handleCustomTextChange('customSubtitle', e.target.value)}
                  placeholder="留空则自动生成或使用默认"
                  maxLength={48}
                />
              </div>
            </CardContent>
          </Card>

          {/* 颜色配置 */}
          <Card variant="outline">
            <CardHeader>
              <CardTitle>颜色设置</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="background-color">海报背景颜色</Label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    id="background-color"
                    value={config.backgroundColor}
                    onChange={(e) => handleBackgroundColorChange(e.target.value)}
                    className="border-input size-10 cursor-pointer rounded-md border"
                  />
                  <Input
                    value={config.backgroundColor}
                    onChange={(e) => handleBackgroundColorChange(e.target.value)}
                    className="flex-1 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="title-color">游戏标题颜色</Label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    id="title-color"
                    value={config.titleColor}
                    onChange={(e) => handleTitleColorChange(e.target.value)}
                    className="border-input size-10 cursor-pointer rounded-md border"
                  />
                  <Input
                    value={config.titleColor}
                    onChange={(e) => handleTitleColorChange(e.target.value)}
                    className="flex-1 text-sm"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 导出内容配置 */}
        </div>

        {/* 右栏：内容、布局与模板 */}
        <div className="space-y-6">
          <Card variant="outline">
            <CardHeader>
              <CardTitle>导出内容</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <Label>选择要导出的游戏信息</Label>
                <div className="grid grid-cols-2 gap-3">
                  {GAME_INFO_OPTIONS.map((option) => (
                    <div key={option.id} className="flex items-center gap-2">
                      <Checkbox
                        id={`game-info-${option.id}`}
                        checked={config.selectedGameInfo.includes(option.id)}
                        onCheckedChange={(checked) => handleGameInfoToggle(option.id, checked)}
                      />
                      <Label
                        htmlFor={`game-info-${option.id}`}
                        className="cursor-pointer text-sm font-normal"
                      >
                        {option.label}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 数量配置 */}
          <Card variant="outline">
            <CardHeader>
              <CardTitle>导出数量</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>导出的游戏数量</Label>
                  <span className="text-sm font-medium">{config.gameCount}</span>
                </div>
                <Slider
                  value={[config.gameCount]}
                  onValueChange={handleGameCountChange}
                  min={1}
                  max={10}
                  step={1}
                  className="py-2"
                />
              </div>
            </CardContent>
          </Card>

          {/* 布局与比例 */}
          <Card variant="outline">
            <CardHeader>
              <CardTitle>布局与比例</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="aspect-ratio-select">海报比例</Label>
                <Select value={config.aspectRatio} onValueChange={handleAspectRatioChange}>
                  <SelectTrigger id="aspect-ratio-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {POSTER_ASPECT_RATIOS.map((ratio) => (
                      <SelectItem key={ratio.value} value={ratio.value}>
                        {ratio.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>卡片圆角</Label>
                  <span className="text-sm font-medium">{config.cardRadius}px</span>
                </div>
                <Slider
                  value={[config.cardRadius]}
                  onValueChange={handleCardRadiusChange}
                  min={0}
                  max={24}
                  step={2}
                  className="py-2"
                />
              </div>
            </CardContent>
          </Card>

          {/* 模板选择 */}
          <Card variant="outline">
            <CardHeader>
              <CardTitle>模板选择</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Select value={config.templateId} onValueChange={handleTemplateChange}>
                <SelectTrigger>
                  <SelectValue placeholder="选择导出模板" />
                </SelectTrigger>
                <SelectContent>
                  {TEMPLATE_PRESETS.map((template) => (
                    <SelectItem key={template.id} value={template.id}>
                      {template.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* 当前模板专属样式 */}
          <TemplateStyleCard
            templateId={config.templateId}
            values={config.templateStyles[config.templateId]}
            onChange={handleTemplateStyleChange}
          />
        </div>
      </div>

      {/* 屏幕外专用导出节点，确保未打开预览弹窗时也可直接导出 */}
      {!isLoadingData && (
        <div aria-hidden="true" className="pointer-events-none fixed top-0 -left-[9999px]">
          <div ref={previewRef} className="w-fit">
            <TemplateComponent {...templateProps} />
          </div>
        </div>
      )}

      {/* 海报预览弹窗 */}
      <PosterPreviewDialog
        open={isPreviewOpen}
        onOpenChange={setIsPreviewOpen}
        isLoading={isLoadingData}
        isExporting={isExporting}
        onGenerate={handleGenerate}
      >
        <TemplateComponent {...templateProps} />
      </PosterPreviewDialog>
    </div>
  )
}
