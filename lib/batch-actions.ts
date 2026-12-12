// 每项独立处理，保留部分成功的语义，限制同时在途的文件及数据库操作。
export async function countSuccessful<T>(
  items: readonly T[],
  action: (item: T) => Promise<unknown>,
) {
  let count = 0
  for (let i = 0; i < items.length; i += 4) {
    const results = await Promise.allSettled(items.slice(i, i + 4).map(action))
    count += results.filter((result) => result.status === 'fulfilled').length
  }
  return count
}
