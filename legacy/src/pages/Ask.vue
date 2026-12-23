<script setup lang="ts">
import { computed, ref } from 'vue'
import type { AskRequest, BlindMatch, ReadingDomain, VoteChoice } from '@/contract/reading'
import { ACTIVE_MASTERS } from '@/masters/registry'
import { pickPair } from '@/runtime'
import { recordVisit } from '@/composables/session'
import { getPersistStatus, type PersistStatus } from '@/arena/store'
import * as ledger from '@/composables/ledger'
import AnswerCard from '@/ui/AnswerCard.vue'
import { downloadHtml, renderMatchReport } from '@/arena/report'
import { checkSafety } from '@/core/safety'
import { inferDomain, DOMAIN_LABEL_CN } from '@/engine/understand'
import { SafetyBlockError } from '@/arena/readingFlow'

const question = ref('')
const domain = ref<ReadingDomain>('general')
const birthDate = ref('')
const birthTime = ref('')
/** 性别只影响大运顺逆与紫微大限；不填会把女命按男命排，所以单独问一次 */
const birthGender = ref<'unknown' | 'male' | 'female'>('unknown')
/**
 * 出生地经度（东经为正）。
 *
 * 中国统一用东经 120° 的标准时，但出生地每偏离 1° 真太阳时就差 4 分钟：
 * 乌鲁木齐差 129 分钟，整整两个时辰。填了就校正，不填就用钟表时间。
 * 留空是合法选择 —— 不知道经度的人不该被逼着查。
 */
const birthLongitude = ref('')
const match = ref<BlindMatch | null>(null)
const busy = ref(false)
const error = ref('')
const voted = ref<VoteChoice | null>(null)
/** 本机存储写不进去时如实告诉用户，而不是让他以为已经记下了 */
const persistIssue = ref<PersistStatus>(getPersistStatus())
/** 安全网关的固定回复：与普通错误分开显示，措辞是求助导向而非报错 */
const safetyMessage = ref('')

function syncPersistStatus(status: PersistStatus) {
  persistIssue.value = status
}
const domains: Array<{ value: ReadingDomain; label: string }> = [
  { value: 'general', label: '整体' },
  { value: 'career', label: '前程 / 工作' },
  { value: 'love', label: '感情 / 关系' },
  { value: 'study', label: '学业 / 考试' },
  { value: 'wealth', label: '钱财 / 交易' },
  { value: 'family', label: '家人 / 居所' },
  { value: 'health', label: '身心状态（非医疗）' },
]
const canAsk = computed(() => question.value.trim().length >= 4 && (!birthDate.value || Boolean(birthTime.value)))

/*
 * 从问题推断领域。
 *
 * 用户常常把感情问题标成"前程"（实测「男朋友不回消息」被标成 career），
 * 领域决定行动建议与读象侧重，选错就是答非所问。
 * 这里不强行改用户的选择，只在明显不符时提醒 —— 用户可能知道自己在问什么。
 */
const guessed = computed(() => inferDomain(question.value))
const domainMismatch = computed(() => {
  if (!question.value.trim() || guessed.value === 'general') return null
  if (guessed.value === domain.value) return null
  return `这个问题更像「${DOMAIN_LABEL_CN[guessed.value]}」，你选的是「${DOMAIN_LABEL_CN[domain.value as keyof typeof DOMAIN_LABEL_CN] ?? domain.value}」。` 
})
function useGuessed() {
  domain.value = guessed.value as typeof domain.value
}
/**
 * 经度输入 → 数字或 null。
 * null 表示"不校正"，而不是"经度 0"——东经 0 度是英国，把它当默认值会
 * 让所有不填的人都排错盘。
 */
const lon = computed<number | null>(() => {
  const raw = birthLongitude.value.trim()
  if (!raw) return null
  const n = Number(raw)
  return Number.isFinite(n) && n >= -180 && n <= 180 ? n : null
})
/** 填了但格式不对：要给提示，不能静默忽略 */
const lonInvalid = computed(() => birthLongitude.value.trim() !== '' && lon.value === null)

