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
import { ORACLE_SIGNS, drawOracle } from '../server/utils/oracle'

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
      expect(sign.reading.length).toBeGreaterThan(20)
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
