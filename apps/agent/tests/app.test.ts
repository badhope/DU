import { describe, expect, it } from 'vitest'
import { app } from '../src/app.ts'

describe('天机台 AI 会诊模块 HTTP 接口', () => {
  it('健康检查返回服务信息', async () => {
    const res = await app.request('/health')
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean; service: string; version: string; mode: string }
    expect(body.ok).toBe(true)
    expect(body.service).toBe('tianjitai-agent')
    expect(body.version).toBe('0.0.2')
    expect(['local', 'mastra']).toContain(body.mode)
  })

  it('未配置模型时也能完成会诊并返回两师盲测', async () => {
    const res = await app.request('/api/consult', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ question: '下个月换工作要注意什么？', domain: 'career' }),
    })
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      ok: boolean
      data: { match: { answers: Array<{ masterId: string; text: string }> }; mode: string; engine: string }
    }
    expect(body.ok).toBe(true)
    expect(body.data.match.answers).toHaveLength(2)
    expect(body.data.mode).toBe('local')
    expect(body.data.engine).toBe('local')
    expect(body.data.match.answers[0]?.text.length ?? 0).toBeGreaterThan(100)
  })

  it('有生辰时走入八字与紫微会诊', async () => {
    const res = await app.request('/api/consult', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        question: '今年适合换一个城市发展吗？',
        domain: 'career',
        birth: { date: '1995-08-16', time: '14:30', gender: 'female' },
      }),
    })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean; data: { match: { masterIds: string[] } } }
    expect(body.ok).toBe(true)
    expect([...body.data.match.masterIds].sort()).toEqual(['ziping', 'ziwei'])
  })

  it('非法输入返回 400', async () => {
    const res = await app.request('/api/consult', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ question: 'a' }),
    })
    expect(res.status).toBe(400)
    const body = (await res.json()) as { ok: boolean; code: string }
    expect(body.ok).toBe(false)
    expect(body.code).toBe('INVALID_INPUT')
  })

  it('危机内容被安全网关拦截', async () => {
    const res = await app.request('/api/consult', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ question: '我最近压力很大，不想活了，想自杀' }),
    })
    expect(res.status).toBe(422)
    const body = (await res.json()) as { ok: boolean; code: string; message: string }
    expect(body.ok).toBe(false)
    expect(body.code).toBe('SAFETY_BLOCK')
    expect(body.message.length).toBeGreaterThan(4)
  })
})