const revealed = computed(() => Boolean(voted.value))

/**
 * 展示用的短编号。
 *
 * match.id 是内容指纹（match-<64 hex>），完整贴出来 70 个字符，
 * 既撑爆版面也毫无阅读价值。留前 8 位足够在同一台设备上认出是哪一局。
 */
const shortId = computed(() => {
  const id = match.value?.id ?? ''
  const body = id.startsWith('match-') ? id.slice(6) : id
  return body.slice(0, 8).toUpperCase()
})

function titleFor(index: number): string {
  if (!match.value || !revealed.value) return index === 0 ? '甲' : '乙'
  const id = match.value.masterIds[index]
  return ACTIVE_MASTERS.find((master) => master.id === id)?.name ?? id
}

async function ask() {
  if (!canAsk.value || busy.value) return
  busy.value = true
  error.value = ''
  safetyMessage.value = ''
  match.value = null
  voted.value = null
  const preCheck = checkSafety(question.value)
  if (preCheck.message) {
    /*
     * 危机与未成年在这里先给固定回复并停下，避免无谓地走一次排盘。
     * 但这不是唯一的防线：flow 层的 isBlocking 同样会抛 SafetyBlockError，
     * CLI / HTTP / MCP 走的是那一层。两处判断必须一致 —— 之前 Web 拦 minor、
     * 其他宿主不拦，同一句话在网页上被拒、在命令行里照常出结果。
     */
    if (preCheck.level === 'crisis' || preCheck.level === 'minor') {
      safetyMessage.value = preCheck.message
      busy.value = false
      return
    }
  }
  const request: AskRequest = {
    question: question.value.trim(),
    domain: domain.value,
    askedAt: Date.now(),
    ...(birthDate.value
      ? {
          birth: {
            date: birthDate.value,
            time: birthTime.value,
            gender: birthGender.value,
            ...(lon.value !== null ? { longitude: lon.value } : {}),
          },
        }
      : {}),
  }
  try {
    // 三位已启用大师里随机配对：固定前两位会让第三位永远没数据
    const ids = pickPair()
    // 走台账门面：本地模式写 localStorage，服务端模式写 SQLite，页面无需知道区别
    match.value = await ledger.ask({ request, masterIds: ids })
    // footer 的"本机提问 N 次"依赖这个计数；之前只记在旧工具页，
    // 问天流程从不递增，用户完成一局后仍显示 0 次。
    recordVisit(request.domain)
  } catch (cause) {
    if (cause instanceof SafetyBlockError) {
      safetyMessage.value = cause.message
    } else {
      error.value = cause instanceof Error ? cause.message : '本次问天没有完成。'
    }
  } finally {
    busy.value = false
  }
}

const voting = ref(false)

/**
 * 先拿到完整对象，再切换 revealed。
 *
 * 服务端在投票前返回的是脱敏对象，answers 里没有 facts/citations/claims。
 * 旧顺序先设 voted 再 await revealMatch，模板会在一个渲染帧里用已揭晓
 * 分支去读这些不存在的数组，导致每次投票都抛 length of undefined。
 */
async function revealFull(choice: VoteChoice): Promise<boolean> {
  if (!match.value) return false
  const id = match.value.id
  const full = await ledger.revealMatch(id)
  if (!full) {
    error.value = '已投票，但揭晓数据获取失败，请稍后重试。'
    return false
  }
  match.value = { ...full, vote: choice }
  voted.value = choice
  return true
}

