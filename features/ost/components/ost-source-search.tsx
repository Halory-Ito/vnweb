import { METING_SERVERS } from '../meting-types'
import { OstSourceQuery } from './ost-source-query'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import type { useOstForm } from '../hooks/use-ost-form'
import type { OstService } from '../lib/ost-utils'
import type { MetingServer } from '../meting-types'

export function OstSourceSearch({
  state,
  disabled,
}: {
  state: ReturnType<typeof useOstForm>
  disabled: boolean
}) {
  const { setForm, service, setService, server, setServer, mode, setMode, resetResults } = state
  const isBusy = disabled || state.isBusy
  const lockNetease = mode === 'search' || mode === 'playlist' || mode === 'collection'

  return (
    <div className="space-y-4">
      <div className="grid gap-x-3 gap-y-4 sm:grid-cols-3">
        <div className="min-w-0 space-y-2">
          <Label htmlFor="ost-service">{mode === 'search' ? '曲目数据服务' : '数据服务'}</Label>
          <Select
            value={service || undefined}
            disabled={isBusy || state.availableServices.length === 0}
            onValueChange={(value) => {
              const nextService = value as OstService
              resetResults()
              setService(nextService)
              if (nextService === 'enhanced-api') {
                setServer('netease')
              }
            }}
          >
            <SelectTrigger id="ost-service" className="w-full">
              <SelectValue placeholder="未开启音乐服务" />
            </SelectTrigger>
            <SelectContent>
              {state.availableServices.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-0 space-y-2">
          <Label htmlFor="ost-platform">音乐平台</Label>
          <Select
            value={lockNetease ? 'netease' : server}
            disabled={isBusy || lockNetease || !service || service === 'enhanced-api'}
            onValueChange={(value) => {
              resetResults()
              setServer(value as MetingServer)
            }}
          >
            <SelectTrigger id="ost-platform" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(METING_SERVERS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-0 space-y-2">
          <Label htmlFor="ost-mode">读取方式</Label>
          <Select
            value={mode}
            disabled={isBusy}
            onValueChange={(value) => {
              resetResults()
              setMode(value as 'search' | 'album' | 'playlist' | 'collection')
              setForm((prev) => ({ ...prev, searchKeyword: '' }))
              if (value === 'playlist' || value === 'collection') setServer('netease')
            }}
          >
            <SelectTrigger id="ost-mode" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="search">专辑关键词搜索</SelectItem>
              <SelectItem value="album">专辑 ID</SelectItem>
              <SelectItem value="playlist">用户歌单</SelectItem>
              <SelectItem value="collection">用户收藏的专辑</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <OstSourceQuery state={state} disabled={disabled} />
    </div>
  )
}
