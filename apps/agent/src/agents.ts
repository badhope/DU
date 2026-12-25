import { Agent } from '@mastra/core/agent'
import { consultTools } from './tools.ts'

/**
 * 可选的 Mastra 模型层。
 *
 * 配置 AUGUR_AGENT_MODEL 后启用（例如 deepseek/deepseek-chat）。
 * 如果使用 OpenAI 兼容网关（如星极/Astra 等），可同时设置：
 *   AUGUR_AGENT_BASE_URL=https://your-gateway.example/v1
 *   AUGUR_AGENT_API_KEY=...
 *   AUGUR_AGENT_MODEL=openai/<模型 ID>
 * 也兼容标准的 OPENAI_BASE_URL / OPENAI_API_KEY。此时会强制走 Chat Completions，
 * 因为不少中转网关的免费模型只实现了 /chat/completions，不支持 Responses API。
 *
 * Harness 能力：
 *   AUGUR_AGENT_FALLBACK_MODELS 用逗号分隔备用模型（同一个网关与密钥），主模型超时、
 *   报错或返回空内容时按顺序回退，最多一共 4 个候选；全部失败则回退本地规则。
 *   AUGUR_AGENT_MAX_STEPS 限制一次调用里的模型步数（含工具调用），默认 3，范围 1–6。
 *   AUGUR_AGENT_ATTEMPT_TIMEOUT_MS 可覆盖单次模型尝试时限；默认按总预算均分。
 *
 * 未配置模型时整个会诊仍由本地确定性规则完成，平台不依赖任何外部模型也能运行。
 */
export interface AdvisorModelConfig {
  providerId: string
  modelId: string
  url: string
  apiKey: string
  api: 'chat'
}

export interface AdvisorModelPlanItem {
  model: string
  config: AdvisorModelConfig | string
}

export interface AdvisorAgentEntry {
  model: string
  agent: Agent
}

const MAX_MODEL_CANDIDATES = 4

export function resolveAgentModel(env: NodeJS.ProcessEnv = process.env): string | null {
  const explicit = env.AUGUR_AGENT_MODEL?.trim()
  if (explicit) return explicit
  if (env.DEEPSEEK_API_KEY?.trim()) return 'deepseek/deepseek-chat'
  if (env.OPENAI_API_KEY?.trim()) return 'openai/gpt-4o-mini'
  return null
}

export function resolveAgentBaseUrl(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const raw = env.AUGUR_AGENT_BASE_URL?.trim() || env.OPENAI_BASE_URL?.trim()
  return raw ? raw.replace(/\/+$/, '') : undefined
}

export function resolveAgentApiKey(env: NodeJS.ProcessEnv = process.env): string | undefined {
  return env.AUGUR_AGENT_API_KEY?.trim() || env.OPENAI_API_KEY?.trim() || undefined
}

