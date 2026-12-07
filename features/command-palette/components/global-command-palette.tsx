'use client'

import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from '@/components/ui/command'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Spinner } from '@/components/ui/spinner'
import { CommandPaletteResults } from '@/features/command-palette/components/command-palette-results'
import { useCommandPalette } from '@/features/command-palette/hooks/use-command-palette'

export function GlobalCommandPalette() {
  const {
    open,
    query,
    debouncedQuery,
    setQuery,
    handleCompositionStart,
    handleCompositionEnd,
    handleOpenChange,
    data,
    isSearching,
    isDebouncing,
    quickActions,
    navigationItems,
    settingsItems,
    hasAnyResults,
    navigate,
  } = useCommandPalette()

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="w-[calc(100vw-2rem)] overflow-hidden p-0 sm:max-w-xl"
      >
        <DialogHeader className="sr-only">
          <DialogTitle>全局命令面板</DialogTitle>
          <DialogDescription>搜索游戏、角色、回忆、攻略、OST、台词或执行快捷操作</DialogDescription>
        </DialogHeader>
        <Command
          shouldFilter={false}
          className="[&_[cmdk-group-heading]]:text-muted-foreground **:data-[slot=command-input-wrapper]:h-12 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group]]:px-2 [&_[cmdk-group]:not([hidden])_~[cmdk-group]]:pt-0 [&_[cmdk-input-wrapper]_svg]:size-4 [&_[cmdk-input]]:h-12 [&_[cmdk-item]]:px-2 [&_[cmdk-item]]:py-2.5 [&_[cmdk-item]_svg]:size-4"
        >
          <div className="relative">
            <CommandInput
              value={query}
              onValueChange={setQuery}
              onCompositionStart={handleCompositionStart}
              onCompositionEnd={(event) => handleCompositionEnd(event.currentTarget.value)}
              placeholder="搜索游戏、角色、回忆、攻略、OST、台词或命令..."
            />
            {isSearching && (
              <Spinner
                aria-hidden="true"
                className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
              />
            )}
          </div>

          <CommandList className="max-h-[min(65vh,420px)]">
            {!hasAnyResults && !isSearching && !isDebouncing && (
              <div className="text-muted-foreground py-8 text-center text-sm">未找到匹配结果</div>
            )}

            <CommandPaletteResults query={debouncedQuery} data={data} onNavigate={navigate} />

            {quickActions.length > 0 && (
              <CommandGroup heading="快捷操作">
                {quickActions.map((action) => {
                  const Icon = action.icon
                  return (
                    <CommandItem key={action.id} value={action.id} onSelect={action.onSelect}>
                      <Icon />
                      <span className="min-w-0 flex-1 truncate">{action.label}</span>
                      {action.badge && (
                        <CommandShortcut className="tracking-normal">
                          {action.badge}
                        </CommandShortcut>
                      )}
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            )}

            {navigationItems.length > 0 && (
              <CommandGroup heading="页面导航">
                {navigationItems.map((item) => {
                  const Icon = item.icon
                  return (
                    <CommandItem key={item.id} value={item.id} onSelect={() => navigate(item.href)}>
                      <Icon />
                      <span>{item.label}</span>
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            )}

            {settingsItems.length > 0 && (
              <CommandGroup heading="系统设置">
                {settingsItems.map((item) => {
                  const Icon = item.icon
                  return (
                    <CommandItem key={item.id} value={item.id} onSelect={() => navigate(item.href)}>
                      <Icon />
                      <span>{item.label}</span>
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
