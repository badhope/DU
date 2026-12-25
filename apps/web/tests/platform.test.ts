import { describe, expect, it, beforeEach } from 'vitest'
import { decryptJson, decryptText, encryptJson, encryptText, hashIdentity, newId, safeEqual } from '../server/utils/crypto'
import {
  BirthSchema,
  ClaimUpdateSchema,
  DOMAIN_LABEL,
  DOMAIN_OPTIONS,
  ProfileSaveSchema,
  ReadingCreateSchema,
  OracleDrawSchema,
  VoteSchema,
} from '../../../packages/shared/src/index'
import { ORACLE_SIGNS, analyzeOracleQuestion, drawOracle } from '../server/utils/oracle'
import { sanitizeSharedMatch } from '../server/utils/readings'
import { assignableRoles, checkRoleChange } from '../server/utils/admin'
import { filterLedgerRows, queryLedgerRows, sortLedgerRows, type LedgerRowLike } from '../app/utils/ledger'
import { filterReadingRows, queryReadingRows, sortReadingRows, type ReadingRowLike } from '../app/utils/readings'

describe('平台服务端加密工具', () => {
  beforeEach(() => {
    process.env.AUGUR_ENCRYPTION_KEY = 'unit-test-encryption-key-for-augur'
  })

  it('AES-256-GCM 加解密可逆且每次密文不同', () => {
    const plain = '出生信息：1995-08-16 14:30，女'
    const a = encryptText(plain)
    const b = encryptText(plain)
    expect(a).not.toBe(b)
    expect(a.startsWith('v1.')).toBe(true)
    expect(decryptText(a)).toBe(plain)
    expect(decryptText(b)).toBe(plain)
  })

  it('密文被篡改时解密失败', () => {
    const payload = encryptText('secret')
    const parts = payload.split('.')
    parts[3] = `${parts[3]!.slice(0, -2)}xx`
    expect(() => decryptText(parts.join('.'))).toThrow()
  })

  it('JSON 加解密保持结构', () => {
    const value = { pillars: ['乙亥', '甲申', '己卯', '辛未'], score: 3, flag: true }
    expect(decryptJson(encryptJson(value))).toEqual(value)
  })

  it('身份哈希不可逆且稳定，安全比较不会误判', () => {
    expect(hashIdentity('user:abc')).toBe(hashIdentity('user:abc'))
    expect(hashIdentity('user:abc')).not.toBe(hashIdentity('user:abd'))
    expect(hashIdentity('user:abc')).toHaveLength(32)
    expect(safeEqual('same-token', 'same-token')).toBe(true)
    expect(safeEqual('same-token', 'other-token')).toBe(false)
    expect(safeEqual('short', 'longer')).toBe(false)
  })

  it('ID 前缀符合业务约定', () => {
    expect(newId('rd')).toMatch(/^rd_[A-Za-z0-9_-]{12,}$/)
    expect(newId('pf')).toMatch(/^pf_/)
    expect(newId('rd')).not.toBe(newId('rd'))
  })
})

describe('共享契约与中文标签', () => {
  it('领域标签全部为中文且覆盖 7 个分类', () => {
    expect(DOMAIN_OPTIONS).toHaveLength(7)
    for (const option of DOMAIN_OPTIONS) {
      expect(option.label).toMatch(/[\u4e00-\u9fff]/)
      expect(DOMAIN_LABEL[option.value]).toBe(option.label)
    }
  })

  it('问事请求校验：问题长度、领域与生辰格式', () => {
    expect(ReadingCreateSchema.safeParse({ question: '下个月换工作要注意什么？', domain: 'career' }).success).toBe(true)
    expect(ReadingCreateSchema.safeParse({ question: 'a' }).success).toBe(false)
    expect(ReadingCreateSchema.safeParse({ question: '这个问题够长', domain: 'unknown-domain' }).success).toBe(false)
    expect(
      ReadingCreateSchema.safeParse({
        question: '这个问题够长',
        domain: 'love',
        birth: { date: '1995-08-16', time: '14:30', gender: 'female' },
      }).success,
    ).toBe(true)
    expect(
      ReadingCreateSchema.safeParse({
        question: '这个问题够长',
        birth: { date: '1995/08/16', time: '25:00' },
      }).success,
    ).toBe(false)
  })

  it('出生档案必须明确同意，经度范围受限', () => {
    const base = { name: '本人', date: '1995-08-16', time: '14:30', gender: 'female' }
    expect(ProfileSaveSchema.safeParse({ ...base, consent: true }).success).toBe(true)
    expect(ProfileSaveSchema.safeParse({ ...base, consent: false }).success).toBe(false)
    expect(ProfileSaveSchema.safeParse({ ...base, consent: true, longitude: 120 }).success).toBe(true)
    expect(ProfileSaveSchema.safeParse({ ...base, consent: true, longitude: 200 }).success).toBe(false)
  })

  it('票选与应验回填状态只接受白名单值', () => {
    expect(VoteSchema.safeParse({ choice: 'a' }).success).toBe(true)
    expect(VoteSchema.safeParse({ choice: 'c' }).success).toBe(false)
    expect(ClaimUpdateSchema.safeParse({ status: 'hit' }).success).toBe(true)
    expect(ClaimUpdateSchema.safeParse({ status: 'unknown' }).success).toBe(true)
    expect(ClaimUpdateSchema.safeParse({ status: 'pending' }).success).toBe(true)
    expect(ClaimUpdateSchema.safeParse({ status: '猜对了' }).success).toBe(false)
  })

  it('生辰 schema 默认性别为 unknown', () => {
    const parsed = BirthSchema.parse({ date: '2000-01-01', time: '08:00' })
    expect(parsed.gender).toBe('unknown')
  })
})

