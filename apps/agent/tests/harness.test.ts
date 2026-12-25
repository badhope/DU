import { describe, expect, it } from 'vitest'
import {
  resolveAdvisorModelPlan,
  resolveAgentMaxSteps,
  resolveAttemptTimeoutMs,
  resolveAdvisorTimeoutMs,
} from '../src/agents.ts'
import { runAdvisorHarness, summarizeAgentOutput, type AdvisorCandidateRunner } from '../src/harness.ts'
import { getHarnessMetrics, recordConsultRun, resetConsultMetrics } from '../src/metrics.ts'

const neverResolving: AdvisorCandidateRunner = {
  model: 'primary-timeout',
  run: (_prompt, signal) =>
    new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => {
        const error = new Error('aborted')
        error.name = 'AbortError'
        reject(error)
      })
    }),
}

describe('Agent harness 模型计划与预算', () => {
  it('主模型 + 备用模型按顺序去重，最多 4 个候选', () => {
    const plan = resolveAdvisorModelPlan({
      AUGUR_AGENT_MODEL: 'openai/primary',
      AUGUR_AGENT_FALLBACK_MODELS: 'openai/backup-1, openai/backup-2，openai/primary\nopenai/backup-3,openai/backup-4',
      AUGUR_AGENT_BASE_URL: 'https://gateway.example/v1/',
      AUGUR_AGENT_API_KEY: 'test-key',
    })
    expect(plan.map((item) => item.model)).toEqual([
      'openai/primary',
      'openai/backup-1',
      'openai/backup-2',
      'openai/backup-3',
    ])
    expect(plan[1]?.config).toMatchObject({
      providerId: 'openai',
      modelId: 'backup-1',
      url: 'https://gateway.example/v1',
      api: 'chat',
    })
  })

  it('未配置主模型时不启用备用模型', () => {
    expect(resolveAdvisorModelPlan({ AUGUR_AGENT_FALLBACK_MODELS: 'openai/backup' })).toEqual([])
  })

  it('单候选沿用总预算；多候选按总预算均分并支持覆盖与限幅', () => {
    expect(resolveAdvisorTimeoutMs({})).toBe(75_000)
    expect(resolveAttemptTimeoutMs({}, 1)).toBe(75_000)
    expect(resolveAttemptTimeoutMs({}, 3)).toBe(25_000)
    expect(resolveAttemptTimeoutMs({ AUGUR_AGENT_ATTEMPT_TIMEOUT_MS: '12000' }, 2)).toBe(12_000)
    expect(resolveAttemptTimeoutMs({ AUGUR_AGENT_TIMEOUT_MS: '9000' }, 3)).toBe(5_000)
    expect(resolveAttemptTimeoutMs({ AUGUR_AGENT_TIMEOUT_MS: '9000', AUGUR_AGENT_ATTEMPT_TIMEOUT_MS: '99999' }, 2)).toBe(9_000)
  })

  it('工具调用步数默认 3 并限制在 1–6', () => {
    expect(resolveAgentMaxSteps({})).toBe(3)
    expect(resolveAgentMaxSteps({ AUGUR_AGENT_MAX_STEPS: '5' })).toBe(5)
    expect(resolveAgentMaxSteps({ AUGUR_AGENT_MAX_STEPS: '0' })).toBe(3)
    expect(resolveAgentMaxSteps({ AUGUR_AGENT_MAX_STEPS: '99' })).toBe(6)
  })
})

