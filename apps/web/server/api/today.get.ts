import { calculateGanzhiAt, calculateMeihua, TIYONG_LABEL, type TiYong } from '@augur/core'
import { installCorpusReader } from '../utils/corpus'
import { apiOk } from '../utils/response'
import { ttlCache } from '../utils/cache'

const DAILY_TEXT: Record<TiYong, string> = {
  bihe: '今日气象偏于同频：适合与已有伙伴对齐节奏，把话说清楚；不宜临时铺开太多新战线。',
  yongShengTi: '外缘来助：适合把已经准备好的东西递出去，主动约一次沟通或提交一份作品，接住反馈。',
  tiKeYong: '费力可得：今天更适合聚焦一件真正重要的难事，先拆成可执行的小步，再稳步推进。',
  tiShengYong: '精力外泄：留意自己是否答应得太快。先给请求设一个边界，把时间留给最重要的那件事。',
  yongKeTi: '宜守不宜攻：重大决定不必赶在今天拍板，补齐信息、检查最坏情况，比急着表态更有用。',
}

const getToday = ttlCache(60_000)

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'cache-control', 'public, max-age=60, stale-while-revalidate=600')
  return getToday(async () => {
    installCorpusReader()
    const now = new Date()
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 0, 0)
    const result = await calculateMeihua(startOfDay, { question: `今日气象-${startOfDay.toISOString().slice(0, 10)}` })
    if ('error' in result) {
      return apiOk({
        date: startOfDay.toISOString(),
        relation: '比和',
        text: '今日且慢一点，先把手边能把握的事做好。',
        fact: null,
      })
    }
    const relationKey = result.cast.relation as TiYong
    const ganzhi = await calculateGanzhiAt(now.getTime())
    return apiOk({
      date: now.toISOString(),
      lunar: result.fact.fields.lunar ?? '',
      ganzhi,
      ben: result.fact.fields.ben ?? '',
      hu: result.fact.fields.hu ?? '',
      bian: result.fact.fields.bian ?? '',
      moving: result.fact.fields.moving ?? '',
      ti: result.fact.fields.ti ?? '',
      yong: result.fact.fields.yong ?? '',
      relation: TIYONG_LABEL[relationKey] ?? result.fact.fields.relation ?? '',
      relationKey,
      summary: result.fact.summary,
      text: DAILY_TEXT[relationKey] ?? DAILY_TEXT.bihe,
      cast: {
        ben: result.cast.ben,
        hu: result.cast.hu,
        bian: result.cast.bian,
        moving: result.cast.moving,
      },
    })
  })
})
