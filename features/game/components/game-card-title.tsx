import { useGameCardTitleColor } from '../hooks/use-game-card-title-color'

export default function GameCardTitle({ title, status }: Pick<GameCardProps, 'title' | 'status'>) {
  const color = useGameCardTitleColor(status)
  return (
    <div className="mt-2.5 w-full px-1">
      <h3
        className="line-clamp-2 text-center text-sm leading-5 font-medium wrap-anywhere"
        style={{ color }}
        title={title}
      >
        {title}
      </h3>
    </div>
  )
}
