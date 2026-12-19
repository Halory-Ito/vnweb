import { useState, useEffect } from 'react'

function useElapsedSeconds(started: number) {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000)
    return () => clearInterval(timer)
  }, [started])
  return seconds
}

export function VideoProbeProgress({ started }: { started: number }) {
  const seconds = useElapsedSeconds(started)
  return (
    <div className="space-y-2">
      <div className="flex justify-between gap-2 text-sm">
        <span>正在读取视频信息</span>
        <span>{seconds} 秒</span>
      </div>
      <progress aria-label="解析进度" className="accent-primary block h-2 w-full" />
    </div>
  )
}
