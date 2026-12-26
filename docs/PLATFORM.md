# Augur 平台设计（已落地版本）

> 状态：已上线版本 v0.3.0（2026-12-26），正式入口 https://augur.badhope.top

Augur 是一个以传统文化研究为底座的 Web 平台：用确定性程序排盘得到不可篡改的盘面事实，再由两位不同门派的“大师”各自给出本地规则回答，标注分歧、古籍引证与可验证断言；需要时再调用独立的 Mastra AI 会诊模块补充一段克制的整理意见。

平台不是 IM 聊天机器人，不是“输入生日判吉凶”的恐吓式算命站，也不提供改运、法事、医疗、法律或投资结论。

---

## 1. 技术选型

| 层 | 选型 | 说明 |
| --- | --- | --- |
| Web 全栈 | Nuxt 4（Vue 3 + Nitro）+ TypeScript | SSR 页面、`/api` 接口、SEO 与静态资源统一在 `apps/web` |
| 账号体系 | Better Auth | 邮箱 + 密码注册登录，支持游客 Cookie 关联本机记录 |
| 数据存储 | SQLite + Drizzle ORM + better-sqlite3 | 单机部署，WAL 模式、外键开启；默认 `<仓库根>/.data/augur.sqlite` |
| 确定性内核 | `@augur/core` | 子平八字、紫微斗数、梅花易数、历法、安全网关、古籍检索与盲测流程 |
| AI 会诊 | Mastra + Hono（`apps/agent`） | 独立服务，可选配置；负责模型补充、工具调用与 Workflow，不承担平台职责 |
| 古籍语料 | 12 部公版古籍全文（约 187 万字） | 随静态资源发布到 `apps/web/public/corpus`，支持繁简归一检索与章节阅读 |

设计原则：**确定性内核与模型层分离**。排盘、卦象、历法、安全判断和古籍检索都由代码计算；模型只做归纳与表达补充，不能改盘，也不能编造引文。

---

## 2. 实际目录

```text
augur/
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
├─ docs/PLATFORM.md        # 本文档
└─ .github/workflows/ci.yml# 类型检查、测试、门禁与构建
```

---

## 3. 已实现能力

### 3.1 用户端页面

| 路由 | 作用 | 已实现要点 |
| --- | --- | --- |
| `/` | 首页 | 玄穹观星台默认暗夜主题、大标题与题记、问事入口、观星台浑天仪主视觉、流程演示、今日一卦（含当日干支四柱与日主五行）、三师与典籍入口 |
| `/divine` | 问事 | 填写问题、领域与可选生辰；匿名可问；承载安全阻断提示 |
| `/oracle` | 摇签小玩 | 16 支原创签文、梅花报数起卦、摇签动画、复制签文；按问题主题与问法匹配签池，以玄学口吻给出气机落点、回响与可行一步；娱乐向，不登录不存记录，可选问题走安全网关 |
| `/reading/:id` | 会诊报告 | 盘面速览、两师页签（一次展开一位，断语大字号、行动建议/可验断言侧栏、盘面事实与所据古籍默认折叠）、双栏古籍引文、可验证断言、投票、AI 会诊补充；本人可生成/撤销只读链接 |
| `/s/:token` | 只读分享 | 凭随机令牌阅读报告；跳过出生日期、时刻、真太阳时与农历生日，不开放投票与修改 |
| `/chart` | 排盘工作台 | 八字、紫微、梅花排盘与保存/载入盘面 |
| `/library` | 典籍阅览室 | 12 部古籍检索、书目筛选、热门检索词、按书目均衡展示结果与引文回链，命中时推荐知识库相关词条 |
| `/knowledge` | 知识库 | 13 条可回查术语词条、6 大分类、白话解释、三点要点、常见误读与古籍原文；支持分类与关键词筛选 |
| `/masters` | 三师榜 | 三位大师介绍、公开榜单与样本不足提示 |
| `/articles` | 方法论文章 | 7 篇原创文章，经内容门禁检查 |
| `/ledger` | 应验簿 | 断言列表与命中 / 未中 / 说不清回填 |
| `/me` | 个人中心 | 问事记录、加密出生档案、统计与账号管理 |
| `/login` | 登录 / 注册 | 邮箱密码注册登录，不含手机号与第三方社交登录 |
| `/admin` | 运营后台 | 用量、报告、安全命中与审计信息；用户搜索/分页/角色筛选、查看用户活跃统计、按权限调整角色并写入审计日志 |
| `/about` | 关于 | 平台定位、流程、架构与边界声明 |

### 3.2 核心流程

1. **安全网关前置**：`createReading`、Agent HTTP 入口与 Mastra Workflow 三处都调用 `checkSafety` / `isBlocking`；阻断级问题不排盘、不生成断言、不写入问题原文。
2. **选择两位不同门派**：按问题、领域与日期稳定选择大师组合；提供生辰时加入八字/紫微，未提供时使用梅花易数。
3. **确定性排盘**：由 `@augur/core` 计算盘面事实，不经过模型。
4. **两师独立回答**：两位大师基于本门派规则分别作答，不互相串词，输出分歧与可验证断言。
5. **古籍检索与引证**：检索站内古籍原文片段，引文可回到原文定位。
6. **报告加密入库**：完整报告、出生信息与盘面加密写入 SQLite；用户可回看、投票并把断言加入应验簿。
7. **可选 AI 会诊补充**：报告页点击后调用 `/api/consult`，由 `apps/agent` 中的 Mastra Agent 生成 3 条、150 字以内的“会诊补充”；模型未配置、超时、空返回或报错时自动回退本地规则，不影响主报告。

