import { useEffect, useState } from 'react'

import { Slider } from '@/components/ui/slider'
export const rail =
  'h-5 [&_[data-slot=slider-track]]:bg-white/30 [&_[data-slot=slider-range]]:bg-white [&_[data-slot=slider-thumb]]:size-3 [&_[data-slot=slider-thumb]]:border-white'

function clock(time: number) {
  const seconds = Math.floor(time)
  return [Math.floor(seconds / 3600) || null, Math.floor(seconds / 60) % 60, seconds % 60]
    .filter((n) => n !== null)
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
}

export function useTimeline(video: HTMLVideoElement) {
  const [time, update] = useState(0)
  const [duration, setDuration] = useState(0)
  useEffect(() => {
    const sync = () => {
      update(video.currentTime)
      setDuration(Number.isFinite(video.duration) ? video.duration : 0)
    }
    sync()
    video.addEventListener('timeupdate', sync)
    video.addEventListener('durationchange', sync)
    return () => {
      video.removeEventListener('timeupdate', sync)
      video.removeEventListener('durationchange', sync)
    }
  }, [video])
  return { time, duration, update }
}
export function Timeline({ video }: { video: HTMLVideoElement }) {
  const { time, duration, update } = useTimeline(video)
  return (
    <div className="flex items-center gap-3 px-1 text-xs tabular-nums">
      <span>{clock(time)}</span>
      <Slider
        className={rail}
        thumbLabel="播放进度"
        disabled={!duration}
        max={duration || 1}
        step={0.1}
        value={[Math.min(time, duration)]}
        onValueChange={([v]) => {
          video.currentTime = v
          update(v)
        }}
      />
      <span>{duration ? clock(duration) : '--:--'}</span>
    </div>
  )
}
