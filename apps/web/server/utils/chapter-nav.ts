const CN_DIGITS: Record<string, number> = {
  零: 0,
  〇: 0,
  一: 1,
  二: 2,
  两: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
}

/** 解析中文/latin 数字（支持到百位，覆盖古籍卷次序号） */
export function parseChineseNumber(text: string): number | null {
  const clean = text.trim()
  if (!clean) return null
  if (/^\d+$/.test(clean)) return Number(clean)
  let total = 0
  let current = 0
  for (const char of clean) {
    if (char in CN_DIGITS) {
      current = CN_DIGITS[char]!
    } else if (char === '十') {
      total += (current || 1) * 10
      current = 0
    } else if (char === '百') {
      total += (current || 1) * 100
      current = 0
    } else {
      return null
    }
  }
  return total + current
}

/** 从标题中提取卷次（如「素問第二十一卷」「/卷二」），提取不到返回 null */
export function chapterVolume(title: string): number | null {
  const compact = title.replace(/\s+/g, '')
  const first = compact.match(/第([一二三四五六七八九十百零〇两\d]+)卷/)
  if (first) return parseChineseNumber(first[1]!)
  const second = compact.match(/^[*／/]?卷([一二三四五六七八九十百零〇两\d]+)/)
  if (second) return parseChineseNumber(second[1]!)
  return null
}

/**
 * 展示用章节标题：去掉源语料的分隔符（/、*），把「第1部分」「/01」等
 * 自动分片占位改成可辨认的「卷首 / 第 N 节 / 第 N 篇」。
 */
export function cleanChapterTitle(title: string, index: number): string {
  const stripped = title
    .replace(/^[\s*／/]+/, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!stripped || /^第\d+部分$/.test(stripped)) {
    return index === 0 ? '卷首' : `第 ${index + 1} 节`
  }
  if (/^欽定四庫全書|^钦定四库全书/.test(stripped)) return `第 ${index + 1} 篇`
  if (/^\d+$/.test(stripped)) return `第 ${Number(stripped)} 节`
  return stripped
}

/**
 * 只在相当一部分章节带有唯一且可解析的卷次时按卷次稳定排序，
 * 把没有卷次的序言/卷首留在前面；其余书保持语料原顺序，避免打乱卦序等自定义次序。
 */
export function orderChapters<T extends { title: string }>(items: T[]): T[] {
  if (items.length < 2) return items
  const entries = items.map((item, index) => ({ item, index, volume: chapterVolume(item.title) }))
  const withVolume = entries.filter((entry) => entry.volume !== null)
  const uniqueVolumes = new Set(withVolume.map((entry) => entry.volume)).size === withVolume.length
  if (withVolume.length < 2 || !uniqueVolumes || withVolume.length * 2 < entries.length) return items
  return [...entries]
    .sort((a, b) => {
      if (a.volume !== null && b.volume !== null) return a.volume - b.volume || a.index - b.index
      if (a.volume !== null) return 1
      if (b.volume !== null) return -1
      return a.index - b.index
    })
    .map((entry) => entry.item)
}
