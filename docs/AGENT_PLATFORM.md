# 天机台 Agent 平台设计

> 状态：提案 / v0.1（2026-12-24）
> 目标：把 DU 从“本地规则盲测工具站”升级为“以确定性术数内核为事实底座、AI Agent 会诊为主入口的传统文化研究与自省平台”。

## 1. 选型结论

**主框架选 Mastra（TypeScript，Apache-2.0 核心）。**

| 候选 | 类型 | 结论 | 原因 |
| --- | --- | --- | --- |
| **Mastra** | TypeScript Agent 框架 | **选用** | 与 DU 同为 TS/Node；原生支持 Agent、Workflow、Tool、MCP、Memory、Eval；可自托管；Apache-2.0（`ee/` 目录除外）；能直接复用 DU 的确定性内核和测试，不需要重写成 Python |
| AstrBot | Python 多渠道聊天机器人平台 | 作为后续渠道层，不做主架构 | 渠道能力强（QQ/微信/飞书/钉钉），但 AGPL-3.0-or-later，且偏 IM 机器人；作为主平台会把核心与 Python 生态绑定 |
| Dify | Python/TS LLM 应用平台 | 不选 | 功能全但部署重（DB/Redis/向量库/多个容器），且会形成第二套平台层；DU 的确定性内核接入成本高 |
| Coze Studio | 字节开源 Agent 平台 | 不选 | Go + React 的大体量平台，定制页面和深度集成算法不如自建轻 |
| LangGraph | 状态机 Agent 框架 | 备选 | 适合复杂状态流，但 Python 主生态，不如 Mastra 贴合现有 TS 代码 |

选型原则：**轻量、可自托管、国内模型可接、保留 DU 的既有算法资产、避免被重型平台锁死。**

> 参考：Mastra 文档 <https://mastra.ai/docs>/<https://mastra.ai/docs/connections/mcp>；AstrBot <https://github.com/AstrBotDevs/AstrBot>。

## 2. 产品定位

**一句话：** 天机台是一个“先算事实、再让多个 AI 角色会诊、每个结论都能回到古籍核对”的传统文化研究与自省平台。

不是：
- 不是“输入生日就断定吉凶”的恐吓式算命站；
- 不是随机生成吓人文案的流量号；
- 不做医疗、法律、投资结论，不预测死亡和重病，不做“改运/消灾/法事”交易。

是：
- 把八字、紫微、梅花等确定性排盘结果作为不可篡改的 `ChartFact`；
- 由多个门派 Agent 分别解读，主持 Agent 汇总共识、分歧与不确定性；
- 引文必须回链到站内古籍原文并经过校验；
- 把“可验证的断言”放进应验簿，到期由用户自己回填；
- 让用户看到推理依据，而不是只看到一句“你命里缺金”。

## 3. 产品结构

### 3.1 用户端页面

| 页面 | 作用 | 关键能力 |
| --- | --- | --- |
| 首页 `/` | 一句话进入问事 | 大输入框、今日主题、示例问题、最近档案 |
| 问事 `/chat/:threadId` | 主入口，对话式多轮 | 意图识别、补全生辰、调用工具、流式输出、会诊卡片 |
| 会诊报告 `/reading/:id` | 结构化的单次问事结果 | 盘面事实 / 三师观点 / 分歧点 / 古籍依据 / 行动建议 / 可验断言 |
| 排盘工作台 `/chart` | 确定性工具 | 八字四柱、紫微十二宫、梅花起卦；可保存到档案 |
| 典籍 `/library` | 古籍语料库 | 跨书检索、原文阅读、引文回链、章节高亮 |
| 应验簿 `/ledger` | 长期校准 | 到期断言、命中/未中/不确定、个人统计 |
| 我的 `/me` | 账号与隐私 | 出生档案、历史、导出、删除、模型偏好、隐私模式 |
| 运营后台 `/admin` | 平台维护 | 模型/供应商、提示词与角色、语料版本、安全规则、匿名化用量与成本 |

### 3.2 核心用户流程