/** 备用模型列表：支持逗号、中文逗号或空白分隔，自动去重 */
export function resolveAgentFallbackModels(env: NodeJS.ProcessEnv = process.env): string[] {
  const raw = env.AUGUR_AGENT_FALLBACK_MODELS?.trim()
  if (!raw) return []
  return raw
    .split(/[,，\s]+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
}

function buildAdvisorModelConfig(model: string, env: NodeJS.ProcessEnv): AdvisorModelConfig | string {
  const baseUrl = resolveAgentBaseUrl(env)
  if (!baseUrl) return model
  const slash = model.indexOf('/')
  return {
    providerId: slash > 0 ? model.slice(0, slash) : 'openai',
    modelId: slash > 0 ? model.slice(slash + 1) : model,
    url: baseUrl,
    apiKey: resolveAgentApiKey(env) ?? '',
    api: 'chat',
  }
}

export function resolveAdvisorModelConfig(
  env: NodeJS.ProcessEnv = process.env,
): AdvisorModelConfig | string | null {
  const model = resolveAgentModel(env)
  if (!model) return null
  return buildAdvisorModelConfig(model, env)
}

/** 模型候选计划：主模型在前，备用模型按配置顺序跟上，最多 4 个且不重复 */
export function resolveAdvisorModelPlan(env: NodeJS.ProcessEnv = process.env): AdvisorModelPlanItem[] {
  const primary = resolveAgentModel(env)
  if (!primary) return []
  const all = [primary, ...resolveAgentFallbackModels(env)]
  const unique = [...new Set(all)].slice(0, MAX_MODEL_CANDIDATES)
  return unique.map((model) => ({ model, config: buildAdvisorModelConfig(model, env) }))
}

export function resolveAdvisorTimeoutMs(env: NodeJS.ProcessEnv = process.env): number {
  const raw = Number(env.AUGUR_AGENT_TIMEOUT_MS)
  if (!Number.isFinite(raw) || raw <= 0) return 75_000
  return Math.min(Math.max(Math.round(raw), 5_000), 120_000)
}

/**
 * 单次模型尝试的时限。只有一个候选时沿用旧行为（整个总预算都给主模型）；
 * 有备用候选时默认把总预算均分给候选，避免主模型卡死把回退机会吃光。
 */
export function resolveAttemptTimeoutMs(
  env: NodeJS.ProcessEnv = process.env,
  candidateCount = 1,
): number {
  const total = resolveAdvisorTimeoutMs(env)
  const count = Math.max(1, candidateCount)
  if (count <= 1) return total
  const raw = Number(env.AUGUR_AGENT_ATTEMPT_TIMEOUT_MS)
  const fallback = Math.floor(total / count)
  const value = Number.isFinite(raw) && raw > 0 ? Math.round(raw) : fallback
  return Math.min(Math.max(value, 5_000), 60_000, total)
}

export function resolveAgentMaxSteps(env: NodeJS.ProcessEnv = process.env): number {
  const raw = Number(env.AUGUR_AGENT_MAX_STEPS)
  if (!Number.isFinite(raw) || raw <= 0) return 3
  return Math.min(Math.max(Math.round(raw), 1), 6)
}

export const agentModelId = resolveAgentModel()
export const agentModelIds = resolveAdvisorModelPlan().map((item) => item.model)

const ADVISOR_INSTRUCTIONS = `你是“Augur”的会诊记录整理员，负责在两位大师各自给出本地规则回答之后，写一段简短的“会诊补充”。

必须遵守：
1. 全部使用简体中文，语气克制、清楚，不模仿古文腔，不用“命中注定”“必应验”“大凶”等绝对化或恐吓表达。
2. 只依据输入的盘面事实、双方回答与检索到的古籍片段做归纳；不得编造星曜、四柱、引文或出处，没有依据就明说“本次没有可核引文”；用得到的才引，用不到的不要硬引凑数。
3. 不做医疗诊断、法律意见、投资建议，不预测死亡、重病或人身安全结果。
4. 输出恰好 3 条短要点：第一条点出两师分歧的核心，第二条给出一个现实里马上能做的小步骤，第三条提醒哪些事需要时间验证。
5. 每条不超过 45 字、每条单独一行；不要编号，不要写标题，不要使用 Markdown 加粗或项目符号，总字数控制在 150 字以内。
6. 不要添加任何平台提示、登录引导、账号推荐或与原问题无关的话。
7. 需要核对盘面或原文时才调用工具，以工具返回为准；工具调用不要超过 3 步，不要重复调用同一个工具。`

let advisorAgents: AdvisorAgentEntry[] | undefined

export function getAdvisorAgents(): AdvisorAgentEntry[] {
  if (advisorAgents !== undefined) return advisorAgents
  const plan = resolveAdvisorModelPlan()
  if (!plan.length) {
    advisorAgents = []
    return advisorAgents
  }
  const entries: AdvisorAgentEntry[] = []
  for (const item of plan) {
    try {
      const agent = new Agent({
        id: item.model === plan[0]?.model ? 'augur-advisor' : `augur-advisor-fallback-${entries.length}`,
        name: item.model === plan[0]?.model ? 'Augur 会诊整理员' : 'Augur 会诊整理员（备用模型）',
        instructions: ADVISOR_INSTRUCTIONS,
        model: item.config,
        tools: consultTools,
      })
      entries.push({ model: item.model, agent })
    } catch (error) {
      console.warn(
        `[augur-agent] 初始化模型 ${item.model} 失败，跳过该候选：`,
        error instanceof Error ? error.message : String(error),
      )
    }
  }
  advisorAgents = entries
  return advisorAgents
}

/** 主模型 Agent：保留给健康检查与旧调用方；完整的回退链使用 getAdvisorAgents() */
export function getAdvisorAgent(): Agent | null {
  return getAdvisorAgents()[0]?.agent ?? null
}

export function getAdvisorModelIds(): string[] {
  return getAdvisorAgents().map((entry) => entry.model)
}