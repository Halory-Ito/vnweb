export const CG_GALLERY_SIDE_SCALE = 1 / 3
export const CG_GALLERY_NEIGHBOR_DISTANCE = (1 + CG_GALLERY_SIDE_SCALE) / 2

export function getCgGalleryGap(viewportWidth: number) {
  if (viewportWidth >= 1024) return Math.min(160, Math.max(64, viewportWidth * 0.1))
  if (viewportWidth >= 640) return Math.min(96, Math.max(32, viewportWidth * 0.085))
  return 16
}
