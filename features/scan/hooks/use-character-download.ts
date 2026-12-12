import { supportsCharacterDownload } from '../lib/scan-helpers'
import { useEnabledPlatforms } from '@/hooks/use-enabled-platforms'
import { isPlatformVisibilityKey } from '@/lib/settings/platform-visibility'
export function useCharacterDownload() {
  const { isPlatformEnabled, isLoading } = useEnabledPlatforms()
  return (provider: string) =>
    !isLoading &&
    supportsCharacterDownload(provider) &&
    isPlatformVisibilityKey(provider) &&
    isPlatformEnabled(provider, 'character-metadata')
}
