import { Agent } from '@mastra/core/agent'
import { consultTools } from './tools.ts'

/**
 * 可选的 Mastra 模型层。
 *
 * 配置 TIANJITAI_AGENT_MODEL 后启用（例如 deepseek/deepseek-chat）。
 * 如果使用 OpenAI 兼容网关（如星极/Astra 等），可同时设置：
 *   TIANJITAI_AGENT_BASE_URL=https://your-gateway.example/v1
 *   TIANJITAI_AGENT_API_KEY=...
 *   TIANJITAI_AGENT_MODEL=openai/<模型 ID>
 * 也兼容标准的 OPENAI_BASE_URL / OPENAI_API_KEY。此时会强制走 Chat Completions，
 * 因为不少中转网关的免费模型只实现了 /chat/completions，不支持 Responses API。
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

export function resolveAgentModel(env: NodeJS.ProcessEnv = process.env): string | null {
  const explicit = env.TIANJITAI_AGENT_MODEL?.trim()
  if (explicit) return explicit
  if (env.DEEPSEEK_API_KEY?.trim()) return 'deepseek/deepseek-chat'
  if (env.OPENAI_API_KEY?.trim()) return 'openai/gpt-4o-mini'
  return null
}

export function resolveAgentBaseUrl(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const raw = env.TIANJITAI_AGENT_BASE_URL?.trim() || env.OPENAI_BASE_URL?.trim()
  return raw ? raw.replace(/\/+$/, '') : undefined
}

export function resolveAgentApiKey(env: NodeJS.ProcessEnv = process.env): string | undefined {
  return env.TIANJITAI_AGENT_API_KEY?.trim() || env.OPENAI_API_KEY?.trim() || undefined
}

export function resolveAdvisorModelConfig(
  env: NodeJS.ProcessEnv = process.env,
): AdvisorModelConfig | string | null {
  const model = resolveAgentModel(env)
  if (!model) return null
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

export function resolveAdvisorTimeoutMs(env: NodeJS.ProcessEnv = process.env): number {
  const raw = Number(env.TIANJITAI_AGENT_TIMEOUT_MS)
  if (!Number.isFinite(raw) || raw <= 0) return 75_000
  return Math.min(Math.max(Math.round(raw), 5_000), 120_000)
}

export const agentModelId = resolveAgentModel()
const advisorModelConfig = resolveAdvisorModelConfig()

const ADVISOR_INSTRUCTIONS = `你是“天机台”的会诊记录整理员，负责在两位大师各自给出本地规则回答之后，写一段简短的“会诊补充”。

必须遵守：
1. 全部使用简体中文，语气克制、清楚，不模仿古文腔，不用“命中注定”“必应验”“大凶”等绝对化或恐吓表达。
2. 只依据输入的盘面事实、双方回答与检索到的古籍片段做归纳；不得编造星曜、四柱、引文或出处，没有依据就明说“本次没有可核引文”。
3. 不做医疗诊断、法律意见、投资建议，不预测死亡、重病或人身安全结果。
4. 输出 3 到 5 条短要点：先指出两师分歧的核心，再给出一个现实里可以执行的小步骤，最后提醒哪些事需要时间验证。
5. 不要复述整份报告，不要写标题，不要使用 Markdown 加粗或项目符号，总字数控制在 260 字以内。
6. 不要添加任何平台提示、登录引导、账号推荐或与原问题无关的话。`

let advisorAgent: Agent | null | undefined

export function getAdvisorAgent(): Agent | null {
  if (advisorAgent !== undefined) return advisorAgent
  if (!advisorModelConfig) {
    advisorAgent = null
    return advisorAgent
  }
  try {
    advisorAgent = new Agent({
      id: 'tianjitai-advisor',
      name: '天机台会诊整理员',
      instructions: ADVISOR_INSTRUCTIONS,
      model: advisorModelConfig,
      tools: consultTools,
    })
  } catch (error) {
    console.warn(
      '[tianjitai-agent] 初始化模型失败，回退本地规则：',
      error instanceof Error ? error.message : String(error),
    )
    advisorAgent = null
  }
  return advisorAgent
}