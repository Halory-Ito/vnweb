import { PosterContentFit } from './poster-content-fit'
import { CornerFiligree, CoverImage, DiamondDivider } from './template-decorations'
import { DEFAULT_TEMPLATE_STYLE_OPTIONS } from './template-options'
import {
  adjustBrightness,
  formatRank,
  getAnnualRankTitle,
  getPosterLayoutMeta,
  isLightColor,
  normalizeTemplateData,
  resolveCardRadius,
  resolvePosterText,
  rgba,
  type TemplateProps,
} from './template-utils'

export type { TemplateProps }

export function ClassicTemplate({
  backgroundColor,
  titleColor,
  customEyebrow,
  customTitle,
  customSubtitle,
  aspectRatio = 'auto',
  cardRadius = 10,
  selectedGameInfo,
  gameCount,
  year,
  data,
  styleOptions,
}: TemplateProps<'classic'>) {
  const opts = { ...DEFAULT_TEMPLATE_STYLE_OPTIONS.classic, ...styleOptions }
  const layout = getPosterLayoutMeta(aspectRatio)
  const radius = resolveCardRadius(cardRadius)
  const { displayData, displayGames } = normalizeTemplateData(data, gameCount)
  const displayYear = year || new Date().getFullYear()
  const isLight = isLightColor(backgroundColor)
  const gold = opts.accentColor
  const goldSoft = adjustBrightness(gold, isLight ? -8 : 16)
  const surfaceBg = isLight ? rgba('#000000', 0.04) : rgba('#ffffff', 0.05)
  const surfaceBorder = rgba(gold, isLight ? 0.35 : 0.28)
  const heroGame = opts.showHeroSpotlight ? displayGames[0] : undefined
  const restGames = opts.showHeroSpotlight ? displayGames.slice(1) : displayGames
  const rankTitle = getAnnualRankTitle(displayData.totalHours)

  const headerAndStats = (
    <div className="space-y-3">
      <div className={layout.isLandscape ? 'space-y-1 text-left' : 'space-y-1.5 text-center'}>
        <p
          className="text-[10px] font-semibold tracking-[0.28em] uppercase"
          style={{ color: gold }}
        >
          {resolvePosterText(customEyebrow, 'HALORY · ANNUAL CHRONICLE')}
        </p>
        <h2 className="text-2xl font-bold tracking-wide" style={{ color: titleColor }}>
          {resolvePosterText(customTitle, `${displayYear} 典藏游戏年鉴`)}
        </h2>
        <p className="text-[11px] tracking-[0.18em]" style={{ color: goldSoft, opacity: 0.9 }}>
          {resolvePosterText(customSubtitle, `${rankTitle.cn} · ${rankTitle.en}`)}
        </p>
        <div className="pt-1">
          <DiamondDivider color={rgba(gold, 0.55)} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {[
          { value: `${displayData.totalHours}`, unit: 'HRS', label: '总时长' },
          { value: `${displayData.totalPlayCount}`, unit: 'RUNS', label: '游玩次数' },
          { value: `${displayData.averageRating}`, unit: 'AVG', label: '平均评分' },
        ].map((item) => (
          <div
            key={item.label}
            className="px-2 py-2 text-center"
            style={{
              backgroundColor: surfaceBg,
              border: `1px solid ${surfaceBorder}`,
              borderRadius: radius.card,
            }}
          >
            <div className="flex items-baseline justify-center gap-0.5">
              <span className="text-lg font-bold tracking-tight" style={{ color: titleColor }}>
                {item.value}
              </span>
              <span className="text-[9px] font-semibold" style={{ color: gold }}>
                {item.unit}
              </span>
            </div>
            <p className="mt-0.5 text-[10px]" style={{ color: titleColor, opacity: 0.65 }}>
              {item.label}
            </p>
          </div>
        ))}
      </div>

      {selectedGameInfo.includes('cover') && heroGame && (
        <div
          className="relative flex gap-3 overflow-hidden p-2.5"
          style={{
            background: `linear-gradient(135deg, ${rgba(gold, isLight ? 0.14 : 0.16)} 0%, ${surfaceBg} 100%)`,
            border: `1px solid ${rgba(gold, 0.45)}`,
            borderRadius: radius.card,
          }}
        >
          <div
            className="relative shrink-0 overflow-hidden shadow-lg"
            style={{
              width: layout.isLandscape ? '66px' : '74px',
              aspectRatio: '3/4',
              border: `1.5px solid ${gold}`,
              borderRadius: radius.cover,
            }}
          >
            <CoverImage
              cover={heroGame.cover}
              title={heroGame.title}
              fallbackColor={titleColor}
              fallbackBg={rgba(gold, 0.18)}
            />
            <div
              className="absolute top-1 left-1 px-1.5 py-0.5 text-[9px] font-bold"
              style={{ backgroundColor: gold, color: '#14110b', borderRadius: radius.small }}
            >
              NO.1
            </div>
          </div>
          <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
            <div>
              <p
                className="text-[10px] font-semibold tracking-[0.2em] uppercase"
                style={{ color: gold }}
              >
                GAME OF THE YEAR
              </p>
              <p
                className="mt-0.5 line-clamp-2 text-sm leading-snug font-bold"
                style={{ color: titleColor }}
              >
                {heroGame.title}
              </p>
              {heroGame.developer && (
                <p
                  className="mt-0.5 truncate text-[11px]"
                  style={{ color: titleColor, opacity: 0.6 }}
                >
                  {heroGame.developer}
                </p>
              )}
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span style={{ color: goldSoft }}>{heroGame.playtime} 小时</span>
                <span style={{ color: titleColor, opacity: 0.7 }}>占比 {heroGame.ratio}%</span>
              </div>
              <div
                className="h-1.5 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: rgba(titleColor, 0.14) }}
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.max(10, heroGame.ratio || 0)}%`,
                    background: `linear-gradient(90deg, ${gold}, ${goldSoft})`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )

  const gallerySection = (
    <div className="flex min-h-0 flex-1 flex-col justify-between gap-2.5">
      {selectedGameInfo.includes('cover') && restGames.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold tracking-[0.16em] uppercase" style={{ color: gold }}>
              TOP {displayGames.length} GALLERY
            </span>
            <span style={{ color: titleColor, opacity: 0.55 }}>按游玩时长排序</span>
          </div>
          <div
            className="grid gap-2"
            style={{
              gridTemplateColumns: `repeat(${layout.galleryColumns(restGames.length)}, 1fr)`,
            }}
          >
            {restGames.map((game, i) => (
              <div
                key={`${game.title}-${i}`}
                className="relative overflow-hidden"
                style={{
                  aspectRatio: '3/4',
                  border: `1px solid ${surfaceBorder}`,
                  borderRadius: radius.cover,
                }}
              >
                <CoverImage
                  cover={game.cover}
                  title={game.title}
                  fallbackColor={titleColor}
                  fallbackBg={surfaceBg}
                />
                <div
                  className="absolute top-1 left-1 px-1 py-0.5 text-[9px] font-bold"
                  style={{
                    backgroundColor: rgba('#0d0b08', 0.78),
                    color: goldSoft,
                    borderRadius: radius.small,
                  }}
                >
                  #{formatRank(opts.showHeroSpotlight ? i + 1 : i)}
                </div>
                <div
                  className="absolute inset-x-0 bottom-0 px-1.5 pt-4 pb-1"
                  style={{ background: 'linear-gradient(180deg, transparent, rgba(0,0,0,0.85))' }}
                >
                  <p className="truncate text-[10px] font-medium text-white">{game.title}</p>
                  {selectedGameInfo.includes('playtime') && (
                    <p className="text-[9px]" style={{ color: goldSoft }}>
                      {game.playtime}h
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div
        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[11px]"
        style={{
          backgroundColor: surfaceBg,
          border: `1px solid ${surfaceBorder}`,
          borderRadius: radius.card,
        }}
      >
        {selectedGameInfo.includes('lastPlayed') && (
          <span style={{ color: titleColor, opacity: 0.8 }}>
            最近游玩 {displayData.lastPlayedDate || '-'}
          </span>
        )}
        {selectedGameInfo.includes('rating') && (
          <span style={{ color: goldSoft }}>★ {displayData.averageRating}</span>
        )}
        {selectedGameInfo.includes('totalPlayCount') && (
          <span style={{ color: titleColor, opacity: 0.8 }}>
            {displayData.totalPlayCount} 次记录
          </span>
        )}
      </div>
    </div>
  )

  return (
    <div
      className="relative mx-auto flex flex-col overflow-hidden rounded-2xl p-5 shadow-2xl"
      style={{
        ...layout.containerStyle,
        backgroundColor,
        backgroundImage: `
          radial-gradient(ellipse 80% 45% at 50% 0%, ${rgba(gold, isLight ? 0.16 : 0.2)}, transparent 70%),
          radial-gradient(ellipse 65% 40% at 85% 95%, ${rgba(gold, isLight ? 0.12 : 0.14)}, transparent 70%),
          linear-gradient(180deg, ${adjustBrightness(backgroundColor, isLight ? 4 : 6)} 0%, ${backgroundColor} 50%, ${adjustBrightness(backgroundColor, -10)} 100%)
        `,
      }}
    >
      {opts.showFiligree && (
        <>
          <div
            className="pointer-events-none absolute inset-2.5 rounded-xl"
            style={{ border: `1px solid ${rgba(gold, 0.32)}` }}
          />
          <CornerFiligree color={gold} position="tl" />
          <CornerFiligree color={gold} position="tr" />
          <CornerFiligree color={gold} position="bl" />
          <CornerFiligree color={gold} position="br" />
        </>
      )}

      {opts.showWatermark && (
        <div
          className="pointer-events-none absolute top-4 right-5 text-7xl font-black tracking-tighter select-none"
          style={{ color: rgba(gold, isLight ? 0.09 : 0.07), lineHeight: 1 }}
        >
          {displayYear}
        </div>
      )}

      <PosterContentFit
        isFixedRatio={layout.isFixedRatio}
        className={
          layout.isLandscape
            ? 'relative grid flex-1 grid-cols-12 gap-5 px-2 py-2'
            : 'relative flex flex-1 flex-col justify-between gap-4 px-2 py-2'
        }
      >
        <div className={layout.isLandscape ? 'col-span-5 flex flex-col justify-between' : ''}>
          {headerAndStats}
        </div>
        <div
          className={
            layout.isLandscape
              ? 'col-span-7 flex flex-col justify-between'
              : 'flex flex-1 flex-col justify-between'
          }
        >
          {gallerySection}
        </div>
      </PosterContentFit>
    </div>
  )
}