async function vote(choice: VoteChoice) {
  // 服务端模式下这是一次网络往返：不锁住的话快速双击会发两次请求，
  // 第二次必然拿到 409，用户会在已成功的情况下看到"已经投过票"。
  if (!match.value || voted.value || voting.value) return
  voting.value = true
  try {
    const ok = await ledger.vote(match.value.id, choice)
    if (!ok) {
      error.value = '这场对局已经投过票，未重复计分。'
      await revealFull(choice)
      return
    }
    // 匿名响应里没有身份与盘面；投票后单独取一次完整对象来揭晓。
    // 这不是多此一举 —— 投票前拿到身份就等于取消盲测。
    await revealFull(choice)
    syncPersistStatus(getPersistStatus())
  } finally {
    voting.value = false
  }
}

function exportReport() {
  if (!match.value) return
  const html = renderMatchReport(match.value)
  downloadHtml(`tianji-reading-${match.value.id.slice(6, 14)}.html`, html)
}

function reset() {
  match.value = null
  voted.value = null
  error.value = ''
}
</script>

<template>
  <section class="ask">
    <header class="page-head"><p class="kicker">ASK / LOCAL READING</p><h1>问天</h1><p>先把问题写具体，再让两位已验证事实层的大师匿名回答。问题、生辰、盘面和反馈只在本机处理，不上传。</p></header>
    <form v-if="!match" class="ask-form" @submit.prevent="ask">
      <label class="du-field"><span class="du-label">你要问什么 <b>必填</b></span><textarea v-model="question" class="du-input ask-q" rows="4" placeholder="例：我准备在三个月内换工作，应该先等机会还是主动出击？" /></label>
      <label class="du-field"><span class="du-label">问题领域</span><select v-model="domain" class="du-input"><option v-for="item in domains" :key="item.value" :value="item.value">{{ item.label }}</option></select></label>
      <p v-if="domainMismatch" class="ask-hint ask-hint-warn">
        {{ domainMismatch }}
        <button class="ask-fix" type="button" @click="useGuessed">改用「{{ DOMAIN_LABEL_CN[guessed] }}」</button>
      </p>
      <div class="ask-grid"><label class="du-field"><span class="du-label">出生日期（可选）</span><input v-model="birthDate" class="du-input" type="date" /></label><label class="du-field"><span class="du-label">出生时间（填写日期后必填）</span><input v-model="birthTime" class="du-input" type="time" /></label></div>
      <fieldset v-if="birthDate" class="ask-sex">
        <legend class="du-label">性别（决定大运顺逆与紫微大限）</legend>
        <label><input v-model="birthGender" type="radio" value="female" /> 女</label>
        <label><input v-model="birthGender" type="radio" value="male" /> 男</label>
        <label><input v-model="birthGender" type="radio" value="unknown" /> 不便说明</label>
      </fieldset>
      <p v-if="birthDate && birthGender === 'unknown'" class="ask-hint ask-hint-warn">未选择性别时，大运与紫微大限按男命顺行计算，可能与实际不符。四柱本身不受影响。</p>
      <label v-if="birthDate" class="du-field">
        <span class="du-label">出生地经度（可选，东经为正）</span>
        <input v-model="birthLongitude" class="du-input" type="number" step="0.1" min="-180" max="180" placeholder="例：乌鲁木齐 87.6 / 北京 116.4 / 上海 121.5" />
      </label>
      <p v-if="lonInvalid" class="ask-hint ask-hint-warn">经度应在 -180 到 180 之间，当前值不会被使用。</p>
      <p v-else-if="lon !== null" class="ask-hint">将按真太阳时校正：每偏离东经 120° 一度差 4 分钟，再加均时差（全年 −14 到 +16 分钟）。</p>
      <p class="ask-hint">生辰只用于本机生成八字与紫微事实；问题、生辰、盘面和反馈只在本机处理，不上传。</p>
      <button class="du-btn primary" type="submit" :disabled="!canAsk || busy">{{ busy ? '两位大师落笔中…' : '开始匿名盲测' }}</button>
      <p v-if="!canAsk && question.length > 0" class="ask-error">问题至少写 4 个字；填写出生日期后还需要出生时间。</p>
    </form>

    <div v-if="safetyMessage" class="safety-card" role="alert">
      <pre class="safety-text">{{ safetyMessage }}</pre>
    </div>

    <!--
      加载态：盲测要算四柱、紫微、梅花三条内核，还要检索语料，几百毫秒到两秒都有可能。
      只把按钮文字改成"落笔中"会让整页看起来没反应，所以给一份真实的骨架，
      让它和最终排版同构（两块并排卡片 + 投票条），而不是一个转圈。
      role=status + aria-live 让读屏用户也知道在等什么。
    -->
    <section v-if="busy && !match" class="match-skeleton" role="status" aria-live="polite">
      <p class="match-skeleton-k">正在本机排盘与检索…</p>
      <div class="sk-answers">
        <div v-for="n in 2" :key="n" class="sk-card">
          <div class="sk-line sk-w40" />
          <div class="sk-line" />
          <div class="sk-line" />
          <div class="sk-line sk-w70" />
          <div class="sk-line sk-w55" />
        </div>
      </div>
      <p class="match-skeleton-h">三位内核（子平 / 梅花 / 紫微）全部在浏览器内计算，不上传任何输入。</p>
    </section>

    <p v-if="error" class="ask-error">{{ error }}</p>

    <p v-if="persistIssue === 'quota'" class="ask-warn">
      本机存储空间已满，这次记录<strong>没有写进浏览器</strong>。请先到
      <RouterLink to="/settings">设置</RouterLink> 导出备份，再清空旧数据。
    </p>
    <p v-else-if="persistIssue === 'blocked'" class="ask-warn">
      浏览器禁止了本机存储（常见于隐私模式），这次记录<strong>没有保存</strong>。本次阅读仍然有效，关闭页面后不会保留。
    </p>

    <section v-if="match" class="match">
      <div class="match-head"><div><p class="kicker">MATCH {{ shortId }}</p><h2>同一问题，两份回答</h2><p class="ask-question">{{ match.request.question }}</p></div><button class="du-btn" @click="reset">再问一题</button></div>
      <div class="blind-note" :class="{ revealed }">{{ revealed ? '已揭晓：下面的姓名来自本机方法注册表。' : '先读内容再投票；姓名、门派和评分暂时隐藏。' }}</div>
      <div class="answers">
        <AnswerCard v-for="(answer, index) in match.answers" :key="answer.id" :answer="answer" :label="titleFor(index)" :revealed="revealed" />
      </div>
      <div v-if="!revealed" class="vote"><h3>哪一份更贴近问题？</h3><p>你的投票只更新本机榜单；它不是科学准确率，也不会把未验证的大师列为冠军。</p><div class="vote-buttons"><button class="du-btn primary" :disabled="voting" @click="vote('a')">甲更贴</button><button class="du-btn" :disabled="voting" @click="vote('draw')">都不确定</button><button class="du-btn primary" :disabled="voting" @click="vote('b')">乙更贴</button></div></div>
      <div v-else class="revealed-box"><b>本局已记分。</b><span>选择：{{ voted === 'a' ? '甲更贴' : voted === 'b' ? '乙更贴' : '都不确定' }}。结果只保存在本机。</span><button class="du-btn ft-export" type="button" @click="exportReport">导出本次报告</button><RouterLink to="/leaderboard">看大师榜 →</RouterLink></div>
    </section>
  </section>
