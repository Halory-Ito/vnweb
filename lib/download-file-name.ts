export const resolveDownloadFileName = (headers: Record<string, unknown>, fallback: string) => {
  const contentDisposition =
    (headers['content-disposition'] as string | undefined) ??
    (headers['Content-Disposition'] as string | undefined)

  if (!contentDisposition) {
    return fallback
  }

  const match = contentDisposition.match(/filename\*?=(?:UTF-8''|"?)([^";]+)/i)
  return match?.[1] ? decodeURIComponent(match[1].replace(/"/g, '')) : fallback
}