describe('摇签小玩', () => {
  it('签库完整且每支签字段齐全、无绝对承诺', () => {
    expect(ORACLE_SIGNS).toHaveLength(16)
    expect(new Set(ORACLE_SIGNS.map((s) => s.no)).size).toBe(16)
    for (const sign of ORACLE_SIGNS) {
      expect(sign.title).toMatch(/[\u4e00-\u9fff]/)
      expect(sign.poem).toHaveLength(2)
      expect(sign.reading.length).toBeGreaterThan(16)
      expect(sign.yi.length).toBeGreaterThanOrEqual(2)
      expect(sign.ji.length).toBeGreaterThanOrEqual(2)
      expect(sign.reading).not.toMatch(/100%|必应验|保证灵验/)
    }
  })

  it('相同 seed 与主题可复现，换 seed 会得到不同结果', async () => {
    const at = new Date(2026, 11, 24, 19, 0, 0)
    const base = { theme: 'career', question: '这个新想法值不值得试一下？', at }
    const a = await drawOracle({ ...base, seed: 20261224 })
    const b = await drawOracle({ ...base, seed: 20261224 })
    const c = await drawOracle({ ...base, seed: 20261225 })
    if ('error' in a || 'error' in b || 'error' in c) throw new Error('draw failed')
    expect(a.sign.no).toBe(b.sign.no)
    expect(a.hexagram.ben).toBe(b.hexagram.ben)
    expect(a.hexagram.moving).toBe(b.hexagram.moving)
    expect(a.sign.no === c.sign.no && a.hexagram.ben === c.hexagram.ben && a.hexagram.moving === c.hexagram.moving).toBe(false)
    expect(a.hexagram.lines).toHaveLength(6)
    expect(a.hexagram.relation).toMatch(/体用比和|用生体|体生用|体克用|用克体/)
  })

  it('摇签请求校验：主题白名单、问题长度与 seed 范围', () => {
    expect(OracleDrawSchema.safeParse({ theme: 'inspire', question: '想到一个新点子' }).success).toBe(true)
    expect(OracleDrawSchema.safeParse({}).success).toBe(true)
    expect(OracleDrawSchema.safeParse({ theme: 'unknown' }).success).toBe(false)
    expect(OracleDrawSchema.safeParse({ question: '字'.repeat(61) }).success).toBe(false)
    expect(OracleDrawSchema.safeParse({ seed: 0 }).success).toBe(false)
    expect(OracleDrawSchema.safeParse({ seed: 100000000 }).success).toBe(false)
  })
})