1. 用户输入问题（例：“我准备三个月内换工作，应该等还是主动出击？”）。
2. 编排 Agent 判断意图与所需输入：问题领域、出生日期/时间/性别/经度（可选，但涉及八字/紫微时必须明确提示）。
3. 安全门禁拦截自伤、暴力、未成年、医疗/法律/投资高风险问题。
4. 调用确定性工具生成盘面/卦象事实；失败时降级为不依赖生辰的梅花起卦。
5. 古籍检索返回候选原文片段，带书名、章节、版本与定位。
6. 三个门派 Agent 并行解读，互不串词；主持 Agent 汇总共识、分歧、边界与下一步行动。
7. 引文守卫逐条核对“引用是否在语料中 + 是否支持当前观点”；不通过则降级为“未核”。
8. 抽出带截止日期的可验证断言写入应验簿；生成可分享报告。
9. 到期提醒用户回填，形成个人校准记录。

## 4. Agent 设计

### 4.1 角色

| Agent | 职责 | 是否必须 LLM |
| --- | --- | --- |
| **司命 / Orchestrator** | 意图识别、补全信息、选择工作流、控制预算与轮次 | 是（可用小模型） |
| **子平 Agent** | 只基于四柱、十神、大运等事实解读，不编造盘面 | 是 |
| **梅花 Agent** | 只基于本卦/互卦/变卦、动爻、体用解读，不把卦象说成概率 | 是 |
| **紫微 Agent** | 只基于十二宫、主辅星、四化、大限解读 | 是 |
| **校勘 Agent / Librarian** | 从古籍检索、筛选、核对引文，不允许改写出处 | 可用检索 + 小模型 |
| **主持 Agent / Moderator** | 汇总多师观点、显式标注分歧与不确定性、给行动建议 | 是 |
| **安全审查 Agent** | 输出前检查违规承诺、恐吓、医疗/法律/投资结论、未成年人保护 | 规则 + 小模型双层 |

Mastra 实现方式：
- `agents/orchestrator.ts`、`agents/ziping.ts`、`agents/meihua.ts`、`agents/ziwei.ts`、`agents/librarian.ts`、`agents/moderator.ts`；
- `workflows/readingWorkflow.ts` 固化“门禁 → 事实 → 检索 → 并行会诊 → 汇总 → 引文校验 → 断言入账”；
- 开放式问题交给 Agent，确定流程交给 Workflow；
- 每个 Agent 只拿自己需要的盘面字段，避免门派之间互相污染。

### 4.2 工具（Mastra `createTool`，全部 Zod 校验）

| 工具 | 输入 | 输出 | 来源 |
| --- | --- | --- | --- |
| `calc_bazi` | 出生日期/时间/性别/经度 | 四柱、五行、十神、大运 `ChartFact` | 迁移 DU `core/bazi.ts` |
| `calc_ziwei` | 同上 | 十二宫、主辅星、四化、大限 `ChartFact` | 迁移 DU `core/ziwei.ts` |
| `cast_meihua` | 问题、起卦时间/数字 | 本互变卦、动爻、体用 `ChartFact` | 迁移 DU `core/meihua.ts` |
| `search_corpus` | 查询词、书名、条数 | 原文片段 + 书名 + 章节 + 定位 | 迁移 DU `knowledge/retrieve.ts` + `public/corpus` |
| `verify_citation` | 书名、引文 | `verified/unverified` + 原文定位 | 新增引文守卫 |
| `read_ledger` / `write_claims` | 用户 id / 断言列表 | 台账 | 迁移 `arena/*` 到服务端存储 |
| `render_report` | reading id | HTML / 长图数据 | 迁移 `arena/report.ts` |
| `check_safety` | 文本、阶段 | 阻断 / 提醒 / 通过 | 迁移 `core/safety.ts` |
| `get_user_profile` | user id | 脱敏档案 | 新增，出生数据单独加密存储 |

### 4.3 模型策略

- 国内优先：DeepSeek、通义千问、智谱 GLM、豆包、Kimi，本地可接 Ollama；统一走 OpenAI-compatible 网关；
- 路由用小模型（便宜、快），会诊/汇总用强模型；按任务设 maxTokens、超时、重试、预算上限；
- 所有 Provider 可替换，不把任何单一厂商写进业务逻辑；
- 无模型/无 Key 时仍可用“本地规则模式”跑通基础排盘与古籍检索（保留 DU 的离线资产）；
- 日志默认不记录完整生辰与问题正文；用于评测时做脱敏。

