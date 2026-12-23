import { Agent } from '@mastra/core/agent'
import { consultTools } from './tools.ts'

/**
 * 可选的 Mastra 模型层。
 *
 * 配置 TIANJI_AGENT_MODEL 后才启用（例如 deepseek/deepseek-chat）；
 * 未配置时整个会诊仍由本地确定性规则完成，平台不依赖任何外部模型也能运行。
 */
export function resolveAgentModel(): string | null {
  const explicit = process.env.TIANJI_AGENT_MODEL?.trim()
  if (explicit) return explicit
  if (process.env.DEEPSEEK_API_KEY?.trim()) return 'deepseek/deepseek-chat'
  if (process.env.OPENAI_API_KEY?.trim()) return 'openai/gpt-4o-mini'
  return null
}

export const agentModelId = resolveAgentModel()

const ADVISOR_INSTRUCTIONS = `你是“天机台”的会诊记录整理员，负责在两位大师各自给出本地规则回答之后，写一段简短的“会诊补充”。

必须遵守：
1. 全部使用简体中文，语气克制、清楚，不模仿古文腔，不用“命中注定”“必应验”“大凶”等绝对化或恐吓表达。
2. 只依据输入的盘面事实、双方回答与检索到的古籍片段做归纳；不得编造星曜、四柱、引文或出处，没有依据就明说“本次没有可核引文”。
3. 不做医疗诊断、法律意见、投资建议，不预测死亡、重病或人身安全结果。
4. 输出 3 到 5 条短要点：先指出两师分歧的核心，再给出一个现实里可以执行的小步骤，最后提醒哪些事需要时间验证。
5. 不要复述整份报告，不要写标题，总字数控制在 260 字以内。`

let advisorAgent: Agent | null | undefined

export function getAdvisorAgent(): Agent | null {
  if (advisorAgent !== undefined) return advisorAgent
  if (!agentModelId) {
    advisorAgent = null
    return advisorAgent
  }
  try {
    advisorAgent = new Agent({
      id: 'tianji-advisor',
      name: '天机台会诊整理员',
      instructions: ADVISOR_INSTRUCTIONS,
      model: agentModelId,
      tools: consultTools,
    })
  } catch {
    advisorAgent = null
  }
  return advisorAgent
}