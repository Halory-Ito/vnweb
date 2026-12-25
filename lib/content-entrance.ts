const easing = 'cubic-bezier(0.22, 1, 0.36, 1)'

function canAnimate() {
  return (
    typeof Element.prototype.animate === 'function' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/** 仅处理首次挂载时的卡片。滚动、追加数据和重新排序不会为新节点注册动画。 */
export function enterCards(grid: HTMLElement | null) {
  return animateCards(grid, false)
}

export function fadeCards(grid: HTMLElement | null) {
  return animateCards(grid, true)
}

function animateCards(grid: HTMLElement | null, fadeOnly: boolean) {
  if (!grid || !canAnimate()) return
  const bounds = grid.getBoundingClientRect()
  if (bounds.top >= window.innerHeight || bounds.bottom <= 0) return

  const animations: Animation[] = []
  const controller = new AbortController()
  // 长列表只处理首屏附近的元素，先集中读取位置，再启动动画。
  const cards: Element[] = []
  for (const item of grid.children) {
    const rect = item.getBoundingClientRect()
    if (rect.top >= window.innerHeight) break
    if (rect.bottom > 0 && rect.width && rect.height) cards.push(item)
  }
  cards.forEach((card, index) => {
    const animation = card.animate(
      fadeOnly
        ? [{ opacity: 0 }, { opacity: 1 }]
        : [
            { opacity: 0, transform: 'translateY(6px) scale(0.98)' },
            { opacity: 1, transform: 'none' },
          ],
      { duration: 180, delay: Math.min(index * 12, 72), easing, fill: 'backwards' },
    )
    animations.push(animation)
    if (fadeOnly) return
    // 已缓存或在入场期间就绪的图片跟随卡片呈现，只有慢图单独淡入。
    for (const image of card.querySelectorAll('img')) {
      if (image.complete) continue
      image.addEventListener(
        'load',
        () => {
          if (animation.playState === 'finished' && canAnimate()) {
            image.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing })
          }
        },
        { once: true, signal: controller.signal },
      )
    }
  })
  return () => {
    controller.abort()
    for (const animation of animations) animation.cancel()
  }
}
