const ease = [0.22, 1, 0.36, 1] as const

// 仅内容项入场，避免长攻略逐项累加延迟。
export const containerVariants = { hidden: {}, visible: {} } as const

export const itemVariants = {
  hidden: { opacity: 0, y: 6 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.24, ease } },
} as const

export const cardVariants = {
  hidden: { opacity: 0, scale: 0.98 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.28, ease } },
} as const
