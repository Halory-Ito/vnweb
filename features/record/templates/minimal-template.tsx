import { PosterContentFit } from './poster-content-fit'
import { BarcodeSvg, CoverImage } from './template-decorations'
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

export function MinimalTemplate({
  backgroundColor,
  titleColor,
  customEyebrow,
  customTitle,
  customSubtitle,
  aspectRatio = 'auto',
  cardRadius = 6,
  selectedGameInfo,
  gameCount,
  year,
  data,
  styleOptions,
}: TemplateProps<'minimal'>) {
  const opts = { ...DEFAULT_TEMPLATE_STYLE_OPTIONS.minimal, ...styleOptions }
  const layout = getPosterLayoutMeta(aspectRatio)
  const radius = resolveCardRadius(cardRadius)
  const { displayData, displayGames } = normalizeTemplateData(data, gameCount)
  const displayYear = year || new Date().getFullYear()
  const isLight = isLightColor(backgroundColor)
  const lineColor = rgba(titleColor, isLight ? 0.22 : 0.2)
  const mutedColor = rgba(titleColor, 0.58)
  const filmBg = isLight ? rgba('#000000', 0.06) : rgba('#ffffff', 0.06)
  const notchColor = adjustBrightness(backgroundColor, isLight ? -16 : -28)
  const serialSeed = Math.round(displayYear + displayData.totalHours * 10)
  const ticketPrefix = opts.ticketCode.trim().toUpperCase() || 'HLR'

  const filmStrip = selectedGameInfo.includes('cover') && displayGames.length > 0 && (
    <div className={layout.isLandscape ? 'flex flex-1 flex-col justify-center p-4' : 'px-5 py-3.5'}>
      <div className="mb-2 flex items-center justify-between text-[10px] tracking-[0.18em] uppercase">
        <span style={{ color: mutedColor }}>35MM SELECTION · TOP {displayGames.length}</span>
        <span style={{ color: mutedColor }}>
          FRAME 01A - {formatRank(displayGames.length - 1)}A
        </span>
      </div>

      <div
        className="p-2.5"
        style={{
          backgroundColor: filmBg,
          border: `1px solid ${lineColor}`,
          borderRadius: radius.card,
        }}
      >
        {opts.showFilmSprockets && (
          <div className="mb-2 flex justify-between px-1">
            {Array.from({ length: 12 }).map((_, idx) => (
              <div
                key={`top-${idx}`}
                className="h-1.5 w-2.5 rounded-[1px]"
                style={{ backgroundColor: rgba(titleColor, 0.22) }}
              />
            ))}
          </div>
        )}

        <div
          className="grid gap-2"
          style={{
            gridTemplateColumns: `repeat(${layout.galleryColumns(displayGames.length)}, 1fr)`,
          }}
        >
          {displayGames.map((game, i) => (
            <div key={`${game.title}-film-${i}`} className="space-y-1">
              <div
                className="relative overflow-hidden"
                style={{
                  aspectRatio: '3/4',
                  border: `1px solid ${lineColor}`,
                  borderRadius: radius.cover,
                }}
              >
                <CoverImage
                  cover={game.cover}
                  title={game.title}
                  fallbackColor={titleColor}
                  fallbackBg={rgba(titleColor, 0.08)}
                />
              </div>
              <div className="flex items-center justify-between text-[9px]">
                <span className="truncate font-medium" style={{ color: titleColor }}>
                  {formatRank(i)}A
                </span>
                {selectedGameInfo.includes('playtime') && (
                  <span style={{ color: mutedColor }}>{game.playtime}h</span>
                )}
              </div>
            </div>
          ))}
        </div>

        {opts.showFilmSprockets && (
          <div className="mt-2 flex justify-between px-1">
            {Array.from({ length: 12 }).map((_, idx) => (
              <div
                key={`bot-${idx}`}
                className="h-1.5 w-2.5 rounded-[1px]"
                style={{ backgroundColor: rgba(titleColor, 0.22) }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )

  const stubFooter = (
    <div className="flex items-center justify-between gap-3 px-5 pt-3 pb-4">
      <div className="space-y-1 text-[11px]">
        {selectedGameInfo.includes('lastPlayed') && (
          <p style={{ color: titleColor }}>
            <span style={{ color: mutedColor }}>DATE · </span>
            {displayData.lastPlayedDate || '-'}
          </p>
        )}
        {selectedGameInfo.includes('playtime') && (
          <p style={{ color: titleColor }}>
            <span style={{ color: mutedColor }}>TOTAL · </span>
            {displayData.totalHours} HRS
          </p>
        )}
        {selectedGameInfo.includes('rating') && (
          <p style={{ color: titleColor }}>
            <span style={{ color: mutedColor }}>SCORE · </span>
            {displayData.averageRating} / 10
          </p>
        )}
      </div>
      {opts.showBarcode && (
        <div className="flex flex-col items-end gap-1">
          <BarcodeSvg color={titleColor} seed={serialSeed} />
          <span className="text-[9px] tracking-[0.2em]" style={{ color: mutedColor }}>
            {ticketPrefix}-{displayYear}-PASS
          </span>
        </div>
      )}
    </div>
  )

  return (
    <div
      className="relative mx-auto flex flex-col justify-between overflow-hidden rounded-2xl shadow-2xl"
      style={{
        ...layout.containerStyle,
        backgroundColor,
        border: `1px solid ${lineColor}`,
        backgroundImage: opts.showStripes
          ? `repeating-linear-gradient(135deg, ${rgba(titleColor, 0.025)} 0px, ${rgba(titleColor, 0.025)} 1px, transparent 1px, transparent 10px)`
          : undefined,
      }}
    >
      <PosterContentFit
        isFixedRatio={layout.isFixedRatio}
        className={
          layout.isLandscape ? 'grid flex-1 grid-cols-12' : 'flex flex-1 flex-col justify-between'
        }
      >
        <div
          className={layout.isLandscape ? 'col-span-5 flex flex-col justify-between' : ''}
          style={layout.isLandscape ? { borderRight: `1.5px dashed ${lineColor}` } : undefined}
        >
          <div>
            <div className="px-5 pt-4 pb-3" style={{ borderBottom: `1px solid ${lineColor}` }}>
              <div className="flex items-center justify-between text-[10px] tracking-[0.22em] uppercase">
                <span style={{ color: mutedColor }}>
                  {resolvePosterText(customEyebrow, 'ADMIT ONE · HALORY')}
                </span>
                <span style={{ color: mutedColor }}>
                  NO. {displayYear}-{String(displayData.totalPlayCount).padStart(3, '0')}
                </span>
              </div>
              <div className="mt-2 flex items-end justify-between">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight" style={{ color: titleColor }}>
                    {resolvePosterText(customTitle, '年度观影手账')}
                  </h2>
                  <p className="mt-0.5 text-xs tracking-wider" style={{ color: mutedColor }}>
                    {resolvePosterText(customSubtitle, 'ANNUAL VISUAL NOVEL ARCHIVE')}
                  </p>
                </div>
                <span
                  className="text-3xl font-light tracking-tighter"
                  style={{ color: titleColor }}
                >
                  {displayYear}
                </span>
              </div>
            </div>

            <div
              className="grid grid-cols-3 text-center"
              style={{ borderBottom: `1px solid ${lineColor}` }}
            >
              <div className="px-2 py-3" style={{ borderRight: `1px solid ${lineColor}` }}>
                <p className="text-xl font-semibold tracking-tight" style={{ color: titleColor }}>
                  {displayData.totalHours}
                </p>
                <p
                  className="mt-0.5 text-[10px] tracking-widest uppercase"
                  style={{ color: mutedColor }}
                >
                  HOURS
                </p>
              </div>
              <div className="px-2 py-3" style={{ borderRight: `1px solid ${lineColor}` }}>
                <p className="text-xl font-semibold tracking-tight" style={{ color: titleColor }}>
                  {displayData.totalPlayCount}
                </p>
                <p
                  className="mt-0.5 text-[10px] tracking-widest uppercase"
                  style={{ color: mutedColor }}
                >
                  SESSIONS
                </p>
              </div>
              <div className="px-2 py-3">
                <p className="text-xl font-semibold tracking-tight" style={{ color: titleColor }}>
                  {displayData.averageRating}
                </p>
                <p
                  className="mt-0.5 text-[10px] tracking-widest uppercase"
                  style={{ color: mutedColor }}
                >
                  RATING
                </p>
              </div>
            </div>
          </div>
          {layout.isLandscape && stubFooter}
        </div>

        <div
          className={
            layout.isLandscape
              ? 'col-span-7 flex flex-col justify-center'
              : 'flex flex-1 flex-col justify-between'
          }
        >
          {filmStrip}
          {!layout.isLandscape && (
            <div>
              <div className="relative flex items-center px-4 py-1">
                <div
                  className="absolute -left-3 h-6 w-6 rounded-full"
                  style={{ backgroundColor: notchColor, border: `1px solid ${lineColor}` }}
                />
                <div className="w-full" style={{ borderTop: `1.5px dashed ${lineColor}` }} />
                <div
                  className="absolute -right-3 h-6 w-6 rounded-full"
                  style={{ backgroundColor: notchColor, border: `1px solid ${lineColor}` }}
                />
              </div>
              {stubFooter}
            </div>
          )}
        </div>
      </PosterContentFit>
    </div>
  )
}