describe('Agent harness 回退链', () => {
  it('主模型成功时不标记回退，并汇总工具与 Token', async () => {
    const result = await runAdvisorHarness({
      candidates: [
        {
          model: 'primary',
          run: async () => ({
            text: '  会诊补充正文  ',
            toolCalls: ['search-classics', 'search-classics', 'calculate-bazi'],
            toolErrors: 0,
            steps: 2,
            tokens: 320,
          }),
        },
        { model: 'backup', run: async () => ({ text: '不会被调用' }) },
      ],
      prompt: 'test',
      totalTimeoutMs: 500,
      attemptTimeoutMs: 300,
    })
    expect(result.mode).toBe('mastra')
    expect(result.model).toBe('primary')
    expect(result.agentNote).toBe('会诊补充正文')
    expect(result.fallbackUsed).toBe(false)
    expect(result.degraded).toBe(false)
    expect(result.attempts).toHaveLength(1)
    expect(result.attempts[0]).toMatchObject({ model: 'primary', status: 'success', toolErrors: 0, steps: 2, tokens: 320 })
    expect(result.toolCalls).toEqual(['search-classics', 'calculate-bazi'])
  })

  it('主模型超时后切换到备用模型并记录 fallbackUsed', async () => {
    const result = await runAdvisorHarness({
      candidates: [
        neverResolving,
        { model: 'backup', run: async () => ({ text: '备用模型的补充', toolCalls: ['search-classics'] }) },
      ],
      prompt: 'test',
      totalTimeoutMs: 800,
      attemptTimeoutMs: 80,
    })
    expect(result.mode).toBe('mastra')
    expect(result.model).toBe('backup')
    expect(result.agentNote).toBe('备用模型的补充')
    expect(result.fallbackUsed).toBe(true)
    expect(result.degraded).toBe(false)
    expect(result.attempts.map((attempt) => `${attempt.model}:${attempt.status}`)).toEqual([
      'primary-timeout:timeout',
      'backup:success',
    ])
    expect(result.attempts[0]?.error).toContain('超过单次尝试时限')
  })

  it('主模型返回空内容时继续尝试备用模型', async () => {
    const result = await runAdvisorHarness({
      candidates: [
        { model: 'empty-primary', run: async () => ({ text: '   ' }) },
        { model: 'backup', run: async () => ({ text: '有效补充' }) },
      ],
      prompt: 'test',
      totalTimeoutMs: 500,
      attemptTimeoutMs: 200,
    })
    expect(result.model).toBe('backup')
    expect(result.attempts.map((attempt) => attempt.status)).toEqual(['empty', 'success'])
    expect(result.fallbackUsed).toBe(true)
  })

  it('备用模型出错后继续下一个候选，直到有一个成功', async () => {
    const result = await runAdvisorHarness({
      candidates: [
        {
          model: 'primary',
          run: async () => {
            throw new Error('upstream 502')
          },
        },
        {
          model: 'backup-1',
          run: async () => {
            throw new Error('rate limited')
          },
        },
        { model: 'backup-2', run: async () => ({ text: '第三位成功' }) },
      ],
      prompt: 'test',
      totalTimeoutMs: 900,
      attemptTimeoutMs: 200,
    })
    expect(result.model).toBe('backup-2')
    expect(result.attempts.map((attempt) => attempt.status)).toEqual(['error', 'error', 'success'])
    expect(result.attempts[0]?.error).toContain('upstream 502')
  })

  it('全部候选失败时降级本地，不抛异常', async () => {
    const result = await runAdvisorHarness({
      candidates: [
        {
          model: 'primary',
          run: async () => {
            throw new Error('down')
          },
        },
        neverResolving,
      ],
      prompt: 'test',
      totalTimeoutMs: 500,
      attemptTimeoutMs: 60,
    })
    expect(result.mode).toBe('local')
    expect(result.model).toBeNull()
    expect(result.agentNote).toBeNull()
    expect(result.degraded).toBe(true)
    expect(result.fallbackUsed).toBe(true)
    expect(result.attempts.map((attempt) => attempt.status)).toEqual(['error', 'timeout'])
  })

  it('没有配置模型时保持本地模式且不标记降级', async () => {
    const result = await runAdvisorHarness({
      candidates: [],
      prompt: 'test',
      totalTimeoutMs: 500,
      attemptTimeoutMs: 200,
    })
    expect(result).toMatchObject({
      mode: 'local',
      model: null,
      agentNote: null,
      fallbackUsed: false,
      degraded: false,
      attempts: [],
    })
  })

  it('总预算耗尽后不再发起后续候选', async () => {
    let calls = 0
    let clock = 0
    const result = await runAdvisorHarness({
      candidates: [
        {
          model: 'primary',
          run: async () => {
            calls += 1
            clock += 1000
            throw new Error('slow failure')
          },
        },
        {
          model: 'backup',
          run: async () => {
            calls += 1
            return { text: '不应被调用' }
          },
        },
      ],
      prompt: 'test',
      totalTimeoutMs: 500,
      attemptTimeoutMs: 100,
      now: () => clock,
    })
    expect(calls).toBe(1)
    expect(result.attempts.map((attempt) => attempt.status)).toEqual(['error', 'timeout'])
    expect(result.attempts[1]?.error).toContain('总预算已用尽')
    expect(result.degraded).toBe(true)
  })
})

