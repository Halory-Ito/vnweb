import { PosterContentFit } from './poster-content-fit'
import { CoverImage } from './template-decorations'
import { DEFAULT_TEMPLATE_STYLE_OPTIONS } from './template-options'
import {
  adjustBrightness,
  formatRank,
  getPosterLayoutMeta,
  isLightColor,
  normalizeTemplateData,
  resolveCardRadius,
  resolvePosterText,
  rgba,
  type TemplateProps,
} from './template-utils'

export function EditorialTemplate({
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
}: TemplateProps<'editorial'>) {
  const opts = { ...DEFAULT_TEMPLATE_STYLE_OPTIONS.editorial, ...styleOptions }
  const layout = getPosterLayoutMeta(aspectRatio)
  const radius = resolveCardRadius(cardRadius)
  const { displayData, displayGames, topTags } = normalizeTemplateData(data, gameCount)
  const displayYear = year || new Date().getFullYear()
  const isLight = isLightColor(backgroundColor)
  const crimson = opts.accentColor
  const issueBadge = opts.issueLabel.trim() || `VOL.${String(displayYear).slice(-2)}`
  const lineColor = rgba(titleColor, isLight ? 0.16 : 0.18)
  const cardBg = isLight ? rgba('#000000', 0.04) : rgba('#ffffff', 0.05)
  const heroGame = displayGames[0]
  const visibleRows = layout.isLandscape ? displayGames.slice(0, 6) : displayGames

  const coverBanner = (
    <div
      className="relative overflow-hidden"
      style={layout.isLandscape ? { height: '100%', minHeight: '260px' } : { height: '210px' }}
    >
      {selectedGameInfo.includes('cover') && heroGame?.cover ? (
        <img
          src={heroGame.cover}
          alt={heroGame.title}
          crossOrigin="anonymous"
          className="h-full w-full object-cover"
        />
      ) : (
        <div
          className="h-full w-full"
          style={{
            background: `linear-gradient(135deg, ${crimson} 0%, ${adjustBrightness(backgroundColor, 12)} 60%, ${backgroundColor} 100%)`,
          }}
        />
      )}

      <div
        className="absolute inset-0"
        style={{
          background: layout.isLandscape
            ? `linear-gradient(90deg, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.2) 60%, ${backgroundColor} 100%), linear-gradient(180deg, rgba(0,0,0,0.45) 0%, transparent 45%, rgba(0,0,0,0.8) 100%)`
            : `linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.18) 40%, ${backgroundColor} 100%)`,
        }}
      />

      <div className="absolute inset-x-0 top-0 flex items-start justify-between p-4 text-white">
        <div>
          <p className="text-[10px] font-bold tracking-[0.34em] uppercase opacity-90">
            {resolvePosterText(customEyebrow, 'HALORY MAGAZINE')}
          </p>
          <h2 className="mt-0.5 text-2xl leading-none font-black tracking-tight">
            {resolvePosterText(customTitle, `ANNUAL ${displayYear}`)}
          </h2>
        </div>
        <div
          className="px-2 py-1 text-center text-[10px] font-bold tracking-widest"
          style={{ backgroundColor: crimson, color: '#ffffff', borderRadius: radius.small }}
        >
          {issueBadge}
        </div>
      </div>

      {opts.showCoverStory && heroGame && (
        <div className="absolute inset-x-0 bottom-3 px-4">
          <div className="flex items-center gap-2">
            <span
              className="px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-white uppercase"
              style={{ backgroundColor: crimson, borderRadius: radius.small }}
            >
              {resolvePosterText(customSubtitle, 'COVER STORY')}
            </span>
            <span
              className="text-[11px] font-medium"
              style={{ color: layout.isLandscape ? '#ffffff' : titleColor, opacity: 0.85 }}
            >
              {heroGame.playtime}h · 占比 {heroGame.ratio}%
            </span>
          </div>
          <p
            className="mt-1 truncate text-base font-extrabold tracking-tight"
            style={{ color: layout.isLandscape ? '#ffffff' : titleColor }}
          >
            {heroGame.title}
          </p>
        </div>
      )}
    </div>
  )

  const contentBody = (
    <div className="flex flex-1 flex-col justify-between gap-3 p-4">
      <div className="space-y-3">
        <div
          className="grid grid-cols-3 gap-2 py-2.5 text-center"
          style={{ borderTop: `1px solid ${lineColor}`, borderBottom: `1px solid ${lineColor}` }}
        >
          <div>
            <p className="text-xl font-black tracking-tight" style={{ color: titleColor }}>
              {displayData.totalHours}
            </p>
            <p
              className="text-[10px] tracking-widest uppercase"
              style={{ color: titleColor, opacity: 0.55 }}
            >
              总时长(H)
            </p>
          </div>
          <div
            style={{ borderLeft: `1px solid ${lineColor}`, borderRight: `1px solid ${lineColor}` }}
          >
            <p className="text-xl font-black tracking-tight" style={{ color: crimson }}>
              {displayData.averageRating}
            </p>
            <p
              className="text-[10px] tracking-widest uppercase"
              style={{ color: titleColor, opacity: 0.55 }}
            >
              平均评分
            </p>
          </div>
          <div>
            <p className="text-xl font-black tracking-tight" style={{ color: titleColor }}>
              {displayData.totalPlayCount}
            </p>
            <p
              className="text-[10px] tracking-widest uppercase"
              style={{ color: titleColor, opacity: 0.55 }}
            >
              游玩次数
            </p>
          </div>
        </div>

        {opts.showTopTags && topTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {topTags.map((tag) => (
              <span
                key={tag}
                className="rounded-full px-2.5 py-0.5 text-[10px] font-medium"
                style={{
                  backgroundColor: cardBg,
                  border: `1px solid ${lineColor}`,
                  color: titleColor,
                }}
              >
                # {tag}
              </span>
            ))}
          </div>
        )}

        {visibleRows.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-bold tracking-[0.2em] uppercase">
              <span style={{ color: crimson }}>INDEX // TOP {displayGames.length}</span>
              <span style={{ color: titleColor, opacity: 0.5 }}>PLAYTIME</span>
            </div>

            <div className="space-y-1">
              {visibleRows.map((game, i) => (
                <div
                  key={`${game.title}-idx-${i}`}
                  className="flex items-center gap-2 p-1.5"
                  style={{
                    backgroundColor: i === 0 ? rgba(crimson, 0.1) : cardBg,
                    borderRadius: radius.card,
                  }}
                >
                  <span
                    className="w-5 shrink-0 text-center text-xs font-black"
                    style={{ color: i < 3 ? crimson : rgba(titleColor, 0.5) }}
                  >
                    {formatRank(i)}
                  </span>
                  {selectedGameInfo.includes('cover') && (
                    <div
                      className="shrink-0 overflow-hidden"
                      style={{
                        width: '28px',
                        height: '36px',
                        border: `1px solid ${lineColor}`,
                        borderRadius: radius.small,
                      }}
                    >
                      <CoverImage
                        cover={game.cover}
                        title={game.title}
                        fallbackColor={titleColor}
                        fallbackBg={cardBg}
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold" style={{ color: titleColor }}>
                      {game.title}
                    </p>
                    <div
                      className="mt-1 h-1 w-full overflow-hidden rounded-full"
                      style={{ backgroundColor: rgba(titleColor, 0.1) }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${game.barPercent}%`,
                          backgroundColor: i === 0 ? crimson : rgba(titleColor, 0.55),
                        }}
                      />
                    </div>
                  </div>
                  {selectedGameInfo.includes('playtime') && (
                    <span className="shrink-0 text-xs font-bold" style={{ color: titleColor }}>
                      {game.playtime}h
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div
        className="flex items-center justify-between pt-1 text-[10px]"
        style={{ color: titleColor, opacity: 0.55 }}
      >
        <span>HALORY EDITION · {displayYear}</span>
        {selectedGameInfo.includes('lastPlayed') && (
          <span>UPDATED {displayData.lastPlayedDate || '-'}</span>
        )}
      </div>
    </div>
  )

  return (
    <div
      className="relative mx-auto flex flex-col overflow-hidden rounded-2xl shadow-2xl"
      style={{
        ...layout.containerStyle,
        backgroundColor,
        border: `1px solid ${lineColor}`,
      }}
    >
      <PosterContentFit
        isFixedRatio={layout.isFixedRatio}
        className={layout.isLandscape ? 'grid flex-1 grid-cols-12' : 'flex flex-1 flex-col'}
      >
        <div className={layout.isLandscape ? 'col-span-5' : ''}>{coverBanner}</div>
        <div className={layout.isLandscape ? 'col-span-7 flex flex-col' : 'flex flex-1 flex-col'}>
          {contentBody}
        </div>
      </PosterContentFit>
    </div>
  )
}
