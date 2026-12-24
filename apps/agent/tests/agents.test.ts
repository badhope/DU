import { describe, expect, it } from 'vitest'
import {
  resolveAdvisorModelConfig,
  resolveAdvisorTimeoutMs,
  resolveAgentBaseUrl,
  resolveAgentModel,
} from '../src/agents.ts'

describe('Agent 模型配置解析', () => {
  it('未配置模型时保持本地规则模式', () => {
    expect(resolveAgentModel({})).toBeNull()
    expect(resolveAdvisorModelConfig({})).toBeNull()
  })

  it('兼容 OpenAI 兼容网关的 Base URL 与 Key，并强制 Chat Completions', () => {
    const config = resolveAdvisorModelConfig({
      TIANJITAI_AGENT_MODEL: 'deepseek-v4.1-flash-CH',
      TIANJITAI_AGENT_BASE_URL: 'https://astra.example/v1/',
      TIANJITAI_AGENT_API_KEY: 'test-key',
    })
    expect(config).toEqual({
      providerId: 'openai',
      modelId: 'deepseek-v4.1-flash-CH',
      url: 'https://astra.example/v1',
      apiKey: 'test-key',
      api: 'chat',
    })
  })

  it('已带 provider 前缀的模型 ID 不重复添加 openai/', () => {
    const config = resolveAdvisorModelConfig({
      TIANJITAI_AGENT_MODEL: 'openai/glm-5.3-flash-BI',
      OPENAI_BASE_URL: 'https://gateway.example/v1',
      OPENAI_API_KEY: 'test-key',
    })
    expect(config).toMatchObject({
      providerId: 'openai',
      modelId: 'glm-5.3-flash-BI',
      url: 'https://gateway.example/v1',
      api: 'chat',
    })
  })

  it('未配置自定义网关时保持原有 provider/model 字符串', () => {
    expect(resolveAgentModel({ DEEPSEEK_API_KEY: 'test-key' })).toBe('deepseek/deepseek-chat')
    expect(resolveAdvisorModelConfig({ DEEPSEEK_API_KEY: 'test-key' })).toBe('deepseek/deepseek-chat')
    expect(resolveAgentBaseUrl({ OPENAI_BASE_URL: 'https://gateway.example/v1///' })).toBe(
      'https://gateway.example/v1',
    )
  })

  it('会诊超时在合理范围内并支持环境变量配置', () => {
    expect(resolveAdvisorTimeoutMs({})).toBe(75_000)
    expect(resolveAdvisorTimeoutMs({ TIANJITAI_AGENT_TIMEOUT_MS: '30000' })).toBe(30_000)
    expect(resolveAdvisorTimeoutMs({ TIANJITAI_AGENT_TIMEOUT_MS: '1' })).toBe(5_000)
    expect(resolveAdvisorTimeoutMs({ TIANJITAI_AGENT_TIMEOUT_MS: '999999' })).toBe(120_000)
  })
})