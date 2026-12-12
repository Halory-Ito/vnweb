import { OST_SOURCES } from '../lib/ost-tool-shared'
import { useEnabledPlatforms } from '@/hooks/use-enabled-platforms'
export function useOstSources() {
  const { isLoading, isPlatformEnabled } = useEnabledPlatforms()
  return OST_SOURCES.filter(
    (source) =>
      !isLoading &&
      isPlatformEnabled(source === 'netease' ? 'enhanced' : 'meting', 'music-service'),
  )
}