### 3.3 前端视觉与主题

- 默认「玄穹观星台」暗夜主题：`apps/web/app/assets/css/` 下 `main.css` / `day.css` 提供结构与浅色底稿，`theme-dark.css` 提供全站暗夜底座，`xuanqiong.css` 叠加鎏金／朱砂／青玉 token、观星台首页主视觉与响应式收束；head 内联脚本默认启用玄夜样式表，页面首帧即暗夜。旧浅色样式保留为未暴露的底稿。
- 3D 景深与动效：首页 `HeroCosmos.vue` 负责静态海报、星尘与指针景深；`HeroCosmos3D.vue` 通过 Three.js 异步加载真实 WebGL 浑天仪、太极日食核心、观景台、观星阁、远山星空与指针视差（无 WebGL / 减少动态偏好时回退静态主视觉）；`CelestialBackdrop.vue` 提供全站星图与流星；`plugins/cosmic-effects.client.ts` 负责卡片 3D 倾斜与滚动显现（触屏与减少动态偏好下关闭）。五份样式经 Vite 合并压缩为一个入口 CSS，Nitro 预压缩 br/gzip；首页主视觉以 `<picture>` 输出响应式 AVIF/WebP；静态资源分级缓存，公共只读 API 配置短时 HTTP 缓存，私有 API 默认 `private, no-store`；公共内容页使用 Nitro SWR 缓存并内置 TTL 缓存与认证启动预热。
- 样式统一由 `apps/web/public/day.css` 的 CSS 变量驱动；另有 `main.css` 与 `theme-dark.css`。
- 图标使用 `AugurIcon.vue` 的 24 个线性 SVG；首页、报告、典籍、排盘均有对应 SVG / 图形组件。
- 桌面端与 390px 移动端均做过真实浏览器截图验收，包含报告页、内页与明暗主题。

---

## 4. AI 会诊模块（`apps/agent`）

`apps/agent` 是独立 Hono 服务，内置 Mastra：

- `src/tools.ts`：`baziTool`、`ziweiTool`、`meihuaTool`、`corpusTool`，只调用 `@augur/core` 的确定性函数；`listConsultToolIds()` 提供已注册工具 ID；
- `src/agents.ts`：配置模型后创建 `augur-advisor` Agent，支持 OpenAI 兼容网关（`AUGUR_AGENT_BASE_URL` + `AUGUR_AGENT_API_KEY`）并强制走 Chat Completions；未配置时返回 `null`，不阻塞服务；支持主模型 + 备用模型计划（`AUGUR_AGENT_FALLBACK_MODELS`，去重且最多 4 个）、单候选超时（`AUGUR_AGENT_ATTEMPT_TIMEOUT_MS`，未设时按候选数均分总预算）与工具调用步数上限（`AUGUR_AGENT_MAX_STEPS`，默认 3，范围 1–6）；
- `src/harness.ts`：纯函数回退 harness。`runAdvisorHarness` 按顺序尝试候选，每次尝试带独立 AbortController 与超时，结果状态为 `success / timeout / error / empty`；记录 `configuredModels`、`attempts`、`fallbackUsed`、`degraded`、`toolCalls`、`toolErrors`、`steps`、`tokens`；全部候选失败返回本地模式且不抛异常；
- `src/metrics.ts`：进程内环形观测（默认 200 条，不存问题原文与用户身份），聚合总量、模式分布、成功率、回退/降级次数、平均与 P95 耗时、各模型尝试统计、工具使用次数与最近 10 次摘要；
- `src/workflow.ts`：Mastra Workflow 三步：
  1. `prepare-consult`：安全网关、选择两位不同门派大师、检索古籍片段；
  2. `compose-blind-match`：调用 `composeBlindMatch` 生成两师本地规则回答；
  3. `advisor-note`：配置模型时生成 3 条短要点“会诊补充”，超时、空内容、异常或全部候选失败时回退本地结果；输出附 `harness` 字段，并在 `runConsult` 成功后写入观测；
- `src/evals.ts` / `src/eval.ts`：离线评测集（`npm run eval -w @augur/agent`），覆盖安全拦截、非法输入、本地契约、有生辰两师、主模型超时切备用、空返回切备用、全部失败降级，共 7 例。

HTTP 接口：

- `GET /health`：返回版本、模式（`local` / `mastra`）、主模型名、`models` 候选列表、`fallbackCount`、`tools`、`maxSteps` 与是否配置自定义网关；
- `GET /api/harness/metrics`：返回聚合观测、`modelPlan`、`tools`、`maxSteps` 与版本；
- `POST /api/consult`：入参 `{ question, domain?, birth?, askedAt? }`，返回 `{ ok: true, data: { match, mode, model, passages, agentNote, engine, harness } }`；
- 安全阻断返回 `422 { ok: false, code: 'SAFETY_BLOCK', message }`。