describe('摇签 · 问题意图与回响', () => {
  it('能识别主题与问法', () => {
    expect(analyzeOracleQuestion('general', '下个月考研能不能过？')).toMatchObject({
      theme: 'study',
      intent: 'trend',
      intentLabel: '气运',
      hasQuestion: true,
    })
    expect(analyzeOracleQuestion('general', '这个新工作要不要接，有点纠结')).toMatchObject({
      theme: 'career',
      intent: 'decision',
      intentLabel: '去留',
    })
    expect(analyzeOracleQuestion('general', '这段关系该怎么沟通？')).toMatchObject({
      theme: 'love',
      intent: 'method',
      intentLabel: '破局',
    })
    expect(analyzeOracleQuestion('career', '最近好累，很焦虑')).toMatchObject({
      theme: 'career',
      intent: 'emotion',
      intentLabel: '心象',
    })
    expect(analyzeOracleQuestion('general')).toMatchObject({ theme: 'general', intent: 'general', hasQuestion: false })
  })

  it('有问题时给出问题回响、清晰倾向和下一步', async () => {
    const at = new Date(2026, 11, 24, 19, 0, 0)
    const q = '这个新机会要不要试试看？'
    const result = await drawOracle({ theme: 'career', question: q, seed: 20261224, at })
    if ('error' in result) throw new Error('draw failed')
    expect(result.insight.theme).toBe('career')
    expect(result.insight.intent).toBe('decision')
    expect(result.insight.echo).toContain(q)
    expect(result.insight.stance.length).toBeGreaterThanOrEqual(4)
    expect(result.insight.reading).toContain(result.insight.stance)
    expect(result.insight.reading).toContain('前程')
    expect(result.insight.nextStep.length).toBeGreaterThan(8)
    expect(result.insight.note).toMatch(/不作吉凶断语/)
    expect(result.insight.reading).not.toMatch(/100%|必应验|保证灵验/)
  })

  it('没有写问题时退回随缘通用提醒', async () => {
    const result = await drawOracle({ theme: 'general', seed: 12345, at: new Date(2026, 11, 24, 19, 0, 0) })
    if ('error' in result) throw new Error('draw failed')
    expect(result.insight.theme).toBe('general')
    expect(result.insight.intent).toBe('general')
    expect(result.insight.echo).toMatch(/未落一字|随缘/)
    expect(result.insight.stance.length).toBeGreaterThan(2)
  })

  it('主题与问法会约束签池：问感情抉择不会摇到纯学业签', async () => {
    const at = new Date(2026, 11, 24, 19, 0, 0)
    const loveDecisionNos = new Set([4, 6, 7, 8, 10, 13])
    const seen = new Set<number>()
    for (let seed = 1; seed <= 24; seed++) {
      const result = await drawOracle({ theme: 'love', question: '这段感情要不要继续？', seed, at })
      if ('error' in result) throw new Error('draw failed')
      expect(loveDecisionNos.has(result.sign.no)).toBe(true)
      expect(result.insight.intent).toBe('decision')
      seen.add(result.sign.no)
    }
    expect(seen.size).toBeGreaterThanOrEqual(3)
  })
})


