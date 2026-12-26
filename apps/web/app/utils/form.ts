export type LongitudeParseResult =
  | { ok: true; value?: number }
  | { ok: false; message: string }

/**
 * 解析出生地经度输入。
 * Vue 3 在 input[type=number] 上会通过 v-model 自动转成数字，因此这里同时兼容 string 与 number，
 * 不再直接调用 .trim()；留空表示不校正（按东八区标准时）。
 */
export function parseLongitudeInput(value: unknown): LongitudeParseResult {
  const raw = value === null || value === undefined ? '' : String(value).trim()
  if (!raw) return { ok: true }
  const parsed = Number(raw)
  if (!Number.isFinite(parsed)) return { ok: false, message: '出生地经度请填写数字，例如 116.40；不确定可留空。' }
  if (parsed < 70 || parsed > 140) return { ok: false, message: '出生地经度请填写 70–140 之间的东经度数，留空则按东八区标准时排盘。' }
  return { ok: true, value: Math.round(parsed * 100) / 100 }
}
