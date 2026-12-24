# 天机台（Tianji Tai）· 传统文化研究与问事会诊平台

> 先算事实，再谈选择。

[![CI](https://github.com/badhope/DU/actions/workflows/ci.yml/badge.svg)](https://github.com/badhope/DU/actions/workflows/ci.yml)
[![Version](https://img.shields.io/badge/version-0.0.2-c0392b)](https://github.com/badhope/DU/releases/tag/v0.0.2)
[![License](https://img.shields.io/badge/license-MIT-2c6e49)](LICENSE)
[![Nuxt](https://img.shields.io/badge/Nuxt-4.x-00DC82)](https://nuxt.com)
[![Mastra](https://img.shields.io/badge/Agent-Mastra-111827)](https://mastra.ai)

**在线体验：** <https://tianji.83.229.127.54.sslip.io> · **当前版本：** `0.0.2` · **运行环境：** Node.js ≥ 22.5

天机台是一个**独立 Web 平台**，不是社交软件里的机器人插件，也不只是一个 AI 聊天壳。它以传统文化研究为底座：

- 用确定性程序排 **子平八字、紫微斗数、梅花易数**，盘面事实由本地内核计算；
- 让不同门派基于自己的体系与古籍分别作答，保留**分歧与可核引文**；
- 把报告中的可验证断言收进**应验簿**，到期由用户回填，长期校准三师榜单；
- 收录 **12 部公版古籍全文（约 187 万字）**，支持繁简归一检索与章节阅读；
- AI 会诊（Mastra）只是**可替换模块**（`apps/agent`），未配置模型密钥时全站使用本地规则照常运行。

当前版本：`0.0.2`。仓库只保留天机台新平台代码，旧 DU 实现、旧静态站和旧发布均已移除。

---

## 在线实例

线上已经部署完整的新平台，任何设备都可以直接访问：

- 站点：<https://tianji.83.229.127.54.sslip.io>
- 链路：Nginx（HTTPS）→ `apps/web`（`127.0.0.1:3200`）→ `apps/agent`（`127.0.0.1:3201`）
- 进程：systemd 托管 `tianji-web` / `tianji-agent`，异常自动重启并开机自启
- 数据：SQLite `/opt/tianji/data/tianji.sqlite`，生产库不保留测试账号和测试报告
- 模型：Mastra 接入 OpenAI 兼容网关（当前 `deepseek-v4.1-flash-CH`），不可用时自动回退本地规则
- 健康检查：Web `/api/health`，Agent `/health`

---

## 功能地图

| 路由 | 说明 |
| --- | --- |
| `/` | 首页：今日一卦、三师、核心流程、精选文章与典籍入口 |
| `/divine` | 问事：填写问题、领域与可选生辰，进入两师盲测会诊 |
| `/reading/:id` | 报告：盘面事实、两师回答、引文、应验断言、投票、AI 补充 |
| `/chart` | 排盘工作台：八字 / 紫微 / 梅花，支持保存盘面与载入 |
| `/library`、`/library/:book`、`/library/:book/:chapter` | 典籍阅览室：十二部古籍检索与分章阅读 |
| `/masters` | 三师介绍与公开榜单（ELO + 威尔逊下界，样本不足明确标注） |
| `/articles`、`/articles/:slug` | 方法论文章（7 篇原创，经内容门禁检查） |
| `/ledger` | 应验簿：断言列表与命中 / 未中 / 说不清回填 |
| `/me` | 个人中心：问事记录、加密出生档案、统计与账号 |
| `/login` | 邮箱密码注册 / 登录（Better Auth） |
| `/admin` | 只读运营后台：用量、报告、安全命中、用户与审计 |
| `/about` | 平台定位、流程、架构与边界声明 |

---

## 技术架构

```
apps/web                 Nuxt 4 全栈（Vue 3 + Nitro）：SSR 页面 + /api 接口 + Better Auth
apps/agent               AI 会诊模块（Mastra Agent + Workflow + Hono），可独立部署与替换
packages/core            @tianji/core 确定性内核：八字 / 紫微 / 梅花 / 历法 / 安全网关 / 古籍检索
packages/shared          @tianji/shared 共享 Zod 契约与中文标签
packages/db              @tianji/db Drizzle ORM + better-sqlite3 数据模型与迁移入口
scripts                  check-content.mjs（内容门禁）、check-boundaries.mjs（边界门禁）
docs/PLATFORM.md         平台设计文档
```

关键边界：

1. **确定性内核与会诊层分离**：排盘、历法、安全网关、古籍检索都在 `@tianji/core`，模型只负责把盘面讲清楚，不能改盘或编引文。
2. **安全网关前置**：问事创建、Agent HTTP 入口、Mastra 工作流三处都调用 `checkSafety` / `isBlocking`；阻断级问题不排盘、不选断语、不写断言，安全日志只存哈希与分级。
3. **敏感数据应用层加密**：出生信息、完整会诊报告、个人盘面使用 AES-256-GCM 加密入库（`TIANJI_ENCRYPTION_KEY`）。
4. **平台独立于 IM**：新代码禁止引入 QQ / 微信 / 飞书 / Telegram / Discord 等机器人渠道依赖。
5. **全部面向用户文案为中文**，不接国外社交登录；模型默认国内可选（DeepSeek 等）。

---

## 快速开始

环境要求：**Node.js ≥ 22.5**、npm ≥ 10。

```bash
# 1. 安装依赖
#    仓库在部分 npm 版本下普通 install 会触发 arborist edgesOut 错误，统一使用：
npm install --legacy-peer-deps

# 2. 配置环境变量
cp .env.example .env
# 至少修改 BETTER_AUTH_SECRET、TIANJI_ENCRYPTION_KEY；生产环境不要使用示例值

# 3. 启动 Web（默认 http://127.0.0.1:3000）
npm run dev

# 4. 可选：启动 AI 会诊模块（默认 http://127.0.0.1:3100）
cp .env.example .env   # 在根目录或 apps/agent 下配置；未配模型也可启动
npm run dev:agent
```

首次启动会自动完成：

- 创建 `.data/tianji.sqlite`（WAL 模式、外键开启）并补齐表结构；
- 写入 7 篇原创文章种子；
- 注入公版语料读取器（`apps/web/public/corpus`）。

生产构建与启动：

```bash
npm run build          # 构建 apps/web + apps/agent
npm run start          # 启动 apps/web（读取 apps/web/.output）
# 可选：启动 Agent 构建产物
node apps/agent/dist/server.mjs
```

`apps/web` 默认读取仓库根 `.env`；也可由进程管理器（systemd / pm2 / Docker）注入环境变量。数据库与语料路径均可通过 `TIANJI_DB_PATH`、`TIANJI_PUBLIC_DIR` 覆盖。

### 用 systemd + Nginx 部署

仓库的 `deploy/` 目录提供与线上实例一致的部署模板：

- `deploy/systemd/tianji-web.service`、`deploy/systemd/tianji-agent.service`：Web 与 Agent 的守护进程配置；
- `deploy/nginx/tianji.conf.example`：HTTPS 反向代理模板（把 `__DOMAIN__` 替换为实际域名）；
- `deploy/tianji.env.example`：生产环境变量模板，密钥字段只留占位符。

部署要点：

1. 在服务器上准备 Node.js 22 运行时，把仓库构建产物放到 `/opt/tianji/app`；
2. 生产环境变量放到 `/opt/tianji/config/tianji.env`，权限设为 `600`，不要提交到 Git；
3. 用 systemd 启动 `tianji-web`（`127.0.0.1:3200`）与 `tianji-agent`（`127.0.0.1:3201`），两者都不直接暴露公网；
4. Nginx 负责 80 → 443 跳转、TLS 证书与反代，证书用 certbot 申请并自动续期；
5. 上线后检查 `/api/health`、`/health`、首页与一次完整的问事 / 注册 / AI 会诊流程。

详细设计见 [`docs/PLATFORM.md`](./docs/PLATFORM.md)。

---

## 环境变量

| 变量 | 作用 | 默认 / 说明 |
| --- | --- | --- |
| `BETTER_AUTH_SECRET` | Better Auth 会话签名密钥 | 生产必须设置 |
| `BETTER_AUTH_URL` | 站点访问地址 | `http://127.0.0.1:3000` |
| `TIANJI_ENCRYPTION_KEY` | 敏感字段 AES-256-GCM 密钥 | 未设置时回退到 `BETTER_AUTH_SECRET` |
| `TIANJI_DB_PATH` | SQLite 文件路径 | `<仓库根>/.data/tianji.sqlite` |
| `TIANJI_PUBLIC_DIR` | 静态资源与语料目录 | `apps/web/public` |
| `TIANJI_ADMIN_EMAILS` | 管理员邮箱（逗号分隔） | 会话层自动提升为 admin |
| `TIANJI_AGENT_URL` | Web 调用 Agent 的地址 | 留空则 `/api/consult` 返回 503，平台仍用本地规则 |
| `TIANJI_AGENT_HOST` / `TIANJI_AGENT_PORT` | Agent 监听地址与端口 | `127.0.0.1` / `3100` |
| `TIANJI_AGENT_MODEL` | Mastra 模型标识 | 留空时有 `DEEPSEEK_API_KEY` 用 `deepseek/deepseek-chat`，否则纯本地规则 |
| `TIANJI_AGENT_BASE_URL` | OpenAI 兼容网关地址（填到 `/v1`） | 与 `TIANJI_AGENT_API_KEY` 搭配使用；配置后强制走 `/chat/completions` |
| `TIANJI_AGENT_API_KEY` | 网关分组令牌 | 也兼容 `OPENAI_API_KEY`；`TIANJI_` 变量优先 |
| `TIANJI_AGENT_TIMEOUT_MS` | 单次模型会诊超时 | 默认 `75000`，范围 `5000–120000`；Web 代理会额外多等 15 秒 |
| `DEEPSEEK_API_KEY` 等 | 模型供应商密钥 | 仅配置模型时需要 |

完整示例见 [`.env.example`](./.env.example)。

---

## 质量门禁与测试

```bash
npm run typecheck        # core / shared / db / agent / web 全部类型检查
npm run test             # core（276+ 用例）+ web 单元测试 + agent（HTTP/工作流/模型配置用例）
npm run check:content    # 文章内容门禁：字数 ≥ 900、至少 3 个二级标题、禁用绝对承诺/恐吓词、边界说明、行动建议
npm run check:boundaries # 架构/安全门禁：禁止 IM 机器人回流、客户端越权、硬编码密钥、绕过安全网关、版本号 0.0.x
npm run check            # typecheck + boundaries + test + content + build 一条龙
```

### 内容门禁指标（`scripts/check-content.mjs`）

- 每篇正文汉字数 **≥ 900**（当前 7 篇合计约 7,000 字，平均 1,000 字）；
- 至少 3 个二级标题且每个小节正文 ≥ 80 字，禁止一级标题（页面负责 H1）；
- 至少一段引用（`>` 开头）；
- 禁用绝对承诺、恐吓、宿命与营销词（必应验、100%准确、改运、大凶、死期、克夫等）；
- 必须有可执行建议表达与边界说明（不预测 / 不替代专业意见 / 仅供参考等）；
- 分类需覆盖：方法论、排盘、典籍、校准；
- slug / 标题唯一且以中文为主，摘要 ≥ 40 字。

### 边界门禁指标（`scripts/check-boundaries.mjs`）

- 新代码（`apps/`、`packages/`）不得出现机器人 / IM 渠道关键词；
- `apps/web/app/**` 不得导入数据库、文件系统、加密模块、服务端 utils 或 `@tianji/agent`；
- 源码不得含常见密钥形态（`sk-`、`ghp_`、`AKIA`、私钥头）；
- `createReading`、Agent HTTP 入口、Mastra 工作流必须包含 `checkSafety` / `isBlocking`，问事 POST 必须走 `createReading`；
- 页面必须含中文内容、标题为中文、`html lang="zh-CN"`；
- 所有 workspace 版本号匹配 `0.0.x`，且不得提交 `.env`；
- Agent 模块不得依赖 `@tianji/db` / `better-sqlite3` / `drizzle-orm` / Web 内部代码；
- 公版语料 manifest 至少 12 部、150 万字。

---

## AI 会诊模块（`apps/agent`）

`apps/agent` 是一个独立 Hono 服务，内置 Mastra：

- `src/tools.ts`：`baziTool`、`ziweiTool`、`meihuaTool`、`corpusTool`，全部调用 `@tianji/core` 确定性函数；
- `src/agents.ts`：配置模型后创建 `tianji-advisor` Agent；未配置时返回 `null`，不阻塞接口；支持 OpenAI 兼容网关（`TIANJI_AGENT_BASE_URL` + `TIANJI_AGENT_API_KEY`），并强制使用 Chat Completions 兼容免费模型线路；
- `src/workflow.ts`：Mastra Workflow，三步：
  1. `prepare-consult`：安全网关、选择两位不同门派大师、检索古籍片段；
  2. `compose-blind-match`：调用 `composeBlindMatch` 生成两师本地规则回答；
  3. `advisor-note`：若配置模型，补充 260 字以内的“会诊补充”；模型超时、空返回或报错时记录日志并回退本地结果。
- HTTP：
  - `GET /health` → 服务版本、当前模式（`local` / `mastra`）、模型名与是否配置自定义网关；
  - `POST /api/consult` → 入参 `{ question, domain?, birth?, askedAt? }`，返回 `{ ok: true, data: { match, mode, model, passages, agentNote, engine } }`；
  - 安全阻断返回 `422 { ok: false, code: 'SAFETY_BLOCK', message }`。

Web 端 `/api/consult` 只是可选代理：只有配置 `TIANJI_AGENT_URL` 才转发，默认 90 秒超时（跟随 `TIANJI_AGENT_TIMEOUT_MS` 再宽限 15 秒）；Agent 不可用时返回 503/502/504 并明确提示“继续使用本地模式”，不影响主问事流程。报告页会展示模型生成的 `agentNote` 与本次核对到的古籍片段。

---

## 数据库与管理员

- SQLite 文件默认位于 `.data/tianji.sqlite`；schema 在 `packages/db/src/schema.ts`，幂等 DDL 在 `packages/db/src/client.ts`。
- Better Auth 表：`user`、`session`、`account`、`verification`；`user.role` 取值 `user / operator / admin / owner`。
- 将已注册用户提升为管理员：

```bash
npm run promote-admin -w @tianji/db -- you@example.com
```

或将邮箱加入 `TIANJI_ADMIN_EMAILS`（会话层动态提升，无需改库）。后台 `/admin` 当前为只读看板，不提供改权与删库操作。

- 重置本地数据：停止服务后删除 `.data/tianji.sqlite`（及 `-wal` / `-shm` 文件），重新启动即可。

---

## 隐私与内容边界

- 匿名访客使用 `tj_vid` 安全 Cookie 关联本机记录；登录后问事历史与应验进度按“账号 + 当前设备”合并。
- 报告正文、应验断言、出生档案、已存盘面均加密存储；`/api/readings/:id` 只有本人账号、当前访客设备或管理员可读。
- 安全事件只记等级、分类与哈希，不存问题原文。
- 平台不承诺“必应验”“100% 准确”，不提供医疗诊断、法律意见、投资建议；涉及自伤 / 他伤的问题直接阻断并给出求助渠道（12356 等）。
- 所有术数内容仅供传统文化研究、阅读与个人反思，不能预测未来，也不替代专业意见。

---

## 相关文档

- [平台设计文档](./docs/PLATFORM.md)
- [环境变量示例](./.env.example)
- [部署模板（systemd / Nginx）](./deploy/)
- [CI 工作流](./.github/workflows/ci.yml)
- [版本发布](https://github.com/badhope/DU/releases)
