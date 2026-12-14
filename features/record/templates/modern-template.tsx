import { PosterContentFit } from './poster-content-fit'
import { CoverImage, SparkleIcon } from './template-decorations'
import { DEFAULT_TEMPLATE_STYLE_OPTIONS } from './template-options'
import {
  adjustBrightness,
  formatRank,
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

export function ModernTemplate({
  backgroundColor,
  titleColor,
  customEyebrow,
  customTitle,
  customSubtitle,
  aspectRatio = 'auto',
  cardRadius = 12,
  selectedGameInfo,
  gameCount,
  year,
  data,
  styleOptions,
}: TemplateProps<'modern'>) {
  const opts = { ...DEFAULT_TEMPLATE_STYLE_OPTIONS.modern, ...styleOptions }
  const layout = getPosterLayoutMeta(aspectRatio)
  const radius = resolveCardRadius(cardRadius)
  const { displayData, displayGames } = normalizeTemplateData(data, gameCount)
  const displayYear = year || new Date().getFullYear()
  const isLight = isLightColor(backgroundColor)
  const accentA = opts.auroraPrimary
  const accentB = opts.auroraSecondary
  const accentC = mixHex(accentA, '#38bdf8', 0.5)
  const cardBg = isLight ? rgba('#ffffff', 0.72) : rgba('#ffffff', 0.08)
  const cardBorder = isLight ? rgba('#0f172a', 0.1) : rgba('#ffffff', 0.14)
  const heroGame = displayGames[0]
  const subGames = displayGames.slice(1)
  const rankTitle = getAnnualRankTitle(displayData.totalHours)

  const leftZone = (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <SparkleIcon color={accentB} size={12} />
            <span
              className="text-[10px] font-bold tracking-[0.22em] uppercase"
              style={{ color: accentC }}
            >
              {resolvePosterText(customEyebrow, 'HALORY WRAPPED')}
            </span>
          </div>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight" style={{ color: titleColor }}>
            {resolvePosterText(customTitle, `${displayYear} 年度星轨`)}
          </h2>
        </div>
        {opts.showRankBadge && (
          <div
            className="shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold"
            style={{
              background: `linear-gradient(135deg, ${rgba(accentA, 0.32)}, ${rgba(accentB, 0.32)})`,
              border: `1px solid ${rgba('#ffffff', 0.25)}`,
              color: titleColor,
            }}
          >
            {resolvePosterText(customSubtitle, rankTitle.cn)}
          </div>
        )}
      </div>

      <div className="grid grid-cols-5 gap-2.5">
        {selectedGameInfo.includes('cover') && heroGame ? (
          <div
            className="relative col-span-3 overflow-hidden"
            style={{
              minHeight: layout.isLandscape ? '160px' : '186px',
              border: `1px solid ${cardBorder}`,
              borderRadius: radius.cover,
            }}
          >
            <CoverImage
              cover={heroGame.cover}
              title={heroGame.title}
              fallbackColor={titleColor}
              fallbackBg={cardBg}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0.28) 52%, rgba(0,0,0,0.88) 100%)',
              }}
            />
            <div
              className="absolute top-2 left-2 rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
              style={{ background: `linear-gradient(90deg, ${accentA}, ${accentB})` }}
            >
              #01 年度最爱
            </div>
            <div className="absolute inset-x-0 bottom-0 p-2.5 text-white">
              <p className="line-clamp-2 text-sm leading-snug font-bold">{heroGame.title}</p>
              <div className="mt-0.5 flex items-center justify-between text-[11px] opacity-90">
                <span>{heroGame.playtime}h</span>
                <span>占全年 {heroGame.ratio}%</span>
              </div>
            </div>
          </div>
        ) : (
          <div
            className="col-span-3 flex flex-col justify-between p-3.5"
            style={{
              backgroundColor: cardBg,
              border: `1px solid ${cardBorder}`,
              borderRadius: radius.card,
            }}
          >
            <span className="text-[11px] font-semibold" style={{ color: accentC }}>
              TOTAL PLAYTIME
            </span>
            <div>
              <p className="text-3xl font-black tracking-tight" style={{ color: titleColor }}>
                {displayData.totalHours}
              </p>
              <p className="text-xs" style={{ color: titleColor, opacity: 0.65 }}>
                年度累计游玩小时
              </p>
            </div>
          </div>
        )}

        <div className="col-span-2 flex flex-col gap-2">
          <div
            className="flex flex-1 flex-col justify-between p-2.5"
            style={{
              background: `linear-gradient(145deg, ${rgba(accentA, isLight ? 0.16 : 0.24)}, ${cardBg})`,
              border: `1px solid ${cardBorder}`,
              borderRadius: radius.card,
            }}
          >
            <span
              className="text-[10px] font-semibold tracking-wider uppercase"
              style={{ color: accentC }}
            >
              HOURS
            </span>
            <div>
              <p className="text-xl font-black tracking-tight" style={{ color: titleColor }}>
                {displayData.totalHours}
              </p>
              <p className="text-[10px]" style={{ color: titleColor, opacity: 0.65 }}>
                总时长(h)
              </p>
            </div>
          </div>

          <div className="grid flex-1 grid-cols-2 gap-2">
            <div
              className="flex flex-col justify-between p-2"
              style={{
                backgroundColor: cardBg,
                border: `1px solid ${cardBorder}`,
                borderRadius: radius.card,
              }}
            >
              <span className="text-[9px] font-semibold" style={{ color: accentB }}>
                RUNS
              </span>
              <p className="text-base font-extrabold" style={{ color: titleColor }}>
                {displayData.totalPlayCount}
              </p>
            </div>
            <div
              className="flex flex-col justify-between p-2"
              style={{
                backgroundColor: cardBg,
                border: `1px solid ${cardBorder}`,
                borderRadius: radius.card,
              }}
            >
              <span className="text-[9px] font-semibold" style={{ color: accentA }}>
                RATE
              </span>
              <p className="text-base font-extrabold" style={{ color: titleColor }}>
                {displayData.averageRating}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  const rightZone = (
    <div className="flex flex-1 flex-col justify-between gap-2.5">
      {selectedGameInfo.includes('playtime') && displayGames.length > 0 && (
        <div
          className="space-y-1.5 p-2.5"
          style={{
            backgroundColor: cardBg,
            border: `1px solid ${cardBorder}`,
            borderRadius: radius.card,
          }}
        >
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold" style={{ color: titleColor }}>
              时长分布 TOP {Math.min(4, displayGames.length)}
            </span>
            <span style={{ color: accentC }}>{displayData.totalHours}h TOTAL</span>
          </div>
          <div className="space-y-1">
            {displayGames.slice(0, 4).map((game, i) => (
              <div key={`${game.title}-bar-${i}`} className="space-y-0.5">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="max-w-[68%] truncate font-medium" style={{ color: titleColor }}>
                    {formatRank(i)} · {game.title}
                  </span>
                  <span style={{ color: titleColor, opacity: 0.72 }}>
                    {game.playtime}h ({game.ratio}%)
                  </span>
                </div>
                <div
                  className="h-1.5 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: rgba(titleColor, 0.1) }}
                >
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${game.barPercent}%`,
                      background: `linear-gradient(90deg, ${accentA}, ${accentB}, ${accentC})`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {selectedGameInfo.includes('cover') && subGames.length > 0 && (
        <div
          className="grid gap-2"
          style={{
            gridTemplateColumns: `repeat(${Math.min(layout.isLandscape ? 5 : 4, subGames.length)}, 1fr)`,
          }}
        >
          {subGames.map((game, i) => (
            <div
              key={`${game.title}-tile-${i}`}
              className="relative overflow-hidden"
              style={{
                aspectRatio: '3/4',
                border: `1px solid ${cardBorder}`,
                borderRadius: radius.cover,
              }}
            >
              <CoverImage
                cover={game.cover}
                title={game.title}
                fallbackColor={titleColor}
                fallbackBg={cardBg}
              />
              <div
                className="absolute inset-x-0 bottom-0 px-1 pt-3 pb-1 text-center text-[9px] font-semibold text-white"
                style={{ background: 'linear-gradient(180deg, transparent, rgba(0,0,0,0.82))' }}
              >
                {game.playtime}h
              </div>
            </div>
          ))}
        </div>
      )}

      <div
        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[11px]"
        style={{
          backgroundColor: cardBg,
          border: `1px solid ${cardBorder}`,
          borderRadius: radius.card,
          color: titleColor,
        }}
      >
        {selectedGameInfo.includes('lastPlayed') && (
          <span style={{ opacity: 0.8 }}>最近游玩 · {displayData.lastPlayedDate || '-'}</span>
        )}
        {selectedGameInfo.includes('rating') && (
          <span style={{ color: accentB }}>均分 {displayData.averageRating}</span>
        )}
        {selectedGameInfo.includes('totalPlayCount') && (
          <span style={{ opacity: 0.8 }}>{displayData.totalPlayCount} 次</span>
        )}
      </div>
    </div>
  )

  return (
    <div
      className="relative mx-auto flex flex-col overflow-hidden rounded-3xl p-5 shadow-2xl"
      style={{
        ...layout.containerStyle,
        backgroundColor,
        backgroundImage: `
          radial-gradient(circle at 12% 8%, ${rgba(accentA, isLight ? 0.28 : 0.42)}, transparent 48%),
          radial-gradient(circle at 92% 18%, ${rgba(accentB, isLight ? 0.24 : 0.34)}, transparent 46%),
          radial-gradient(circle at 50% 96%, ${rgba(accentC, isLight ? 0.22 : 0.3)}, transparent 52%),
          linear-gradient(160deg, ${mixHex(backgroundColor, accentA, 0.12)} 0%, ${backgroundColor} 55%, ${adjustBrightness(backgroundColor, -14)} 100%)
        `,
      }}
    >
      {opts.showDotGrid && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: isLight ? 0.12 : 0.16,
            backgroundImage: `radial-gradient(${rgba(titleColor, 0.35)} 1px, transparent 1px)`,
            backgroundSize: '18px 18px',
          }}
        />
      )}

      <PosterContentFit
        isFixedRatio={layout.isFixedRatio}
        className={
          layout.isLandscape
            ? 'relative grid flex-1 grid-cols-12 gap-5'
            : 'relative flex flex-1 flex-col justify-between gap-3.5'
        }
      >
        <div className={layout.isLandscape ? 'col-span-6 flex flex-col justify-between' : ''}>
          {leftZone}
        </div>
        <div
          className={
            layout.isLandscape
              ? 'col-span-6 flex flex-col justify-between'
              : 'flex flex-1 flex-col justify-between'
          }
        >
          {rightZone}
        </div>
      </PosterContentFit>
    </div>
  )
}
