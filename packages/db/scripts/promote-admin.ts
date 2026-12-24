import { getDb, user } from '../src/index'
import { eq } from 'drizzle-orm'

const email = process.argv[2]?.trim().toLowerCase()
if (!email) {
  console.error('用法：npm run promote-admin -w @tianjitai/db -- <邮箱>')
  process.exit(1)
}
const db = getDb()
const target = db.select().from(user).where(eq(user.email, email)).get()
if (!target) {
  console.error(`找不到用户：${email}（请先在站内注册）`)
  process.exit(1)
}
db.update(user).set({ role: 'admin', updatedAt: new Date() }).where(eq(user.id, target.id)).run()
console.log(`已将 ${email} 设为管理员（admin）。`)