</template>

<style scoped>
.ask { padding:28px 0 10px; }
.page-head { border-bottom:1px solid var(--line); padding-bottom:16px; }
.page-head h1 { margin:0; font-size:30px; letter-spacing:.12em; }
.page-head p:not(.kicker) { max-width:60ch; margin:8px 0 0; color:var(--ink-2); line-height:1.8; font-size:13px; }
.kicker { margin:0 0 6px; color:var(--accent-2); font-size:10px; letter-spacing:.2em; overflow-wrap:anywhere; }
.ask-form { display:grid; gap:15px; margin-top:20px; padding:18px; border:1px solid var(--line); border-radius:var(--radius); background:var(--bg-1); }
.ask-q { resize:vertical; line-height:1.7; }
.ask-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
.ask-hint,.ask-error { margin:0; color:var(--ink-3); font-size:11px; line-height:1.7; }
.ask-hint-warn { color:var(--tone-warn); }
.ask-fix { font:inherit; margin-left:6px; padding:0; border:0; background:none; color:var(--accent); cursor:pointer; text-decoration:underline; }
.ask-sex { display:flex; flex-wrap:wrap; gap:10px 16px; margin:0; padding:10px 12px; border:1px solid var(--line); border-radius:var(--radius); background:var(--surface-1); }
.ask-sex legend { padding:0 4px; }
.ask-sex label { display:inline-flex; align-items:center; gap:6px; min-height:32px; color:var(--ink-2); font-size:12px; cursor:pointer; }
.ask-sex input { accent-color:var(--accent); }
.ask-error { color:var(--tone-bad); }
.ask-warn { margin:0; padding:10px 12px; border:1px solid var(--tone-warn); border-radius:var(--radius); color:var(--ink-1); font-size:12px; line-height:1.75; background:var(--bg-1); }
.ask-warn a { color:var(--accent); }
.safety-card { padding:14px 16px; border:1px solid var(--tone-bad); border-radius:var(--radius); background:var(--bg-1); }
.safety-text { margin:0; white-space:pre-wrap; font:inherit; font-size:13px; line-height:1.9; color:var(--ink-1); }
.match-skeleton { display:grid; gap:12px; margin-top:22px; }
.match-skeleton-k { margin:0; color:var(--accent); font-size:12px; letter-spacing:.1em; }
.match-skeleton-h { margin:0; color:var(--ink-3); font-size:11px; line-height:1.7; }
.sk-answers { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
.sk-card { display:grid; gap:9px; padding:15px; border:1px solid var(--line); border-radius:var(--radius); background:var(--surface-1); }
.sk-line { height:11px; border-radius:4px; background:var(--line); opacity:.55; animation:sk-breathe 1.35s ease-in-out infinite; }
.sk-line:nth-child(2) { animation-delay:.12s; }
.sk-line:nth-child(3) { animation-delay:.24s; }
.sk-line:nth-child(4) { animation-delay:.36s; }
.sk-line:nth-child(5) { animation-delay:.48s; }
.sk-w40 { width:40%; }
.sk-w55 { width:55%; }
.sk-w70 { width:70%; }
@keyframes sk-breathe { 0%,100% { opacity:.35; } 50% { opacity:.7; } }
@media (prefers-reduced-motion: reduce) { .sk-line { animation:none; opacity:.5; } }
.ft-export { padding:4px 9px; font-size:11px; }
.match { display:grid; gap:15px; margin-top:22px; }
.match-head { display:flex; align-items:start; justify-content:space-between; gap:14px; }
.match-head h2 { margin:0; font-size:21px; }
.ask-question { margin:7px 0 0; color:var(--ink-2); font-size:13px; }
.blind-note,.revealed-box { padding:11px 13px; border:1px dashed var(--line); border-radius:var(--radius); color:var(--ink-3); font-size:12px; background:var(--surface-1); }
.blind-note.revealed { color:var(--tone-good); }
.answers { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
.vote { padding:16px; border:1px solid var(--accent-2); border-radius:var(--radius); background:var(--bg-1); }
.vote h3 { margin:0 0 6px; color:var(--ink-2); font-size:12px; letter-spacing:.08em; }
.vote p { margin:0 0 12px; color:var(--ink-3); font-size:11px; }
.vote-buttons { display:flex; gap:8px; flex-wrap:wrap; }
.revealed-box { display:flex; flex-wrap:wrap; gap:8px 14px; align-items:baseline; }
.revealed-box a { color:var(--accent); }
@media (max-width:650px) { .answers,.ask-grid,.sk-answers { grid-template-columns:1fr; } .match-head { align-items:flex-start; flex-direction:column; } }
</style>
