import { createStep, createWorkflow } from '@mastra/core/workflows'
import { z } from 'zod'
import {
  SafetyBlockError,
  checkSafety,
  composeBlindMatch,
  isBlocking,
  passagesForPrompt,
  retrievePassages,
  type AskRequest,
  type MasterId,
  type ReadingDomain,
} from '@tianjitai/core'
import { getAdvisorAgent, agentModelId, resolveAdvisorTimeoutMs } from './agents.ts'

const DomainSchema = z.enum(['career', 'love', 'study', 'health', 'wealth', 'family', 'general'])
const MasterSchema = z.enum(['ziping', 'meihua', 'ziwei', 'qimen', 'liuren', 'xiangfa'])
const BirthSchema = z.object({
  date: z.string(),
  time: z.string(),
  gender: z.enum(['male', 'female', 'unknown']).default('unknown'),
  longitude: z.number().optional(),
})
const PassageSchema = z.object({
  book: z.string(),
  loc: z.string(),
  text: z.string(),
})

export const ConsultInputSchema = z.object({
  question: z.string().trim().min(2, '问题至少写两个字').max(600, '问题请控制在 600 字以内'),
  domain: DomainSchema.default('general'),
  birth: BirthSchema.optional(),
  askedAt: z.number().int().positive().optional(),
})
export type ConsultInput = z.infer<typeof ConsultInputSchema>

const RequestSchema = z.object({
  question: z.string(),
  domain: DomainSchema,
  birth: z
    .object({
      date: z.string(),
      time: z.string(),
      gender: z.enum(['male', 'female', 'unknown']).optional(),
      longitude: z.number().optional(),
    })
    .optional(),
  askedAt: z.number(),
})

const PreparedSchema = z.object({
  request: RequestSchema,
  masterA: MasterSchema,
  masterB: MasterSchema,
  passages: z.array(PassageSchema),
})

const ConsultedSchema = z.object({
  request: RequestSchema,
  masterA: MasterSchema,
  masterB: MasterSchema,
  passages: z.array(PassageSchema),
  match: z.any(),
})

const WorkflowOutputSchema = z.object({
  match: z.any(),
  mode: z.enum(['local', 'mastra']),
  model: z.string().nullable(),
  passages: z.array(PassageSchema),
  agentNote: z.string().nullable(),
})

const DOMAIN_TERMS: Record<ReadingDomain, string> = {
  career: '事业',
  love: '婚姻',
  study: '学业',
  health: '养生',
  wealth: '财',
  family: '家庭',
  general: '变易',
}

async function safeRetrieve(question: string, domain: ReadingDomain, books: string[]) {
  try {
    const direct = await retrievePassages(question, books, 4)
    if (direct.length) return direct
    return await retrievePassages(DOMAIN_TERMS[domain], books, 4)
  } catch {
    return []
  }
}

const prepareStep = createStep({
  id: 'prepare-consult',
  description: '安全网关检查、选择两位不同门派的大师、检索可核对的古籍片段',
  inputSchema: ConsultInputSchema,
  outputSchema: PreparedSchema,
  execute: async ({ inputData }) => {
    const verdict = checkSafety(inputData.question)
    if (isBlocking(verdict)) {
      throw new SafetyBlockError(verdict.message ?? '该问题不适合用术数工具回答，请先照顾好自己的现实状况。', verdict.level)
    }
    const request: AskRequest = {
      question: inputData.question,
      domain: inputData.domain as ReadingDomain,
      ...(inputData.birth ? { birth: inputData.birth } : {}),
      askedAt: inputData.askedAt ?? Date.now(),
    }
    const masterA: MasterId = 'ziping'
    const masterB: MasterId = request.birth ? 'ziwei' : 'meihua'
    const books = request.birth ? ['滴天髓', '三命通会', '紫微斗数全书'] : ['梅花易数', '京氏易传', '滴天髓']
    const passages = await safeRetrieve(request.question, request.domain, books)
    return {
      request: {
        ...request,
        ...(request.birth ? { birth: request.birth } : {}),
      },
      masterA,
      masterB,
      passages,
    }
  },
})

const consultStep = createStep({
  id: 'compose-blind-match',
  description: '调用确定性内核排盘并分别生成两师本地规则回答',
  inputSchema: PreparedSchema,
  outputSchema: ConsultedSchema,
  execute: async ({ inputData }) => {
    const request: AskRequest = {
      question: inputData.request.question,
      domain: inputData.request.domain as ReadingDomain,
      ...(inputData.request.birth ? { birth: inputData.request.birth } : {}),
      askedAt: inputData.request.askedAt,
    }
    const match = await composeBlindMatch(request, [inputData.masterA as MasterId, inputData.masterB as MasterId])
    return {
      request: inputData.request,
      masterA: inputData.masterA,
      masterB: inputData.masterB,
      passages: inputData.passages,
      match,
    }
  },
})

const advisorStep = createStep({
  id: 'advisor-note',
  description: '若配置了 Mastra 模型，则补充一段克制的会诊整理；否则保持纯本地结果',
  inputSchema: ConsultedSchema,
  outputSchema: WorkflowOutputSchema,
  execute: async ({ inputData }) => {
    const base = {
      match: inputData.match,
      mode: 'local' as const,
      model: agentModelId,
      passages: inputData.passages,
      agentNote: null as string | null,
    }
    const agent = getAdvisorAgent()
    if (!agent) return base

    try {
      const answerBrief = (inputData.match as { answers?: Array<{ masterId: string; text: string }> }).answers
      const brief =
        answerBrief?.map((item) => `【${item.masterId} 的回答摘要】\n${item.text.slice(0, 1400)}`).join('\n\n') ??
        '本次没有可用的回答摘要。'
      const prompt = [
        `用户问题：${inputData.request.question}`,
        `领域：${inputData.request.domain}`,
        `可核对的古籍片段：\n${passagesForPrompt(inputData.passages)}`,
        brief,
        '请按系统要求，只输出 3 到 5 条简短的会诊补充，不要复述整份报告。',
      ].join('\n\n')

      let timer: ReturnType<typeof setTimeout> | undefined
      const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('ADVISOR_TIMEOUT')), resolveAdvisorTimeoutMs())
      })
      const response = await Promise.race([agent.generate(prompt), timeout]).finally(() => {
        if (timer) clearTimeout(timer)
      })
      const note = typeof response.text === 'string' ? response.text.trim() : ''
      if (!note) {
        console.warn('[tianjitai-agent] 模型返回空内容，回退本地规则')
        return base
      }
      return { ...base, mode: 'mastra' as const, agentNote: note.slice(0, 900) }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      console.warn(`[tianjitai-agent] 模型会诊不可用，回退本地规则：${message.slice(0, 240)}`)
      return base
    }
  },
})

export const consultWorkflow = createWorkflow({
  id: 'tianjitai-consult',
  description: '天机台会诊工作流：安全网关 → 确定性盲测 → 可选 Mastra 整理',
  inputSchema: ConsultInputSchema,
  outputSchema: WorkflowOutputSchema,
})
  .then(prepareStep)
  .then(consultStep)
  .then(advisorStep)
  .commit()

export async function runConsult(input: ConsultInput) {
  const run = await consultWorkflow.createRun()
  return run.start({ inputData: input })
}