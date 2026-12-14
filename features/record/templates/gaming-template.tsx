import { PosterContentFit } from './poster-content-fit'
import { CoverImage } from './template-decorations'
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

export function GamingTemplate({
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
}: TemplateProps<'gaming'>) {
  const opts = { ...DEFAULT_TEMPLATE_STYLE_OPTIONS.gaming, ...styleOptions }
  const layout = getPosterLayoutMeta(aspectRatio)
  const radius = resolveCardRadius(cardRadius)
  const { displayData, displayGames } = normalizeTemplateData(data, gameCount)
  const displayYear = year || new Date().getFullYear()
  const isLight = isLightColor(backgroundColor)
  const cyan = opts.hudPrimary
  const amber = opts.hudSecondary
  const rose = isLight ? '#e11d48' : '#fb7185'
  const panelBg = isLight ? rgba('#0f172a', 0.05) : rgba('#090d16', 0.62)
  const heroGame = displayGames[0]
  const restGames = displayGames.slice(1)
  const rankTitle = getAnnualRankTitle(displayData.totalHours)
  const activeSegments = Math.max(1, Math.min(10, Math.round(displayData.averageRating)))

  const leftPanel = (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-[10px] font-semibold tracking-[0.18em] uppercase">
        <div className="flex items-center gap-1.5">
          <span
            className="inline-block h-2 w-2 rounded-full"
            style={{ backgroundColor: cyan, boxShadow: `0 0 8px ${cyan}` }}
          />
          <span style={{ color: cyan }}>SYS.LOG // {displayYear}</span>
        </div>
        <span
          className="px-1.5 py-0.5 text-[9px]"
          style={{
            backgroundColor: rgba(amber, 0.16),
            color: amber,
            border: `1px solid ${rgba(amber, 0.4)}`,
            borderRadius: radius.small,
          }}
        >
          {resolvePosterText(customSubtitle, rankTitle.en)}
        </span>
      </div>

      <div
        className="p-3"
        style={{
          backgroundColor: panelBg,
          border: `1px solid ${rgba(cyan, 0.28)}`,
          boxShadow: `inset 0 0 18px ${rgba(cyan, 0.08)}`,
          borderRadius: radius.card,
        }}
      >
        <div className="flex items-end justify-between gap-2">
          <div>
            <p
              className="text-[10px] tracking-[0.2em] uppercase"
              style={{ color: rgba(titleColor, 0.6) }}
            >
              {resolvePosterText(customEyebrow, 'ANNUAL TELEMETRY')}
            </p>
            <h2 className="text-xl font-extrabold tracking-wide" style={{ color: titleColor }}>
              {resolvePosterText(customTitle, '年度游玩战绩简报')}
            </h2>
          </div>
          <div className="shrink-0 text-right">
            <span
              className="text-2xl font-black tracking-tight"
              style={{ color: cyan, textShadow: `0 0 14px ${rgba(cyan, 0.35)}` }}
            >
              {displayData.totalHours}
            </span>
            <span className="ml-1 text-[10px] font-bold" style={{ color: amber }}>
              HRS
            </span>
          </div>
        </div>

        {opts.showLedMeter && (
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <span
              className="text-[10px] tracking-wider uppercase"
              style={{ color: rgba(titleColor, 0.65) }}
            >
              SYNC {displayData.averageRating}/10
            </span>
            <div className="flex gap-1">
              {Array.from({ length: 10 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-2 w-2.5 rounded-[1px]"
                  style={{
                    backgroundColor:
                      idx < activeSegments ? (idx >= 7 ? amber : cyan) : rgba(titleColor, 0.14),
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {selectedGameInfo.includes('cover') && heroGame && (
        <div
          className="flex gap-3 p-2.5"
          style={{
            background: `linear-gradient(135deg, ${rgba(cyan, 0.14)} 0%, ${panelBg} 75%)`,
            border: `1px solid ${rgba(cyan, 0.42)}`,
            borderRadius: radius.card,
          }}
        >
          <div
            className="relative shrink-0 overflow-hidden"
            style={{
              width: layout.isLandscape ? '60px' : '68px',
              aspectRatio: '3/4',
              border: `1px solid ${cyan}`,
              borderRadius: radius.cover,
            }}
          >
            <CoverImage
              cover={heroGame.cover}
              title={heroGame.title}
              fallbackColor={titleColor}
              fallbackBg={adjustBrightness(backgroundColor, 8)}
            />
          </div>
          <div className="flex min-w-0 flex-1 flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-[9px] font-bold tracking-widest uppercase">
                <span style={{ color: amber }}>▸ PRIMARY TARGET</span>
                <span style={{ color: cyan }}>#01</span>
              </div>
              <p
                className="mt-1 line-clamp-2 text-sm leading-snug font-bold"
                style={{ color: titleColor }}
              >
                {heroGame.title}
              </p>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[10px]">
                <span style={{ color: cyan }}>{heroGame.playtime} HRS</span>
                <span style={{ color: rgba(titleColor, 0.7) }}>SHARE {heroGame.ratio}%</span>
              </div>
              <div
                className="h-1.5 w-full overflow-hidden rounded-xs"
                style={{ backgroundColor: rgba(titleColor, 0.14) }}
              >
                <div
                  className="h-full"
                  style={{
                    width: `${Math.max(12, heroGame.ratio || 0)}%`,
                    background: `linear-gradient(90deg, ${cyan}, ${amber})`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )

  const rightPanel = (
    <div className="flex flex-1 flex-col justify-between gap-2.5">
      {selectedGameInfo.includes('cover') && restGames.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.18em] uppercase">
            <span style={{ color: cyan }}>ARCHIVE UNITS // TOP {displayGames.length}</span>
            <div className="h-px flex-1" style={{ backgroundColor: rgba(cyan, 0.3) }} />
          </div>
          <div
            className="grid gap-2"
            style={{
              gridTemplateColumns: `repeat(${layout.galleryColumns(restGames.length)}, 1fr)`,
            }}
          >
            {restGames.map((game, i) => (
              <div
                key={`${game.title}-hud-${i}`}
                className="relative overflow-hidden"
                style={{
                  aspectRatio: '3/4',
                  border: `1px solid ${rgba(cyan, 0.3)}`,
                  borderRadius: radius.cover,
                }}
              >
                <CoverImage
                  cover={game.cover}
                  title={game.title}
                  fallbackColor={titleColor}
                  fallbackBg={panelBg}
                />
                <div
                  className="absolute top-1 right-1 px-1 py-0.5 text-[9px] font-bold"
                  style={{
                    backgroundColor: rgba('#090d16', 0.85),
                    color: amber,
                    borderRadius: radius.small,
                  }}
                >
                  #{formatRank(i + 1)}
                </div>
                <div
                  className="absolute inset-x-0 bottom-0 px-1.5 pt-4 pb-1"
                  style={{
                    background: 'linear-gradient(180deg, transparent, rgba(5,8,15,0.92))',
                  }}
                >
                  <p className="truncate text-[10px] font-medium text-white">{game.title}</p>
                  {selectedGameInfo.includes('playtime') && (
                    <p className="text-[9px] font-bold" style={{ color: cyan }}>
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
        className="grid grid-cols-3 gap-1.5 px-2.5 py-2 text-center text-[10px]"
        style={{
          backgroundColor: panelBg,
          border: `1px solid ${rgba(cyan, 0.25)}`,
          borderRadius: radius.card,
        }}
      >
        {selectedGameInfo.includes('totalPlayCount') && (
          <div>
            <p style={{ color: rgba(titleColor, 0.55) }}>RUNS</p>
            <p className="font-bold" style={{ color: cyan }}>
              {displayData.totalPlayCount}
            </p>
          </div>
        )}
        {selectedGameInfo.includes('rating') && (
          <div>
            <p style={{ color: rgba(titleColor, 0.55) }}>SCORE</p>
            <p className="font-bold" style={{ color: rose }}>
              {displayData.averageRating}
            </p>
          </div>
        )}
        {selectedGameInfo.includes('lastPlayed') && (
          <div>
            <p style={{ color: rgba(titleColor, 0.55) }}>LAST SYNC</p>
            <p className="truncate font-bold" style={{ color: titleColor }}>
              {displayData.lastPlayedDate || '-'}
            </p>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div
      className="relative mx-auto flex flex-col overflow-hidden rounded-xl p-5 shadow-2xl"
      style={{
        ...layout.containerStyle,
        backgroundColor,
        border: `1.5px solid ${rgba(cyan, 0.45)}`,
        backgroundImage: `
          radial-gradient(circle at 100% 0%, ${rgba(cyan, isLight ? 0.14 : 0.2)}, transparent 45%),
          radial-gradient(circle at 0% 100%, ${rgba(rose, isLight ? 0.1 : 0.16)}, transparent 45%),
          linear-gradient(${rgba(cyan, 0.07)} 1px, transparent 1px),
          linear-gradient(90deg, ${rgba(cyan, 0.07)} 1px, transparent 1px)
        `,
        backgroundSize: '100% 100%, 100% 100%, 22px 22px, 22px 22px',
      }}
    >
      {opts.showHazardBar && (
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-1.5"
          style={{
            backgroundImage: `repeating-linear-gradient(-45deg, ${cyan} 0px, ${cyan} 8px, transparent 8px, transparent 14px)`,
            opacity: 0.75,
          }}
        />
      )}

      <div
        className="pointer-events-none absolute top-3 left-3 h-4 w-4"
        style={{ borderTop: `2px solid ${cyan}`, borderLeft: `2px solid ${cyan}` }}
      />
      <div
        className="pointer-events-none absolute top-3 right-3 h-4 w-4"
        style={{ borderTop: `2px solid ${amber}`, borderRight: `2px solid ${amber}` }}
      />
      <div
        className="pointer-events-none absolute bottom-3 left-3 h-4 w-4"
        style={{ borderBottom: `2px solid ${amber}`, borderLeft: `2px solid ${amber}` }}
      />
      <div
        className="pointer-events-none absolute right-3 bottom-3 h-4 w-4"
        style={{ borderBottom: `2px solid ${cyan}`, borderRight: `2px solid ${cyan}` }}
      />

      <PosterContentFit
        isFixedRatio={layout.isFixedRatio}
        className={
          layout.isLandscape
            ? 'relative grid flex-1 grid-cols-12 gap-5 pt-1'
            : 'relative flex flex-1 flex-col justify-between gap-3.5 pt-1'
        }
      >
        <div className={layout.isLandscape ? 'col-span-5 flex flex-col justify-between' : ''}>
          {leftPanel}
        </div>
        <div
          className={
            layout.isLandscape
              ? 'col-span-7 flex flex-col justify-between'
              : 'flex flex-1 flex-col justify-between'
          }
        >
          {rightPanel}
        </div>
      </PosterContentFit>
    </div>
  )
}
