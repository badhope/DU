/**
 * 历法干支 · 纯确定性历算
 *
 * 公历转农历、年/月/日/时四柱与日主五行，全部由 lunar-typescript 按节气与
 * 干支历规则计算，不含随机数、不调用模型。同一时刻无论是否接入智能体，
 * 算出的干支都一致，可作为每日一卦与问事报告的时间锚点。
 */
export interface GanzhiSnapshot {
  /** 公历日期 YYYY-MM-DD（中国标准时间） */
  date: string
  /** 公历时刻 HH:mm */
  time: string
  /** 农历中文日期，如「二〇二六年冬月十七」 */
  lunar: string
  /** 生肖 */
  zodiac: string
  /** 四柱干支 */
  pillars: {
    year: string
    month: string
    day: string
    hour: string
  }
  /** 日干，如「癸」 */
  dayGan: string
  /** 日主五行，如「水」 */
  dayWuxing: string
  /** 时支，如「午」 */
  hourBranch: string
}

const STEM_WUXING: Record<string, string> = {
  甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土',
  己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水',
}

const pad2 = (n: number) => String(n).padStart(2, '0')

/** 按公历日期与时刻（中国标准时间）求干支快照 */
export async function calculateGanzhi(date: string, time: string): Promise<GanzhiSnapshot | null> {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  const timeMatch = /^(\d{1,2}):(\d{2})$/.exec(time)
  if (!dateMatch || !timeMatch) return null
  const [, y, m, d] = dateMatch
  const [, hh, mm] = timeMatch
  const year = Number(y)
  const month = Number(m)
  const day = Number(d)
  const hour = Number(hh)
  const minute = Number(mm)
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) return null
  try {
    const { Solar } = await import('lunar-typescript')
    const solar = Solar.fromYmdHms(year, month, day, hour, minute, 0)
    // 校验日期真实存在（例如 2 月 31 日会被库顺延，这里挡掉）
    if (solar.getYear() !== year || solar.getMonth() !== month || solar.getDay() !== day) return null
    const lunar = solar.getLunar()
    const eight = lunar.getEightChar()
    const dayGan = eight.getDayGan()
    return {
      date: `${y}-${m}-${d}`,
      time: `${pad2(hour)}:${pad2(minute)}`,
      lunar: lunar.toString(),
      zodiac: lunar.getYearShengXiao(),
      pillars: {
        year: eight.getYear(),
        month: eight.getMonth(),
        day: eight.getDay(),
        hour: eight.getTime(),
      },
      dayGan,
      dayWuxing: STEM_WUXING[dayGan] ?? '',
      hourBranch: eight.getTimeZhi(),
    }
  } catch {
    return null
  }
}

/**
 * 按时间戳求中国标准时间（UTC+8）的干支快照。
 * 不依赖服务器时区，线上与本地得到同一结果。
 */
export async function calculateGanzhiAt(epochMs: number, tzOffsetMinutes = 480): Promise<GanzhiSnapshot | null> {
  if (!Number.isFinite(epochMs)) return null
  const shifted = new Date(epochMs + tzOffsetMinutes * 60_000)
  const date = `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(shifted.getUTCDate())}`
  const time = `${pad2(shifted.getUTCHours())}:${pad2(shifted.getUTCMinutes())}`
  return calculateGanzhi(date, time)
}

/** 把干支快照压成一句：丙午年 · 庚子月 · 癸酉日 · 癸水日主 */
export function ganzhiLine(snapshot: GanzhiSnapshot): string {
  const { year, month, day } = snapshot.pillars
  return `${year}年 · ${month}月 · ${day}日 · ${snapshot.dayGan}${snapshot.dayWuxing}日主`
}