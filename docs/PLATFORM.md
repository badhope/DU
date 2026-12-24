# 天机台平台设计（已落地版本）

> 状态：已上线 · v0.0.2（2026-12-24）
> 线上地址：<https://tianji.83.229.127.54.sslip.io>

天机台（Tianji）是一个以传统文化研究为底座的 Web 平台：用确定性程序排盘得到不可篡改的盘面事实，再由两位不同门派的“大师”各自给出本地规则回答，标注分歧、古籍引证与可验证断言；需要时再调用独立的 Mastra AI 会诊模块补充一段克制的整理意见。

平台不是 IM 聊天机器人，不是“输入生日判吉凶”的恐吓式算命站，也不提供改运、法事、医疗、法律或投资结论。

---

## 1. 技术选型

| 层 | 选型 | 说明 |
| --- | --- | --- |
| Web 全栈 | Nuxt 4（Vue 3 + Nitro）+ TypeScript | SSR 页面、`/api` 接口、SEO 与静态资源统一在 `apps/web` |
| 账号体系 | Better Auth | 邮箱 + 密码注册登录，支持游客 Cookie 关联本机记录 |
| 数据存储 | SQLite + Drizzle ORM + better-sqlite3 | 单机部署，WAL 模式、外键开启；默认 `<仓库根>/.data/tianji.sqlite` |
| 确定性内核 | `@tianji/core` | 子平八字、紫微斗数、梅花易数、历法、安全网关、古籍检索与盲测流程 |
| AI 会诊 | Mastra + Hono（`apps/agent`） | 独立服务，可选配置；负责模型补充、工具调用与 Workflow，不承担平台职责 |
| 古籍语料 | 12 部公版古籍全文（约 187 万字） | 随静态资源发布到 `apps/web/public/corpus`，支持繁简归一检索与章节阅读 |
| 反向代理 | Nginx + Let's Encrypt | HTTPS、80→443 跳转、静态资源缓存与反向代理 |
| 进程托管 | systemd | `tianji-web` 与 `tianji-agent` 开机自启、异常自动重启 |

设计原则：**确定性内核与模型层分离**。排盘、卦象、历法、安全判断和古籍检索都由代码计算；模型只做归纳与表达补充，不能改盘，也不能编造引文。

---

## 2. 实际目录

```text
DU/
├─ apps/
│  ├─ web/                 # Nuxt 4 全栈：页面、/api、Better Auth、语料阅读
│  │  ├─ app/              # 页面、组件、composables、主题与图标
│  │  ├─ public/           # day.css / main.css / theme-dark.css / corpus
│  │  └─ server/           # Nitro 接口、认证、加密与数据库访问
│  └─ agent/               # Mastra + Hono 独立 AI 会诊服务
├─ packages/
│  ├─ core/                # 八字 / 紫微 / 梅花 / 历法 / 安全网关 / 古籍检索 / 盲测
│  ├─ db/                  # Drizzle schema 与 SQLite 初始化
│  └─ shared/              # 共享 Zod 契约、领域常量与中文标签
├─ scripts/                # check-content.mjs、check-boundaries.mjs
├─ deploy/                 # systemd / Nginx / 环境变量部署模板
├─ docs/PLATFORM.md        # 本文档
└─ .github/workflows/ci.yml# 类型检查、测试、门禁与构建
```

---

## 3. 已实现能力

### 3.1 用户端页面

| 路由 | 作用 | 已实现要点 |
| --- | --- | --- |
| `/` | 首页 | 宣纸山河浅色默认主题与可切换暗色主题、大标题、问事入口、星盘 SVG、流程演示、今日一卦、三师与典籍入口 |
| `/divine` | 问事 | 填写问题、领域与可选生辰；匿名可问；承载安全阻断提示 |
| `/reading/:id` | 会诊报告 | 盘面事实、两师独立回答、分歧、古籍引文、可验证断言、投票、AI 会诊补充 |
| `/chart` | 排盘工作台 | 八字、紫微、梅花排盘与保存/载入盘面 |
| `/library` | 典籍阅览室 | 12 部古籍检索、书目、分章阅读与引文回链 |
| `/masters` | 三师榜 | 三位大师介绍、公开榜单与样本不足提示 |
| `/articles` | 方法论文章 | 7 篇原创文章，经内容门禁检查 |
| `/ledger` | 应验簿 | 断言列表与命中 / 未中 / 说不清回填 |
| `/me` | 个人中心 | 问事记录、加密出生档案、统计与账号管理 |
| `/login` | 登录 / 注册 | 邮箱密码注册登录，不含手机号与第三方社交登录 |
| `/admin` | 运营后台 | 只读看板：用量、报告、安全命中、用户与审计信息 |
| `/about` | 关于 | 平台定位、流程、架构与边界声明 |

### 3.2 核心流程