Web 端报告页展示 `agentNote`、古籍片段与一行 harness 摘要（整理用时、尝试次数、回退/降级、工具调用与 Token）；运营后台通过 `GET /api/admin/agent-harness` 读取观测面板，Agent 未配置或不可达时显示原因而不报错。

当前实现是 **确定性两师会诊 + 一个 Mastra Agent 补充，带主备模型回退、工具步数约束、观测与离线评测**；多 Agent 并行辩论、跨进程持久化指标、计费与额度系统尚未实现，文档不把它们写成已有能力。

---

## 5. 数据与安全

- **SQLite 表**：`user`、`session`、`account`、`verification`、`profiles`、`readings`、`reading_shares`、`claims`、`votes`、`saved_charts`、`articles`、`usage_events`、`safety_events`、`audit_logs`。
- **加密**：出生信息、完整会诊报告、个人盘面使用 AES-256-GCM 加密入库，密钥来自 `AUGUR_ENCRYPTION_KEY`（未配置时回退 `BETTER_AUTH_SECRET`，生产必须配置独立强密钥）。
- **访问控制**：`/api/readings/:id` 仅本人账号、当前访客设备 Cookie 或管理员可读；匿名记录用 `tj_vid` 安全 Cookie 关联。分享仅本人可创建/撤销，令牌存于 `reading_shares`（一报告一令牌），公开接口与页面不返回出生信息、个人投票与账号归属。
- **安全事件**：只记录等级、分类与身份哈希，不存问题原文。
- **管理员**：`AUGUR_ADMIN_EMAILS` 或 `npm run promote-admin -w @augur/db -- <email>`。`/admin` 支持用户搜索、分页、角色筛选与角色调整：运营仅可查看，管理员可调整普通用户与运营，只有站长可授予管理员；站长、环境变量管理员与本人账号受保护，调整会写入 `audit_logs`。
- **文案边界**：不承诺“必应验”“100% 准确”，不提供医疗诊断、法律意见或投资建议；自伤 / 他伤相关内容直接阻断并给出求助渠道。

### 5.1 站点发现与 SEO

- 全站默认输出 canonical、`og:site_name`、`og:locale`、`og:type`、`og:url` 与 Twitter 卡片，规范域名取自 `NUXT_PUBLIC_SITE_URL`；
- `/robots.txt` 与 `/sitemap.xml` 由 Nitro 动态输出，sitemap 覆盖静态入口、已发布文章、十二部典籍与全部章节；
- 报告页、分享页、个人中心、应验簿、登录与后台设置 `noindex`；不存在的书目与章节返回真实 404 状态并输出 `noindex`。

---

## 6. 质量门禁

```bash
npm run typecheck        # core / shared / db / agent / web 类型检查
npm run check:boundaries # 边界、安全、中文页面与版本号门禁
npm run test             # core / web / agent 测试
npm run check:content    # 文章字数、结构、引用与禁用词门禁
npm run build            # 构建 web 与 agent
npm run check            # 以上全部串行执行，CI 必需检查
```

CI 工作流为 `.github/workflows/ci.yml`，必需检查名为 `Type check & build`；`main` 分支通过 PR + CI 后 squash 合并。

---

## 7. 线上部署

- **源站**：腾讯云轻量应用服务器（广州七区，Ubuntu 24.04），Node.js 22、Nginx、Certbot；应用位于 `/opt/augur/app`，SQLite 位于 `/var/lib/augur/augur.sqlite`，环境变量位于 `/etc/augur/augur.env`；systemd 服务 `augur-web` 与 `augur-agent` 仅监听回环地址，Nginx 80 反代到 `127.0.0.1:3000`。
- **中转**：因 `augur.badhope.top` 未在腾讯云备案，域名解析到香港节点（野草云），由香港 Nginx 做 443 TLS 终结（Let's Encrypt 自动续期）后回源腾讯云；回源时改写 `Host` 并用 `X-Forwarded-Host` 传递原始域名。裸 IP 作为应急入口保留。
- **运维入口**：腾讯云 22 端口关闭，改由自动化助手（TAT）执行部署、诊断与重启，使用命令 `cmd-hamk0buz`（`augur-deploy-gitee`：Gitee 拉取、失败回退 GitCode，构建后检查 `127.0.0.1:3100/health` 与 `127.0.0.1:3000/api/health`）；旧命令 `cmd-pxd9r767` 因 GitHub 拉取失败不再使用。香港节点仍以密钥 SSH 管理（`ssh xingji`），只做 TLS 终结与反代，不保存 Augur 应用或数据；Nginx 改动前先 `nginx -t` 再 `systemctl reload nginx`。
- **直连限制**：不要把 `augur.badhope.top` 直接解析到腾讯云源站；未备案域名访问 80 端口会被 DNSPod 拦截（302 到 `dnspod.qcloud.com/static/webblock.html`），443 未监听。裸 IP `http://119.29.75.145` 可按 IP Host 直连作为应急入口。
