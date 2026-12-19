export { AboutSettings } from './components/about-settings'
export { GeneralSettings } from './components/general-settings'
export { MemoryMetadataSettings } from './components/memory-metadata-settings'
export { MemoryPlaybackSettings } from './components/memory-playback-settings'
export { default as PlatformSettings } from './components/platform-settings'
export { PlatformAccountSection } from './components/platform-account-section'
export type { PlatformProvider } from './components/platform-account-section'
export { default as DataSettings } from './components/data-settings'
export { default as SettingsNavigation } from './components/settings-navigation'
export { useSpoilerProtectionEditor } from './hooks/use-spoiler-protection-editor'
export {
  checkProjectUpdateApi,
  getVideoToolsApi,
  installVideoToolsApi,
  uninstallVideoToolsApi,
  probeVideoApi,
  cleanupUnusedResourcesApi,
  deleteLocalResourcesApi,
  getLocalResourcesApi,
} from './settings-api'
export type {
  DeleteLocalResourcesResult,
  LocalResourceItem,
  LocalResourcesResponse,
  LocalResourceSummary,
  ResourceCategory,
  ResourceCategorySummary,
} from './settings-api'

export { getPlatformVisibilityApi, savePlatformVisibilityApi } from './settings-api'