describe('Agent 输出摘要与指标聚合', () => {
  it('从 Mastra 风格返回值中提取工具名、错误数与用量', () => {
    const summary = summarizeAgentOutput({
      text: '整理完成',
      toolCalls: [
        { payload: { toolName: 'search-classics', args: { query: '用神' } } },
        { payload: { toolName: 'search-classics' } },
        { toolName: 'calculate-bazi' },
      ],
      toolResults: [
        { payload: { toolName: 'search-classics', result: {} } },
        { payload: { toolName: 'calculate-bazi', isError: true } },
      ],
      steps: [{}, {}, {}],
      totalUsage: { inputTokens: 100, outputTokens: 60, totalTokens: 160 },
    })
    expect(summary).toEqual({
      text: '整理完成',
      toolCalls: ['search-classics', 'calculate-bazi'],
      toolErrors: 1,
      steps: 3,
      tokens: 160,
    })
  })

  it('缺少字段时返回安全的空摘要', () => {
    expect(summarizeAgentOutput(null)).toEqual({ text: '', toolCalls: [], toolErrors: 0, steps: 0, tokens: null })
  })

  it('指标按模式、模型、工具聚合，并保留最近运行摘要', () => {
    resetConsultMetrics()
    expect(getHarnessMetrics()).toMatchObject({ total: 0, successRate: 0, fallbackRuns: 0, degradedRuns: 0, avgDurationMs: 0 })

    recordConsultRun({
      id: 'run-1',
      at: 1000,
      durationMs: 100,
      mode: 'mastra',
      model: 'primary',
      configuredModels: ['primary'],
      attempts: [{ model: 'primary', status: 'success', durationMs: 80, toolCalls: ['search-classics'], toolErrors: 0, steps: 2, tokens: 120 }],
      fallbackUsed: false,
      degraded: false,
      toolCalls: ['search-classics'],
      toolErrors: 0,
      steps: 2,
      tokens: 120,
      passageCount: 3,
      domain: 'career',
    })
    recordConsultRun({
      id: 'run-2',
      at: 2000,
      durationMs: 300,
      mode: 'mastra',
      model: 'backup',
      configuredModels: ['primary', 'backup'],
      attempts: [
        { model: 'primary', status: 'timeout', durationMs: 120, toolCalls: [], toolErrors: 0, steps: 0, tokens: null, error: 'timeout' },
        { model: 'backup', status: 'success', durationMs: 150, toolCalls: ['calculate-meihua'], toolErrors: 1, steps: 1, tokens: 80 },
      ],
      fallbackUsed: true,
      degraded: false,
      toolCalls: ['calculate-meihua'],
      toolErrors: 1,
      steps: 1,
      tokens: 80,
      passageCount: 2,
      domain: 'general',
    })
    recordConsultRun({
      id: 'run-3',
      at: 3000,
      durationMs: 50,
      mode: 'local',
      model: null,
      configuredModels: ['primary'],
      attempts: [{ model: 'primary', status: 'error', durationMs: 45, toolCalls: [], toolErrors: 0, steps: 0, tokens: null, error: 'down' }],
      fallbackUsed: false,
      degraded: true,
      toolCalls: [],
      toolErrors: 0,
      steps: 0,
      tokens: null,
      passageCount: 0,
      domain: 'study',
    })

    const metrics = getHarnessMetrics()
    expect(metrics.total).toBe(3)
    expect(metrics.byMode).toEqual({ local: 1, mastra: 2 })
    expect(metrics.successRate).toBe(0.667)
    expect(metrics.fallbackRuns).toBe(1)
    expect(metrics.degradedRuns).toBe(1)
    expect(metrics.avgDurationMs).toBe(150)
    expect(metrics.p95DurationMs).toBe(300)
    expect(metrics.toolErrors).toBe(1)
    expect(metrics.tokensUsed).toBe(200)
    expect(metrics.toolUsage).toEqual({ 'search-classics': 1, 'calculate-meihua': 1 })
    expect(metrics.models.primary).toMatchObject({ attempts: 3, successes: 1, timeouts: 1, failures: 1 })
    expect(metrics.models.backup).toMatchObject({ attempts: 1, successes: 1 })
    expect(metrics.recent).toHaveLength(3)
    expect(metrics.recent[0]?.id).toBe('run-3')
    expect(metrics.recent[1]?.attempts).toEqual([
      { model: 'primary', status: 'timeout', durationMs: 120 },
      { model: 'backup', status: 'success', durationMs: 150 },
    ])
    resetConsultMetrics()
  })
})