1. **安全网关前置**：`createReading`、Agent HTTP 入口与 Mastra Workflow 三处都调用 `checkSafety` / `isBlocking`；阻断级问题不排盘、不生成断言、不写入问题原文。
2. **选择两位不同门派**：按问题、领域与日期稳定选择大师组合；提供生辰时加入八字/紫微，未提供时使用梅花易数。
3. **确定性排盘**：由 `@tianji/core` 计算盘面事实，不经过模型。
4. **两师独立回答**：两位大师基于本门派规则分别作答，不互相串词，输出分歧与可验证断言。
5. **古籍检索与引证**：检索站内古籍原文片段，引文可回到原文定位。
6. **报告加密入库**：完整报告、出生信息与盘面加密写入 SQLite；用户可回看、投票并把断言加入应验簿。
7. **可选 AI 会诊补充**：报告页点击后调用 `/api/consult`，由 `apps/agent` 中的 Mastra Agent 生成 260 字以内的“会诊补充”；模型未配置、超时、空返回或报错时自动回退本地规则，不影响主报告。

### 3.3 前端视觉与主题

- 默认浅色「宣纸山河」主题 + 可切换「玄穹暗色」主题；Vue composable 与 head 内联脚本同步主题，刷新后保持选择。
- 样式统一由 `apps/web/public/day.css` 的 CSS 变量驱动；另有 `main.css` 与 `theme-dark.css`。
- 图标使用 `TianjiIcon.vue` 的 24 个线性 SVG；首页、报告、典籍、排盘均有对应 SVG / 图形组件。
- 桌面端与 390px 移动端均做过真实浏览器截图验收，包含报告页、内页与明暗主题。

---

## 4. AI 会诊模块（`apps/agent`）

`apps/agent` 是独立 Hono 服务，内置 Mastra：

- `src/tools.ts`：`baziTool`、`ziweiTool`、`meihuaTool`、`corpusTool`，只调用 `@tianji/core` 的确定性函数；
- `src/agents.ts`：配置模型后创建 `tianji-advisor` Agent，支持 OpenAI 兼容网关（`TIANJI_AGENT_BASE_URL` + `TIANJI_AGENT_API_KEY`）并强制走 Chat Completions；未配置时返回 `null`，不阻塞服务；
- `src/workflow.ts`：Mastra Workflow 三步：
  1. `prepare-consult`：安全网关、选择两位不同门派大师、检索古籍片段；
  2. `compose-blind-match`：调用 `composeBlindMatch` 生成两师本地规则回答；
  3. `advisor-note`：配置模型时生成“会诊补充”；超时、空内容或异常时记录日志并回退本地结果。

HTTP 接口：

- `GET /health`：返回版本、模式（`local` / `mastra`）、模型名与是否配置自定义网关；
- `POST /api/consult`：入参 `{ question, domain?, birth?, askedAt? }`，返回 `{ ok: true, data: { match, mode, model, passages, agentNote, engine } }`；
- 安全阻断返回 `422 { ok: false, code: 'SAFETY_BLOCK', message }`。

当前实现是 **确定性两师会诊 + 一个 Mastra Agent 补充**；多 Agent 并行辩论、计费与额度系统尚未实现，文档不把它们写成已有能力。

---

## 5. 数据与安全

- **SQLite 表**：`user`、`session`、`account`、`verification`、`profiles`、`readings`、`claims`、`votes`、`saved_charts`、`articles`、`usage_events`、`safety_events`、`audit_logs`。
- **加密**：出生信息、完整会诊报告、个人盘面使用 AES-256-GCM 加密入库，密钥来自 `TIANJI_ENCRYPTION_KEY`（未配置时回退 `BETTER_AUTH_SECRET`，生产必须配置独立强密钥）。
- **访问控制**：`/api/readings/:id` 仅本人账号、当前访客设备 Cookie 或管理员可读；匿名记录用 `tj_vid` 安全 Cookie 关联。
- **安全事件**：只记录等级、分类与身份哈希，不存问题原文。
- **管理员**：`TIANJI_ADMIN_EMAILS` 或 `npm run promote-admin -w @tianji/db -- <email>`；`/admin` 当前只读。
- **文案边界**：不承诺“必应验”“100% 准确”，不提供医疗诊断、法律意见或投资建议；自伤 / 他伤相关内容直接阻断并给出求助渠道。

---

## 6. 线上部署

当前线上实例：

- 站点：<https://tianji.83.229.127.54.sslip.io>
- Web：`/opt/tianji/app/apps/web/.output/server/index.mjs`，监听 `127.0.0.1:3200`
- Agent：`/opt/tianji/app/apps/agent/dist/server.mjs`，监听 `127.0.0.1:3201`
- 数据：`/opt/tianji/data/tianji.sqlite`
- 运行环境：`/opt/tianji/runtime`（Node.js 22）
- 服务：`tianji-web.service`、`tianji-agent.service`，systemd 托管并开机自启
- 入口：Nginx 443 TLS 反代到 `127.0.0.1:3200`，80 跳转 443，Let's Encrypt 证书由 certbot 自动续期

部署模板在 `deploy/`；生产环境变量放在 `/opt/tianji/config/tianji.env`（权限 `600`），不进入版本库。

---

## 7. 质量门禁

```bash
npm run typecheck        # core / shared / db / agent / web 类型检查
npm run check:boundaries # 边界、安全、中文页面与版本号门禁
npm run test             # core / web / agent 测试
npm run check:content    # 文章字数、结构、引用与禁用词门禁
npm run build            # 构建 web 与 agent
npm run check            # 以上全部串行执行，CI 必需检查
```

CI 工作流为 `.github/workflows/ci.yml`，必需检查名为 `Type check & build`；`main` 分支通过 PR + CI 后 squash 合并。