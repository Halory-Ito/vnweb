'use client'
import { useMemo, useState } from 'react'

import { useEnabledPlatforms } from '@/hooks/use-enabled-platforms'
import { getManualSearchProviderOptions } from '@/lib/providers'
import { isMetadataProvider } from '@/lib/settings/platform-visibility'

const options = getManualSearchProviderOptions().flatMap(({ value, label }) =>
  isMetadataProvider(value) ? [{ value, label }] : [],
)

export function useMetadataProviders() {
  const { isPlatformEnabled, isLoading } = useEnabledPlatforms()
  const enabledProviders = useMemo(
    () =>
      isLoading ? [] : options.filter((item) => isPlatformEnabled(item.value, 'game-metadata')),
    [isLoading, isPlatformEnabled],
  )
  const [provider, setProvider] = useState('')
  const activeProvider =
    enabledProviders.find((item) => item.value === provider)?.value ??
    enabledProviders[0]?.value ??
    ''
  return { isLoading, enabledProviders, activeProvider, setProvider, isPlatformEnabled }
}
