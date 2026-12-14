import { PosterContentFit } from './poster-content-fit'
import { CoverImage, SparkleIcon } from './template-decorations'
import { DEFAULT_TEMPLATE_STYLE_OPTIONS } from './template-options'
import {
  adjustBrightness,
  getAnnualRankTitle,
  getPosterLayoutMeta,
  isLightColor,
  mixHex,
  normalizeTemplateData,
  resolveCardRadius,
  resolvePosterText,
  rgba,
  type TemplateProps,
} from './template-utils'

const TILT_MAP = {
  none: ['0deg', '0deg', '0deg'],
  soft: ['-3deg', '2.5deg', '-2deg'],
  playful: ['-6deg', '4.5deg', '-4.5deg'],
} as const

export function PolaroidTemplate({
  backgroundColor,
  titleColor,
  customEyebrow,
  customTitle,
  customSubtitle,
  aspectRatio = 'auto',
  cardRadius = 8,
  selectedGameInfo,
  gameCount,
  year,
  data,
  styleOptions,
}: TemplateProps<'polaroid'>) {
  const opts = { ...DEFAULT_TEMPLATE_STYLE_OPTIONS.polaroid, ...styleOptions }
  const layout = getPosterLayoutMeta(aspectRatio)
  const radius = resolveCardRadius(cardRadius)
  const { displayData, displayGames } = normalizeTemplateData(data, gameCount)
  const displayYear = year || new Date().getFullYear()
  const isLight = isLightColor(backgroundColor)
  const rose = opts.tapeColor
  const lavender = isLight ? '#7c3aed' : '#c4b5fd'
  const starGold = isLight ? '#d97706' : '#fde68a'
  const polaroidPaper = opts.paperColor
  const polaroidInk = isLightColor(polaroidPaper) ? '#1f2937' : '#f8fafc'
  const featuredGames = displayGames.slice(0, 3)
  const extraGames = displayGames.slice(3)
  const rankTitle = getAnnualRankTitle(displayData.totalHours)
  const rotations = TILT_MAP[opts.tiltIntensity]

  const headerAndStamp = (
    <div className="flex flex-col justify-between gap-3">
      <div className={layout.isLandscape ? 'space-y-1 text-left' : 'space-y-1 text-center'}>
        <p
          className="text-[10px] font-semibold tracking-[0.28em] uppercase"
          style={{ color: starGold }}
        >
          {resolvePosterText(customEyebrow, 'STARDUST MEMORY ALBUM')}
        </p>
        <h2 className="text-2xl font-extrabold tracking-wide" style={{ color: titleColor }}>
          {resolvePosterText(customTitle, `${displayYear} 星尘游戏手账`)}
        </h2>
        <p className="text-[11px]" style={{ color: titleColor, opacity: 0.72 }}>
          {resolvePosterText(
            customSubtitle,
            `✦ ${rankTitle.cn} · 共 ${displayData.totalHours} 小时旅程 ✦`,
          )}
        </p>
      </div>

      <div
        className="grid grid-cols-3 gap-2 p-2.5 text-center"
        style={{
          backgroundColor: isLight ? rgba('#ffffff', 0.72) : rgba('#ffffff', 0.09),
          border: `1px dashed ${rgba(starGold, 0.5)}`,
          borderRadius: radius.card,
        }}
      >
        <div>
          <p className="text-base font-extrabold" style={{ color: titleColor }}>
            {displayData.totalHours}h
          </p>
          <p className="text-[10px]" style={{ color: titleColor, opacity: 0.65 }}>
            总时长
          </p>
        </div>
        <div>
          <p className="text-base font-extrabold" style={{ color: rose }}>
            {displayData.totalPlayCount}
          </p>
          <p className="text-[10px]" style={{ color: titleColor, opacity: 0.65 }}>
            记录次数
          </p>
        </div>
        <div>
          <p className="text-base font-extrabold" style={{ color: starGold }}>
            ★ {displayData.averageRating}
          </p>
          <p className="text-[10px]" style={{ color: titleColor, opacity: 0.65 }}>
            平均评分
          </p>
        </div>
      </div>

      {layout.isLandscape && (
        <div
          className="flex items-center justify-between text-[10px]"
          style={{ color: titleColor, opacity: 0.65 }}
        >
          <span>HALORY · {displayYear}</span>
          {selectedGameInfo.includes('lastPlayed') && (
            <span>最近游玩 {displayData.lastPlayedDate || '-'}</span>
          )}
        </div>
      )}
    </div>
  )

  const photoWall = (
    <div className="flex flex-1 flex-col justify-center gap-3">
      {selectedGameInfo.includes('cover') && featuredGames.length > 0 && (
        <div className="flex items-center justify-center gap-2.5 py-1">
          {featuredGames.map((game, i) => (
            <div
              key={`${game.title}-pol-${i}`}
              className="relative flex-1 p-1.5 pb-2.5 shadow-xl"
              style={{
                backgroundColor: polaroidPaper,
                transform: `rotate(${rotations[i % rotations.length]}) translateY(${i === 1 ? '-5px' : '2px'})`,
                maxWidth: featuredGames.length === 1 ? '160px' : '120px',
                borderRadius: radius.small,
              }}
            >
              <div
                className="pointer-events-none absolute -top-2 left-1/2 h-3.5 w-10 -translate-x-1/2 rounded-[1px]"
                style={{
                  backgroundColor: i === 1 ? rgba(rose, 0.55) : rgba(lavender, 0.55),
                }}
              />
              <div
                className="relative overflow-hidden"
                style={{ aspectRatio: '3/4', borderRadius: radius.cover }}
              >
                <CoverImage
                  cover={game.cover}
                  title={game.title}
                  fallbackColor={polaroidInk}
                  fallbackBg="#e5e7eb"
                />
                <div
                  className="absolute top-1 left-1 rounded-full px-1.5 py-0.5 text-[8px] font-bold text-white"
                  style={{ backgroundColor: i === 0 ? '#db2777' : '#4f46e5' }}
                >
                  #{i + 1}
                </div>
              </div>
              <p
                className="mt-1 truncate text-center text-[10px] font-bold"
                style={{ color: polaroidInk }}
              >
                {game.title}
              </p>
              {selectedGameInfo.includes('playtime') && (
                <p className="text-center text-[9px]" style={{ color: '#6b7280' }}>
                  {game.playtime}h
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {selectedGameInfo.includes('cover') && extraGames.length > 0 && (
        <div
          className="p-2.5"
          style={{
            backgroundColor: isLight ? rgba('#ffffff', 0.65) : rgba('#ffffff', 0.08),
            border: `1px solid ${rgba(titleColor, 0.14)}`,
            borderRadius: radius.card,
          }}
        >
          <p
            className="mb-1.5 text-[10px] font-semibold tracking-[0.2em] uppercase"
            style={{ color: rose }}
          >
            MORE MEMORIES ({extraGames.length})
          </p>
          <div
            className="grid gap-1.5"
            style={{
              gridTemplateColumns: `repeat(${Math.min(layout.isLandscape ? 5 : 4, extraGames.length)}, 1fr)`,
            }}
          >
            {extraGames.map((game, i) => (
              <div
                key={`${game.title}-stamp-${i}`}
                className="p-1 shadow"
                style={{ backgroundColor: polaroidPaper, borderRadius: radius.small }}
              >
                <div
                  className="overflow-hidden"
                  style={{ aspectRatio: '3/4', borderRadius: radius.small }}
                >
                  <CoverImage
                    cover={game.cover}
                    title={game.title}
                    fallbackColor={polaroidInk}
                    fallbackBg="#e5e7eb"
                  />
                </div>
                {selectedGameInfo.includes('playtime') && (
                  <p
                    className="mt-0.5 truncate text-center text-[8px] font-semibold"
                    style={{ color: polaroidInk }}
                  >
                    {game.playtime}h
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )

  return (
    <div
      className="relative mx-auto flex flex-col justify-between overflow-hidden rounded-3xl p-5 shadow-2xl"
      style={{
        ...layout.containerStyle,
        backgroundColor,
        backgroundImage: `
          radial-gradient(circle at 18% 12%, ${rgba(rose, isLight ? 0.24 : 0.3)}, transparent 48%),
          radial-gradient(circle at 86% 24%, ${rgba(lavender, isLight ? 0.24 : 0.34)}, transparent 50%),
          radial-gradient(circle at 50% 90%, ${rgba(starGold, isLight ? 0.16 : 0.2)}, transparent 55%),
          linear-gradient(180deg, ${mixHex(backgroundColor, lavender, 0.14)} 0%, ${backgroundColor} 60%, ${adjustBrightness(backgroundColor, -12)} 100%)
        `,
      }}
    >
      {opts.showSparkles && (
        <>
          <div className="pointer-events-none absolute top-5 left-5 opacity-80">
            <SparkleIcon color={starGold} size={16} />
          </div>
          <div className="pointer-events-none absolute top-11 right-7 opacity-70">
            <SparkleIcon color={rose} size={12} />
          </div>
          <div className="pointer-events-none absolute right-5 bottom-16 opacity-65">
            <SparkleIcon color={lavender} size={14} />
          </div>
        </>
      )}

      <PosterContentFit
        isFixedRatio={layout.isFixedRatio}
        className={
          layout.isLandscape
            ? 'relative grid flex-1 grid-cols-12 gap-5'
            : 'relative flex flex-1 flex-col justify-between gap-3.5'
        }
      >
        <div className={layout.isLandscape ? 'col-span-5 flex flex-col justify-center' : ''}>
          {headerAndStamp}
        </div>
        <div
          className={
            layout.isLandscape
              ? 'col-span-7 flex flex-col justify-center'
              : 'flex flex-1 flex-col justify-between gap-3'
          }
        >
          {photoWall}
          {!layout.isLandscape && (
            <div
              className="flex items-center justify-between px-1 text-[10px]"
              style={{ color: titleColor, opacity: 0.65 }}
            >
              <span>HALORY · {displayYear}</span>
              {selectedGameInfo.includes('lastPlayed') && (
                <span>最近游玩 {displayData.lastPlayedDate || '-'}</span>
              )}
            </div>
          )}
        </div>
      </PosterContentFit>
    </div>
  )
}
