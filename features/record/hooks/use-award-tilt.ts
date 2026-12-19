import { useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from 'motion/react'

import type { PointerEvent } from 'react'

const springConfig = { stiffness: 260, damping: 24, mass: 0.6 }
const spotlightSpring = { stiffness: 180, damping: 26, mass: 0.4 }

export function useAwardTilt(maxTilt = 6) {
  const reduced = useReducedMotion()
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const rawSpotX = useMotionValue(50)
  const rawSpotY = useMotionValue(35)
  const rawActive = useMotionValue(0)

  const rotateX = useSpring(rawX, springConfig)
  const rotateY = useSpring(rawY, springConfig)
  const spotX = useSpring(rawSpotX, spotlightSpring)
  const spotY = useSpring(rawSpotY, spotlightSpring)
  const spotOpacity = useSpring(rawActive, { stiffness: 220, damping: 28 })

  const transform = useMotionTemplate`perspective(920px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`
  const glare = useMotionTemplate`radial-gradient(240px circle at ${spotX}% ${spotY}%, rgba(255, 232, 174, 0.34), rgba(255, 214, 128, 0.08) 42%, transparent 72%)`

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    if (reduced || event.pointerType !== 'mouse') return
    const rect = event.currentTarget.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const px = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
    const py = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height))
    rawY.set((px - 0.5) * maxTilt * 2)
    rawX.set((0.5 - py) * maxTilt * 2)
    rawSpotX.set(px * 100)
    rawSpotY.set(py * 100)
    rawActive.set(1)
  }

  function onPointerLeave() {
    rawX.set(0)
    rawY.set(0)
    rawActive.set(0)
  }

  return {
    reduced: Boolean(reduced),
    style: reduced ? undefined : { transform },
    glareStyle: reduced ? undefined : { background: glare, opacity: spotOpacity },
    handlers: { onPointerMove, onPointerLeave },
  }
}

export function useStageParallax() {
  const reduced = useReducedMotion()
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const rawSpotX = useMotionValue(68)
  const rawSpotY = useMotionValue(42)

  const shiftX = useSpring(rawX, { stiffness: 90, damping: 22, mass: 0.9 })
  const shiftY = useSpring(rawY, { stiffness: 90, damping: 22, mass: 0.9 })
  const spotX = useSpring(rawSpotX, spotlightSpring)
  const spotY = useSpring(rawSpotY, spotlightSpring)

  const mediaTransform = useMotionTemplate`translate3d(${shiftX}px, ${shiftY}px, 0) scale(1.06)`
  const spotlight = useMotionTemplate`radial-gradient(520px circle at ${spotX}% ${spotY}%, rgba(255, 224, 152, 0.2), transparent 68%)`

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    if (reduced || event.pointerType !== 'mouse') return
    const rect = event.currentTarget.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const px = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
    const py = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height))
    rawX.set((0.5 - px) * 20)
    rawY.set((0.5 - py) * 14)
    rawSpotX.set(px * 100)
    rawSpotY.set(py * 100)
  }

  function onPointerLeave() {
    rawX.set(0)
    rawY.set(0)
  }

  return {
    reduced: Boolean(reduced),
    mediaStyle: reduced ? undefined : { transform: mediaTransform },
    spotlightStyle: reduced ? undefined : { background: spotlight },
    handlers: { onPointerMove, onPointerLeave },
  }
}
