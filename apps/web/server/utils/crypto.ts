import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from 'node:crypto'

/**
 * 应用层字段加密。
 *
 * 出生信息、盘面与报告正文都是可识别到个人的敏感数据：数据库文件即使被拷走，
 * 也不应该直接读出内容。密钥来自 TIANJITAI_ENCRYPTION_KEY；本地开发允许回退到
 * BETTER_AUTH_SECRET 或显式开发默认值，并在启动日志里提示。
 */
const DEV_FALLBACK = 'tianjitai-local-dev-encryption-key-change-me-in-production'

function keyBytes(): Buffer {
  const source = process.env.TIANJITAI_ENCRYPTION_KEY || process.env.BETTER_AUTH_SECRET || DEV_FALLBACK
  return createHash('sha256').update(source).digest()
}

export function encryptText(plain: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', keyBytes(), iv)
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return `v1.${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`
}

export function decryptText(payload: string): string {
  const [version, iv, tag, data] = payload.split('.')
  if (version !== 'v1' || !iv || !tag || !data) throw new Error('密文格式不正确')
  const decipher = createDecipheriv('aes-256-gcm', keyBytes(), Buffer.from(iv, 'base64url'))
  decipher.setAuthTag(Buffer.from(tag, 'base64url'))
  return Buffer.concat([decipher.update(Buffer.from(data, 'base64url')), decipher.final()]).toString('utf8')
}

export function encryptJson(value: unknown): string {
  return encryptText(JSON.stringify(value))
}

export function decryptJson<T>(payload: string): T {
  return JSON.parse(decryptText(payload)) as T
}

/** 只用于统计/安全事件关联，不可逆，避免把邮箱或 IP 明文写进日志 */
export function hashIdentity(value: string): string {
  return createHash('sha256').update(`${value}|tianjitai`).digest('hex').slice(0, 32)
}

export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}

export function newId(prefix: string): string {
  return `${prefix}_${randomBytes(12).toString('base64url')}`
}