describe('只读分享脱敏', () => {
  it('移除出生日期与时刻，保留四柱与卦象等可公开盘面', () => {
    const match = {
      id: 'match-test',
      createdAt: 1,
      masterIds: ['ziping', 'ziwei'],
      request: {
        question: '下个月换工作要注意什么？',
        domain: 'career',
        askedAt: 1,
        birth: { date: '1995-08-16', time: '14:30', gender: 'female', longitude: 116.6 },
      },
      answers: [
        {
          id: 'a',
          masterId: 'ziping',
          mode: 'local',
          text: '## 盘\n盘面事实：乙亥 · 甲申 · 己卯 · 辛未，日主己土\n- 公历：1995-08-16\n- 出生时间：14:30\n- 真太阳时：1995-08-16 14:00（-28 分钟）\n- 四柱：年柱乙亥、月柱甲申、日柱己卯、时柱辛未\n## 断\n- 断语正常保留',
          sections: [
            {
              key: 'pan',
              title: '盘面事实',
              lines: [
                '盘面事实：乙亥 · 甲申 · 己卯 · 辛未，日主己土',
                '- 公历：1995-08-16',
                '- 出生时间：14:30',
                '- 真太阳时：1995-08-16 14:00（-28 分钟）',
                '- 四柱：年柱乙亥、月柱甲申、日柱己卯、时柱辛未',
              ],
            },
          ],
          citations: [],
          claims: [],
          statementIds: [],
          generatedAt: 1,
          facts: [
            {
              kind: 'bazi',
              title: '子平四柱事实层',
              summary: '乙亥 · 甲申 · 己卯 · 辛未，日主己土',
              fields: {
                date: '1995-08-16',
                time: '14:30',
                trueSolarTime: '1995-08-16 14:00（-28 分钟）',
                dayMaster: '己',
                pillars: ['年乙亥', '月甲申', '日己卯', '时辛未'],
              },
            },
            {
              kind: 'ziwei',
              title: '紫微斗数事实层',
              summary: '土五局，命宫在子，12 宫',
              fields: {
                solarDate: '1995-08-16',
                lunarDate: '一九九五年七月廿一',
                fourPillars: '乙亥 甲申 己卯 辛未',
                soul: '子',
              },
            },
          ],
        },
      ],
      vote: 'a',
      votedAt: 1,
    } as unknown as Parameters<typeof sanitizeSharedMatch>[0]
    match.answers = [match.answers[0]!, match.answers[0]!]

    const shared = sanitizeSharedMatch(match)
    expect('birth' in shared.request).toBe(false)
    expect('vote' in shared).toBe(false)
    expect('votedAt' in shared).toBe(false)
    const bazi = shared.answers[0]!.facts[0]!
    expect(bazi.fields).not.toHaveProperty('date')
    expect(bazi.fields).not.toHaveProperty('time')
    expect(bazi.fields).not.toHaveProperty('trueSolarTime')
    expect(bazi.fields.dayMaster).toBe('己')
    expect(bazi.fields.pillars).toEqual(['年乙亥', '月甲申', '日己卯', '时辛未'])
    expect(bazi.summary).toContain('乙亥')
    const answer = shared.answers[0]!
    expect(answer.text).not.toContain('1995-08-16')
    expect(answer.text).not.toContain('14:30')
    expect(answer.text).not.toContain('公历')
    expect(answer.text).toContain('断语正常保留')
    expect(answer.text).toContain('年柱乙亥')
    expect(answer.sections[0]!.lines).toEqual([
      '盘面事实：乙亥 · 甲申 · 己卯 · 辛未，日主己土',
      '- 四柱：年柱乙亥、月柱甲申、日柱己卯、时柱辛未',
    ])
    const ziwei = shared.answers[0]!.facts[1]!
    expect(ziwei.fields).not.toHaveProperty('solarDate')
    expect(ziwei.fields).not.toHaveProperty('lunarDate')
    expect(ziwei.fields.fourPillars).toBe('乙亥 甲申 己卯 辛未')
  })
})

describe('运营后台 · 角色调整规则', () => {
  const base = {
    actorId: 'u_admin',
    actorRole: 'admin' as const,
    targetId: 'u_target',
    targetRole: 'user' as const,
    targetEmail: 'target@example.com',
    targetIsEnvAdmin: false,
  }

  it('管理员可以把普通用户调整为运营', () => {
    expect(checkRoleChange({ ...base, nextRole: 'operator' })).toEqual({ ok: true, role: 'operator' })
    expect(assignableRoles(base)).toEqual(['operator'])
  })

  it('运营只能查看，不能调整角色', () => {
    const res = checkRoleChange({ ...base, actorRole: 'operator', nextRole: 'operator' })
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.status).toBe(403)
    expect(assignableRoles({ ...base, actorRole: 'operator' })).toEqual([])
  })

  it('管理员不能授予管理员，也不能调整其他管理员', () => {
    const promote = checkRoleChange({ ...base, nextRole: 'admin' })
    expect(promote.ok).toBe(false)
    if (!promote.ok) expect(promote.code).toBe('OWNER_ONLY')
    const otherAdmin = checkRoleChange({ ...base, targetRole: 'admin', nextRole: 'operator' })
    expect(otherAdmin.ok).toBe(false)
    if (!otherAdmin.ok) expect(otherAdmin.code).toBe('ADMIN_PROTECTED')
  })

  it('站长可以授予管理员，但不能改自己、站长或环境变量管理员', () => {
    const owner = { ...base, actorRole: 'owner' as const }
    expect(checkRoleChange({ ...owner, nextRole: 'admin' })).toEqual({ ok: true, role: 'admin' })
    for (const input of [
      { ...owner, targetId: 'u_admin', nextRole: 'user' },
      { ...owner, targetRole: 'owner' as const, nextRole: 'admin' },
      { ...owner, targetIsEnvAdmin: true, nextRole: 'operator' },
      { ...owner, nextRole: 'user' },
    ]) {
      const res = checkRoleChange(input)
      expect(res.ok).toBe(false)
    }
    expect(checkRoleChange({ ...owner, nextRole: 'owner' }).ok).toBe(false)
  })
})