## 5. 总体架构

```text
┌─────────────────────────────────────────────────────────────┐
│ apps/web  Nuxt 4 + Vue 3 + TypeScript                        │
│ 用户端（SSR/CSR 混合） / 运营后台 / 分享页                     │
└───────────────┬─────────────────────────────────────────────┘
                │ HTTPS / SSE / JSON
┌───────────────▼─────────────────────────────────────────────┐
│ apps/agent  Mastra + Hono (Node 22)                          │
│ Orchestrator / Specialist Agents / Workflows / Tools / Evals │
│ Model Gateway (DeepSeek/Qwen/GLM/Doubao/Ollama)              │
│ Auth / Rate limit / Usage / Safety                           │
└───────┬──────────────────────┬──────────────────────────────┘
        │                      │
┌───────▼────────┐    ┌────────▼──────────────────────────────┐
│ packages/      │    │ packages/db  Drizzle + SQLite/libSQL   │
│ divination-core│    │ users / profiles / threads / readings  │
│ DU 内核与古籍   │    │ claims / votes / usage_events / corpus │
│ 100% 本地计算   │    └───────────────────────────────────────┘
└────────────────┘
```

### 5.1 单仓库目录

```text
du-platform/
├─ apps/
│  ├─ web/                 # Nuxt 4，用户端 + /admin
│  └─ agent/               # Mastra 服务，HTTP/SSE 入口
├─ packages/
│  ├─ divination-core/     # 从 DU 迁移：contract/core/engine/knowledge/data/arena/masters
│  ├─ agent-tools/         # Mastra createTool 包装
│  ├─ db/                  # Drizzle schema + migrations
│  ├─ shared/              # zod schemas、类型、常量
│  └─ safety/              # 安全规则与提示词
├─ data/corpus/            # 12 部公版古籍 + manifest
├─ deploy/                 # docker-compose.yml / Caddyfile / 备份脚本
└─ tests/                  # 单测、e2e、golden eval
```

### 5.2 技术栈明细

- **前端**：Nuxt 4（Vue 3 + Vue Router + Vite）+ TypeScript；复用 DU 现有组件与主题；公开页 SSR，登录后页面可用 SPA 体验；
- **Agent 服务**：Mastra 1.x + Hono + Zod + Node 22 + TypeScript；
- **数据库**：Drizzle ORM + SQLite/libSQL（单机起步）→ PostgreSQL（多实例/增长后）；
- **认证**：Better Auth（自托管；邮箱/手机号按国内需要接短信服务）；
- **缓存/限流**：SQLite 起步；增长后 Redis；
- **部署**：Docker Compose + Caddy（自动 HTTPS），单机 2C4G 可跑；
- **可观测性**：结构化日志 + Mastra tracing + 匿名化用量统计；商业模型调用记录 token 成本；
- **测试**：Vitest（内核/工具/工作流）+ Playwright（Web/后端）+ golden eval（引文/安全/回答质量）。

### 5.3 关键数据模型（草案）

- `users(id, email/phone, created_at, plan)`
- `profiles(id, user_id, name, birth_date_enc, birth_time_enc, gender, longitude, tz, consent_at)`
- `threads(id, user_id, title, created_at, updated_at)`
- `messages(id, thread_id, role, content, tool_calls, model, tokens, created_at)`
- `readings(id, user_id, thread_id, question, domain, chart_facts_json, answers_json, citations_json, model_meta, created_at)`
- `claims(id, user_id, reading_id, text, due_at, status, resolved_at)`
- `corpus_chapters(book, chapter, ord, text, tokens)`
- `usage_events(id, user_id, kind, model, tokens_in, tokens_out, cost, created_at)`
- `safety_events(id, user_id_hash, level, category, created_at)`（不存原文）

出生数据属于敏感个人信息：加密存储（应用层加密或 KMS）、单独同意、可导出/删除、日志脱敏。

## 6. 从 DU 迁移

### 6.1 直接保留

- `src/contract/*`：类型契约；
- `src/core/*`：八字、梅花、紫微、真太阳时、安全门禁；
- `src/knowledge/*`、`src/data/*`、`public/corpus/*`：古籍检索与语料；
- `src/engine/*`、`src/arena/*`、`src/masters/*`：断语、评分、应验簿、方法卡；
- 现有 322 条单测与引文校验脚本（作为迁移验收基线）。

