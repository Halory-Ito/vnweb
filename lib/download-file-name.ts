function decodeFileName(value: string) {
  const trimmed = value.trim().replace(/^"|"$/g, '')
  try {
    return decodeURIComponent(trimmed)
  } catch {
    return trimmed
  }
}

export const resolveDownloadFileName = (headers: Record<string, unknown>, fallback: string) => {
  const contentDisposition =
    (headers['content-disposition'] as string | undefined) ??
    (headers['Content-Disposition'] as string | undefined)

  if (!contentDisposition) {
    return fallback
  }

  const utfMatch = contentDisposition.match(/filename\*\s*=\s*UTF-8''([^;]+)/i)
  if (utfMatch?.[1]) {
    return decodeFileName(utfMatch[1])
  }

  const asciiMatch =
    contentDisposition.match(/filename\s*=\s*"([^"]+)"/i) ??
    contentDisposition.match(/filename\s*=\s*([^;]+)/i)
  return asciiMatch?.[1] ? decodeFileName(asciiMatch[1]) : fallback
}
