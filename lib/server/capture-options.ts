export function captureOptions(headers: Headers, magpie: boolean) {
  const fps = Number(headers.get('x-capture-fps'))
  const quality = Number(headers.get('x-capture-quality'))
  const cursor = headers.get('x-capture-cursor')
  return {
    VN_CAPTURE_FPS: String([10, 15, 24, 30, 60].includes(fps) ? fps : 15),
    VN_CAPTURE_QUALITY: String([55, 75, 90, 100].includes(quality) ? quality : 90),
    VN_CAPTURE_CURSOR:
      magpie || cursor === 'never' ? 'never' : cursor === 'always' ? 'always' : 'auto',
    VN_CAPTURE_MAGPIE: magpie ? '1' : '0',
  }
}
export type NativeCaptureOptions = ReturnType<typeof captureOptions>