### 6.2 改造

- `src/pages/*` → `apps/web` 的 Nuxt 页面，改为对话优先 + 报告页；
- `localStorage` 台账 → 服务端 `packages/db`；保留本地导入/导出做迁移工具；
- `src/node/server.ts` 的本地 loopback 服务 → `apps/agent` HTTP/SSE API；
- `src/node/mcp.ts` → 保留为兼容 MCP Server，同时由 Mastra `MCPServer` 暴露工具；
- `src/ai/*` 本地规则组装 → 保留为无模型降级路径，新增 LLM Agent 层；
- 引文校验：从“引文是否在站内语料出现”升级为“引文存在 + 与当前断语/卦象语义相关”的双重校验。

### 6.3 分阶段实施

| 阶段 | 内容 | 验收 |
| --- | --- | --- |
| **P0 修复基线**（当前） | 修 `build:all` esbuild 调用、服务端揭晓竞态、CSP 令牌注入、Playwright webServer | `npm run build:all -- --skip-sea` 成功；后端投票无 console error；e2e 可启动 |
| **P1 抽内核** | 新建 monorepo，把 DU 的 `contract/core/engine/knowledge/data/arena/masters` 抽成 `packages/divination-core` | 322 条测试在新包内全绿 |
| **P2 Agent 服务** | 搭 `apps/agent`（Mastra）：工具、readingWorkflow、模型网关、SQLite；先跑通文字 API | 无 Key 走本地降级；有 Key 可流式返回多师会诊 |
| **P3 新前端** | Nuxt 4：首页、问事、报告、排盘、典籍、应验簿、设置；迁移现有 UI | 主流程在桌面/手机跑通 |
| **P4 评测与护栏** | golden set：引文、安全、幻觉、门派串词；CI 化；引文守卫 | 评测集通过率达标，不达标不发版 |
| **P5 运营与渠道** | 登录、配额/计费、后台、备份；按需接 AstrBot/官方机器人做 QQ/微信/飞书渠道 | 可邀请内测，能查看用量和成本 |

### 6.4 近期要补的技术债

- `npm run check` 不包含 `build:all`，形成假绿；P0 后把 `build:all --skip-sea` 纳入 CI；
- 同一仓库同时有 `package-lock.json` 和 `pnpm-lock.yaml`，统一用一个包管理器；
- `check-boundaries` 只检查当前 `src/`，迁移后要覆盖整个 monorepo；
- 引文 `verified` 语义过宽（只证明句子存在，不证明支持结论）；P4 必须拆成“原文存在”和“语义支撑”两档。

## 7. 安全与合规

- 内容定位为传统文化研究、文化娱乐与自省工具；显式标注 AI 生成内容；
- 禁止：死亡/重病预测、医疗诊断、法律结论、投资收益承诺、恐吓式营销、改运/消灾/法事收费；
- 危机干预：自伤/暴力/未成年触发固定安全回复与求助引导；
- 隐私：出生信息单独同意、加密存储、可导出/删除；日志不落原文；第三方模型调用前脱敏；
- 合规：上线前完成内容合规评估、隐私政策、用户协议、AI 标识、必要的备案咨询；
- 未成年人模式与时长提示；每日提问/消费上限，不做沉迷机制。

## 8. 商业模式（后续）

- 免费：每日限次基础问事与排盘；
- 订阅：更高配额、长期档案、深度报告、模型选择；
- 报告包：合盘/择日/年度主题等单次深度报告；
- 不做：付费改运、付费消灾、恐吓转化、虚假“大师”真人冒充。

## 9. 当前决策摘要

1. 选 Mastra 作为 Agent 框架，保留 DU 的 TS 内核与古籍资产；
2. 前端迁到 Nuxt 4（Vue 3），服务端用 Mastra + Hono + SQLite；
3. 产品从“本地盲测工具”升级为“问事对话 + 多师会诊 + 古籍引证 + 应验簿”的平台；
4. 先做 P0 修基线，再按 P1→P5 迁移；每一步都保留可回退和测试门禁。