'use client'

import {
  BookOpenIcon,
  ClockIcon,
  Gamepad2Icon,
  HistoryIcon,
  MapIcon,
  MusicIcon,
  TextQuoteIcon,
  UsersIcon,
} from 'lucide-react'

import { CommandGroup, CommandItem, CommandShortcut } from '@/components/ui/command'
import { RECENT_VISIT_TYPE_LABEL } from '@/features/command-palette/lib/command-palette-config'

import type { CommandPaletteSearchResult } from '@/features/command-palette/command-palette-api'

type CommandPaletteResultsProps = {
  query: string
  data: CommandPaletteSearchResult | undefined
  onNavigate: (href: string) => void
}

export function CommandPaletteResults({ query, data, onNavigate }: CommandPaletteResultsProps) {
  if (!data) return null

  if (!query.trim()) {
    return (
      <>
        {data.recentGames.length > 0 && (
          <CommandGroup heading="最近游玩">
            {data.recentGames.map((game) => (
              <CommandItem
                key={`recent-game-${game.id}`}
                value={`recent-game-${game.id}`}
                onSelect={() => onNavigate(game.href)}
              >
                <ClockIcon />
                <span className="min-w-0 flex-1 truncate">{game.title}</span>
                {game.developer && (
                  <CommandShortcut className="max-w-32 truncate tracking-normal">
                    {game.developer}
                  </CommandShortcut>
                )}
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {data.recentVisits.length > 0 && (
          <CommandGroup heading="最近访问">
            {data.recentVisits.map((visit) => (
              <CommandItem
                key={`recent-visit-${visit.id}`}
                value={`recent-visit-${visit.id}`}
                onSelect={() => onNavigate(visit.href)}
              >
                <HistoryIcon />
                <span className="min-w-0 flex-1 truncate">{visit.title}</span>
                <CommandShortcut className="tracking-normal">
                  {RECENT_VISIT_TYPE_LABEL[visit.type] ?? visit.type}
                </CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </>
    )
  }

  return (
    <>
      {data.games.length > 0 && (
        <CommandGroup heading="游戏">
          {data.games.map((game) => (
            <CommandItem
              key={`game-${game.id}`}
              value={`game-${game.id}`}
              onSelect={() => onNavigate(game.href)}
            >
              <Gamepad2Icon />
              <span className="min-w-0 flex-1 truncate">{game.title}</span>
              {game.developer && (
                <CommandShortcut className="max-w-36 truncate tracking-normal">
                  {game.developer}
                </CommandShortcut>
              )}
            </CommandItem>
          ))}
        </CommandGroup>
      )}

      {data.characters.length > 0 && (
        <CommandGroup heading="角色">
          {data.characters.map((character) => (
            <CommandItem
              key={`character-${character.id}`}
              value={`character-${character.id}`}
              onSelect={() => onNavigate(character.href)}
            >
              <UsersIcon />
              <span className="min-w-0 flex-1 truncate">{character.name}</span>
              <CommandShortcut className="max-w-36 truncate tracking-normal">
                {character.gameTitle}
              </CommandShortcut>
            </CommandItem>
          ))}
        </CommandGroup>
      )}

      {data.memories.length > 0 && (
        <CommandGroup heading="回忆">
          {data.memories.map((memory) => (
            <CommandItem
              key={`memory-${memory.id}`}
              value={`memory-${memory.id}`}
              onSelect={() => onNavigate(memory.href)}
            >
              <BookOpenIcon />
              <span className="min-w-0 flex-1 truncate">{memory.title}</span>
              <CommandShortcut className="max-w-36 truncate tracking-normal">
                {memory.gameTitle}
              </CommandShortcut>
            </CommandItem>
          ))}
        </CommandGroup>
      )}

      {data.guides.length > 0 && (
        <CommandGroup heading="攻略">
          {data.guides.map((guide) => (
            <CommandItem
              key={`guide-${guide.id}`}
              value={`guide-${guide.id}`}
              onSelect={() => onNavigate(guide.href)}
            >
              <MapIcon />
              <span className="min-w-0 flex-1 truncate">{guide.name}</span>
              <CommandShortcut className="max-w-36 truncate tracking-normal">
                {guide.gameTitle}
              </CommandShortcut>
            </CommandItem>
          ))}
        </CommandGroup>
      )}

      {data.osts.length > 0 && (
        <CommandGroup heading="OST">
          {data.osts.map((ost) => (
            <CommandItem
              key={`ost-${ost.id}`}
              value={`ost-${ost.id}`}
              onSelect={() => onNavigate(ost.href)}
            >
              <MusicIcon />
              <span className="min-w-0 flex-1 truncate">{ost.name}</span>
              <CommandShortcut className="max-w-36 truncate tracking-normal">
                {ost.gameTitle}
              </CommandShortcut>
            </CommandItem>
          ))}
        </CommandGroup>
      )}

      {data.quotes.length > 0 && (
        <CommandGroup heading="台词摘录">
          {data.quotes.map((quote) => (
            <CommandItem
              key={`quote-${quote.id}`}
              value={`quote-${quote.id}`}
              onSelect={() => onNavigate(quote.href)}
            >
              <TextQuoteIcon />
              <span className="min-w-0 flex-1 truncate">{quote.content}</span>
              <CommandShortcut className="max-w-36 truncate tracking-normal">
                {quote.gameTitle}
              </CommandShortcut>
            </CommandItem>
          ))}
        </CommandGroup>
      )}
    </>
  )
}