describe('应验簿筛选与排序', () => {
  const rows: LedgerRowLike[] = [
    { id: 'c1', masterName: '观星女主', text: '项目上线前会有一次返工', question: '下月项目能否顺利上线', horizon: 'short', createdAt: '2025-01-02T00:00:00.000Z', dueAt: '2025-02-01T00:00:00.000Z', status: 'pending', overdue: true },
    { id: 'c2', masterName: '梅雪', text: '团队里会有一次人事调整', question: '要不要换工作', horizon: 'mid', createdAt: '2025-03-02T00:00:00.000Z', dueAt: '2025-06-01T00:00:00.000Z', status: 'hit', overdue: false },
    { id: 'c3', masterName: '青岚', text: '预算会有小幅追加', question: '这个季度项目预算够不够', horizon: 'short', createdAt: '2025-02-02T00:00:00.000Z', dueAt: '2025-04-01T00:00:00.000Z', status: 'unknown', overdue: false },
  ]

  it('按状态与关键词筛选，关键词覆盖断言、问事与先生名', () => {
    expect(filterLedgerRows(rows, 'overdue', '').map((row) => row.id)).toEqual(['c1'])
    expect(filterLedgerRows(rows, 'pending', '').map((row) => row.id)).toEqual(['c1'])
    expect(filterLedgerRows(rows, 'hit', '').map((row) => row.id)).toEqual(['c2'])
    expect(filterLedgerRows(rows, 'all', '人事').map((row) => row.id)).toEqual(['c2'])
    expect(filterLedgerRows(rows, 'all', '观星').map((row) => row.id)).toEqual(['c1'])
    expect(filterLedgerRows(rows, 'all', '预算').map((row) => row.id)).toEqual(['c3'])
    expect(filterLedgerRows(rows, 'all', '  ').map((row) => row.id)).toEqual(['c1', 'c2', 'c3'])
  })

  it('按应验窗口与登记时间排序，不修改原数组', () => {
    expect(sortLedgerRows(rows, 'dueAsc').map((row) => row.id)).toEqual(['c1', 'c3', 'c2'])
    expect(sortLedgerRows(rows, 'dueDesc').map((row) => row.id)).toEqual(['c2', 'c3', 'c1'])
    expect(sortLedgerRows(rows, 'newest').map((row) => row.id)).toEqual(['c2', 'c3', 'c1'])
    expect(sortLedgerRows(rows, 'oldest').map((row) => row.id)).toEqual(['c1', 'c3', 'c2'])
    expect(rows.map((row) => row.id)).toEqual(['c1', 'c2', 'c3'])
    expect(queryLedgerRows(rows, { filter: 'all', query: '项目', sort: 'newest' }).map((row) => row.id)).toEqual(['c3', 'c1'])
  })
})


describe('我的问事记录筛选与排序', () => {
  const rows: ReadingRowLike[] = [
    { id: 'r1', question: '下月项目能否顺利上线？', domain: 'career', createdAt: '2025-01-02T00:00:00.000Z' },
    { id: 'r2', question: '这个季度预算够不够用？', domain: 'wealth', createdAt: '2025-03-02T00:00:00.000Z' },
    { id: 'r3', question: '要不要换一份工作？', domain: 'career', createdAt: '2025-02-02T00:00:00.000Z' },
  ]

  it('按领域与标题关键词筛选', () => {
    expect(filterReadingRows(rows, 'career', '').map((row) => row.id)).toEqual(['r1', 'r3'])
    expect(filterReadingRows(rows, 'wealth', '').map((row) => row.id)).toEqual(['r2'])
    expect(filterReadingRows(rows, 'all', '项目').map((row) => row.id)).toEqual(['r1'])
    expect(filterReadingRows(rows, 'all', '  ').map((row) => row.id)).toEqual(['r1', 'r2', 'r3'])
    expect(filterReadingRows(rows, 'study', '').map((row) => row.id)).toEqual([])
  })

  it('按登记时间排序且不修改原数组', () => {
    expect(sortReadingRows(rows, 'newest').map((row) => row.id)).toEqual(['r2', 'r3', 'r1'])
    expect(sortReadingRows(rows, 'oldest').map((row) => row.id)).toEqual(['r1', 'r3', 'r2'])
    expect(rows.map((row) => row.id)).toEqual(['r1', 'r2', 'r3'])
    expect(queryReadingRows(rows, { domain: 'career', query: '工作', sort: 'newest' }).map((row) => row.id)).toEqual(['r3'])
  })
})
