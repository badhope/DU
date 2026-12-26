# Augur · 传统文化研究与问事会诊平台

> 先算事实，再谈选择。

[![CI](https://github.com/badhope/augur/actions/workflows/ci.yml/badge.svg)](https://github.com/badhope/augur/actions/workflows/ci.yml)
[![Version](https://img.shields.io/badge/version-0.3.0-c0392b)](https://github.com/badhope/augur/releases/tag/v0.3.0)
[![License](https://img.shields.io/badge/license-MIT-2c6e49)](LICENSE)
[![Nuxt](https://img.shields.io/badge/Nuxt-4.x-00DC82)](https://nuxt.com)
[![Mastra](https://img.shields.io/badge/Agent-Mastra-111827)](https://mastra.ai)
[![StarBridge 星桥 · 本站帮点](https://starbridge.badhope.top/badge/5.svg)](https://starbridge.badhope.top/p/badhope/augur)

**当前版本：** `0.3.0` · **运行环境：** Node.js ≥ 22.5 · **当前状态：** 已上线（https://augur.badhope.top）

Augur 是一个**独立 Web 平台**。名字取自古罗马的“观兆者、占卜师”，对应平台观象问事、先算事实的定位；它不是社交软件里的机器人插件，也不只是一个 AI 聊天壳。平台以传统文化研究为底座：

- 用确定性程序排 **子平八字、紫微斗数、梅花易数**，盘面事实由本地内核计算；
- 让不同门派基于自己的体系与古籍分别作答，保留**分歧与可核引文**；
- 把报告中的可验证断言收进**应验簿**，到期由用户回填，长期校准三师榜单；
- 收录 **12 部公版古籍全文（约 187 万字）**，支持繁简归一检索与章节阅读；
- 建有 **可回查的知识库（13 条术语词条、6 大分类）**：白话解释、抓住三点、常见误读，每条古籍引文都能回到原文核对；
- AI 会诊（Mastra）只是**可替换模块**（`apps/agent`），未配置模型密钥时全站使用本地规则照常运行；
- **默认引擎离线可用**：历法四柱、紫微斗数、梅花易数与古籍引文均由本机确定性算法给出；首页「今日一卦」同步展示当日年/月/日干支与日主五行，**关于页**说明默认算法边界；
- **引必有用**：古籍引文只列本次盘面实际检索到或断语实际用到的原文；用不到的典籍不挂名、不凑数，没有匹配时整段引文隐藏；
- **阅读与检索**：章节页支持检索命中自动定位、命中计数、上一处/下一处与字号记忆；「检索本书」直达限定该书的全书检索；卷次按顺序排列，源语料的占位章节名在展示时自动整理；手机端提供可筛选的章节目录抽屉，不再把长目录压到文末。
- **古篇章名重排**：十二部典籍的占位章节名替换为真实卷次/篇名提要（如《素问》卷一·上古天真论～金匮真言论、《灵枢》卷一·九鍼十二原～邪气藏府病形、《三命通会》区分通行本与四库本）；按卷次重排并统一把序跋、提要、集注等附录排到正文之后，首章直接进入可读正文；章节 id 与原文逐字未改，引文与知识库链接保持稳定。
- **引文回查与分享**：每份报告与只读分享页里的每条古籍引文都带「回原文核对」按钮，直接跳到限定了书目的阅览室检索结果；生成只读分享后，链接会以可选中输入框留在报告页，方便再次复制或核对，不必只依赖一次性剪贴板。
- **玄穹观星台默认视觉**：全站默认切换到玄夜星空主题：玄黑墨蓝底、鎏金铜环星盘、朱砂日食、青玉云气与观星台远山；首页首屏使用 16:9 玄穹观星台主视觉（`/images/xuanqiong-hero.webp`），保留原有标题、问事入口与数据条，新增「仰观天象，俯察人事；以盘为镜，以书为证。」题记；全站导航、按钮、卡片、内页与暗色报告页沿用同一套金／朱砂／青玉 token；移除显眼的浅色切换入口，避免一按回到旧纸笺风。
- **玄穹 3D 景深与动效（v0.2.1）**：首页主视觉升级为 `HeroCosmos` 分层场景——跟手 3D 倾斜、星盘轨道环、呼吸日食光晕、星尘漂浮与视差；全站星空背景加密并改为金／青玉／朱砂星色与鎏金星座连线，星盘随鼠标轻微移动；首页文案逐层入场、区块滚动显现、按钮流光与数据数字鎏金流动；卡片支持 3D 倾斜与金边光晕（自动覆盖典籍、知识库、文章、摇签、排盘等内页卡片），触屏与 `prefers-reduced-motion` 自动关闭。
- **性能与稳定性打磨（v0.2.2）**：五份全站 CSS 经 Vite 合并压缩为单一入口样式（Brotli 后约 35KB、1 次请求、`immutable` 长缓存）；Nitro 构建期预压缩 br/gzip；图片、字体、`_nuxt` 资源分别配置分级缓存头；首页主视觉改为 `<picture>` 响应式 AVIF/WebP（桌面 1600w、手机 960w，约 67KB / 28KB；原 WebP 降级保留），首屏可直接预加载发现；公共只读 API（统计、今日一卦、典籍书目/章节/检索、三师、文章）增加 HTTP 缓存头与默认 `no-store` 安全默认；修复 `/api/me` 在首屏重复请求（共享去重 + 15s 新鲜窗口）、盘面页重复拉取存档、`/me` 顺序请求改并行、典籍检索竞态（AbortController + 序号）、命令面板管理员入口不随登录刷新、`/me` 水合不一致；全站加基础安全响应头与 API 512KB 请求体上限；SQLite 增加 `busy_timeout=5000` / `synchronous=NORMAL`；星空 canvas 限制约 30fps、指针视差与 3D 倾斜写入合帧到 rAF，降低移动端耗电与滚动卡顿。
- **继续提效与冷启动修复（v0.2.3）**：认证模块（better-auth）外置 197 个小模块，首次请求加载会阻塞 6–8 秒；Nitro 启动后在后台完成认证预热，首位访客不再承担冷启动卡顿；公共内容页（首页、问事、排盘、摇签、关于、三师、知识库、文章、典籍）加入 Nitro SWR 内存缓存，源站重复 SSR 耗时降到毫秒级；统计 / 今日一卦 / 三师榜加 TTL 内存缓存与轻量健康检查（`SELECT 1`）；星空 canvas 预计算星座连线邻居，不再每帧 O(n²) 遍历；排盘三套引擎拆分为各自 loading 状态，快速切页签不会互相覆盖；新增 `ttlCache` 单元测试（web 53 / 总 365）。
- **真实 WebGL 浑天仪 3D 场景（v0.3.0）**：首页主视觉不再只靠静态图，新增 `HeroCosmos3D.vue`（Three.js）真实 3D 渲染——主浑天仪由 6 层铜铸环带（带八卦刻纹贴图与环面刻度）、细轨道环与光珠、中心太极日食核心（自定义等离子 shader + 光晕 + 点光源）组成，整组缓慢自转；观测台包含三层圆台、栏杆、正面台阶、铜肋基座与承托盘、四角攒尖顶观星阁与灯火；背景为分层雾山、流云、星云、星空、星座连线与环绕星尘。支持指针视差与相机偏移；桌面 DPR 上限 1.65，手机端 DPR 1.15、约 30fps 并只启用顶部 470px 舞台；默认先显示静态 AVIF 海报（保 LCP），空闲后再异步加载 Three 分包并淡入真实 3D；`prefers-reduced-motion` 与 WebGL 不可用时自动回退静态海报，WebGL 上下文丢失也会恢复回退。`three@0.188.0` / `@types/three` 依赖；`HeroCosmos.vue` 通过 `LazyHeroCosmos3D` 按需挂载。
- **手机首页减负**：窄屏下三副镜片与三师改为横向滑动卡片（保留桌面三栏）；八卦玄览与五行轮转收成移动端页签，一次只看一张图谱；配合收起的四象条，首页不再是一路纵向堆到底。
- **多级导航与全站速查**：顶部四组下拉导航（问占 / 排盘 / 典籍 / 手记）+ 频道内吸顶二级栏 + 移动端目录抽屉；支持 `/` 或 `⌘K` 唤起命令面板，跨页面、知识词条、十二部典籍与文章即时搜索；典籍按六门学问分类并可切换书目/全文检索视图，文章与三师页支持分类计数与视图页签；
- **Agent harness**：主模型超时/异常/空返回时按配置顺序回退备用模型，单轮限制工具调用步数；每次会诊记录 traceId、尝试链、工具调用与 Token，后台与报告页可观测，全部失败时无感降级本地规则。
- **交互打磨**：导航下拉支持悬停展开、首次点击固定、再次点击收起，组间切换不再残留双面板，页面滚动自动收起；命令面板与移动抽屉支持 Tab 焦点循环与关闭后焦点归位；移动端「目录」带文字、全屏速查右上角明确关闭、触控目标提升到 40px；排盘页去掉重复二级栏；长标题自动平衡换行。

当前版本：`0.3.0`。仓库只保留 Augur 平台代码，旧版实现、旧静态站和旧发布均已移除。正式入口为 **https://augur.badhope.top**：应用与 SQLite 运行在腾讯云轻量应用服务器，香港节点做 TLS 终结与反代；裸 IP `http://119.29.75.145` 保留为应急入口（域名直连腾讯云会被未备案拦截，必须走香港反代）。

---

## 功能地图

| 路由 | 说明 |
| --- | --- |
| `/` | 首页：今日一卦、摇签入口、三师、核心流程、精选文章与典籍入口 |
| `/divine` | 问事：填写问题、领域与可选生辰，支持从已保存的加密出生档案一键带入；进入两师盲测会诊 |
| `/oracle` | 摇签小玩：16 支原创签文 + 梅花报数起卦，按问题主题与问法匹配签池并生成玄学口吻的「签落你事」回响、气机落点与可行一步；娱乐向、不登录、不存记录 |
| `/reading/:id` | 报告：盘面速览、两师页签（断语/行动建议/可验断言 + 折叠盘面事实与古籍）、双栏引文、大字号应验断言、投票、AI 会诊补充，附吸顶目录快速跳转；本人可生成/撤销只读分享链接（脱敏出生日期与时刻） |
| `/s/:token` | 报告只读分享页：凭不可猜测令牌查看盘面、会诊与引文，不开放投票与修改 |
| `/chart` | 排盘工作台：八字 / 紫微 / 梅花，三个入口可用 `?tab=bazi|ziwei|meihua` 直达并同步到导航；支持保存盘面与载入 |
| `/library`、`/library/:book`、`/library/:book/:chapter` | 典籍阅览室：书目总览与全文检索双视图；按子平/紫微/易占/三式/相法/医理六门分类，支持书目筛选、热门检索词与分章阅读；检索按书目均衡展示，结果附带知识库相关词条 |
| `/knowledge`、`/knowledge/:slug` | 知识库：13 条可回查术语词条、6 大分类、白话解释、三点要点、常见误读与古籍原文，支持分类与关键词筛选 |
| `/masters` | 三师介绍与公开榜单（ELO + 威尔逊下界，样本不足明确标注） |
| `/articles`、`/articles/:slug` | 方法论文章（7 篇原创，经内容门禁检查） |
| `/ledger` | 应验簿：应验率与逾期概览、关键词搜索、状态筛选、按应验窗口/登记时间排序，以及命中 / 未中 / 说不清回填 |
| `/me` | 个人中心：问事记录搜索、领域筛选、排序与只读分享管理，加密出生档案（可直接「用此档案问事」）、统计与账号 |
| `/login` | 邮箱密码注册 / 登录（Better Auth） |
| `/admin` | 运营后台：用量、报告、安全命中、Agent harness 运行观测（成功率、回退/降级、P95 耗时、模型尝试与最近链路）、用户搜索与角色管理、审计日志 |
| `/about` | 平台定位、流程、架构与边界声明 |
| `/robots.txt`、`/sitemap.xml` | 搜索引擎抓取规则与站点地图（含静态页、文章、知识库词条、十二部典籍与章节） |

---

## 技术架构

```
apps/web                 Nuxt 4 全栈（Vue 3 + Nitro）：SSR 页面 + /api 接口 + Better Auth
apps/agent               AI 会诊模块（Mastra Agent + Workflow + Hono），可独立部署与替换
packages/core            @augur/core 确定性内核：八字 / 紫微 / 梅花 / 历法 / 安全网关 / 古籍检索
packages/shared          @augur/shared 共享 Zod 契约与中文标签
packages/db              @augur/db Drizzle ORM + better-sqlite3 数据模型与迁移入口
scripts                  check-content.mjs（内容门禁）、check-boundaries.mjs（边界门禁）
docs/PLATFORM.md         平台设计文档
```

关键边界：

1. **确定性内核与会诊层分离**：排盘、历法、安全网关、古籍检索都在 `@augur/core`，模型只负责把盘面讲清楚，不能改盘或编引文。
2. **安全网关前置**：问事创建、Agent HTTP 入口、Mastra 工作流三处都调用 `checkSafety` / `isBlocking`；阻断级问题不排盘、不选断语、不写断言，安全日志只存哈希与分级。
3. **敏感数据应用层加密**：出生信息、完整会诊报告、个人盘面使用 AES-256-GCM 加密入库（`AUGUR_ENCRYPTION_KEY`）。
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
# 至少修改 BETTER_AUTH_SECRET、AUGUR_ENCRYPTION_KEY；生产环境不要使用示例值

# 3. 启动 Web（默认 http://127.0.0.1:3000）
npm run dev

# 4. 可选：启动 AI 会诊模块（默认 http://127.0.0.1:3100）
cp .env.example .env   # 在根目录或 apps/agent 下配置；未配模型也可启动
npm run dev:agent
```

首次启动会自动完成：

- 创建 `.data/augur.sqlite`（WAL 模式、外键开启）并补齐表结构；
- 写入 7 篇原创文章种子；
- 注入公版语料读取器（`apps/web/public/corpus`）。

生产构建与启动：

```bash
npm run build          # 构建 apps/web + apps/agent
npm run start          # 启动 apps/web（读取 apps/web/.output）
# 可选：启动 Agent 构建产物
node apps/agent/dist/server.mjs
```

`apps/web` 默认读取仓库根 `.env`；数据库与语料路径可通过 `AUGUR_DB_PATH`、`AUGUR_PUBLIC_DIR` 覆盖。线上由 systemd 托管 `augur-web`（`127.0.0.1:3000`）与 `augur-agent`（`127.0.0.1:3100`），Nginx 反代并签发 HTTPS；站点规范地址通过 `NUXT_PUBLIC_SITE_URL` 指定。

详细设计见 [`docs/PLATFORM.md`](./docs/PLATFORM.md)。

---

## 环境变量

| 变量 | 作用 | 默认 / 说明 |
| --- | --- | --- |
| `BETTER_AUTH_SECRET` | Better Auth 会话签名密钥 | 生产必须设置 |
| `BETTER_AUTH_URL` | 站点访问地址 | `http://127.0.0.1:3000` |
| `AUGUR_ENCRYPTION_KEY` | 敏感字段 AES-256-GCM 密钥 | 未设置时回退到 `BETTER_AUTH_SECRET` |
| `AUGUR_DB_PATH` | SQLite 文件路径 | `<仓库根>/.data/augur.sqlite` |
| `AUGUR_PUBLIC_DIR` | 静态资源与语料目录 | `apps/web/public` |
| `AUGUR_ADMIN_EMAILS` | 管理员邮箱（逗号分隔） | 会话层自动提升为 admin |
| `AUGUR_AGENT_URL` | Web 调用 Agent 的地址 | 留空则 `/api/consult` 返回 503，平台仍用本地规则 |
| `AUGUR_AGENT_HOST` / `AUGUR_AGENT_PORT` | Agent 监听地址与端口 | `127.0.0.1` / `3100` |
| `NUXT_PUBLIC_SITE_URL` | 站点对外规范地址，用于 canonical、OG、sitemap 与 robots | `https://augur.badhope.top` |
| `AUGUR_AGENT_MODEL` | Mastra 模型标识 | 留空时有 `DEEPSEEK_API_KEY` 用 `deepseek/deepseek-chat`，否则纯本地规则 |
| `AUGUR_AGENT_BASE_URL` | OpenAI 兼容网关地址（填到 `/v1`） | 与 `AUGUR_AGENT_API_KEY` 搭配使用；配置后强制走 `/chat/completions` |
| `AUGUR_AGENT_API_KEY` | 网关分组令牌 | 也兼容 `OPENAI_API_KEY`；`AUGUR_` 变量优先 |
| `AUGUR_AGENT_TIMEOUT_MS` | 单次模型会诊总预算 | 默认 `75000`，范围 `5000–120000`；Web 代理会额外多等 15 秒 |
| `AUGUR_AGENT_FALLBACK_MODELS` | 备用模型列表 | 逗号/空格分隔，按顺序回退，最多 4 个候选（含主模型）；未配置主模型时不启用 |
| `AUGUR_AGENT_ATTEMPT_TIMEOUT_MS` | 单候选尝试超时 | 不填时按候选数均分总预算；范围 `5000–60000` 且不超过总预算 |
| `AUGUR_AGENT_MAX_STEPS` | 单轮模型工具调用步数 | 默认 `3`，范围 `1–6` |
| `AUGUR_AGENT_METRICS_MAX` | 进程内 harness 观测保留条数 | 默认 `200`，范围 `10–2000`；不存问题原文与用户身份 |
| `DEEPSEEK_API_KEY` 等 | 模型供应商密钥 | 仅配置模型时需要 |

完整示例见 [`.env.example`](./.env.example)。

---

## 质量门禁与测试

```bash
npm run typecheck        # core / shared / db / agent / web 全部类型检查
npm run test             # core 281 + web 单元测试 + agent 26（HTTP/工作流/模型配置/harness/metrics 用例）
npm run eval -w @augur/agent # Agent harness 离线评测：安全拦截、契约、超时回退、空返回回退、全失败降级（7 例）
npm run check:content    # 文章内容门禁：字数 ≥ 900、至少 3 个二级标题、禁用绝对承诺/恐吓词、边界说明、行动建议
npm run check:boundaries # 架构/安全门禁：禁止 IM 机器人回流、客户端越权、硬编码密钥、绕过安全网关、版本号 MAJOR.MINOR.PATCH 三段式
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
- `apps/web/app/**` 不得导入数据库、文件系统、加密模块、服务端 utils 或 `@augur/agent`；
- 源码不得含常见密钥形态（`sk-`、`ghp_`、`AKIA`、私钥头）；
- `createReading`、Agent HTTP 入口、Mastra 工作流必须包含 `checkSafety` / `isBlocking`，问事 POST 必须走 `createReading`；
- 页面必须含中文内容、标题为中文、`html lang="zh-CN"`；
- 所有 workspace 版本号匹配 `MAJOR.MINOR.PATCH`（当前 `0.3.0`），且不得提交 `.env`；
- Agent 模块不得依赖 `@augur/db` / `better-sqlite3` / `drizzle-orm` / Web 内部代码；
- 公版语料 manifest 至少 12 部、150 万字。

---

## AI 会诊模块（`apps/agent`）

`apps/agent` 是一个独立 Hono 服务，内置 Mastra：

- `src/tools.ts`：`baziTool`、`ziweiTool`、`meihuaTool`、`corpusTool`，全部调用 `@augur/core` 确定性函数；`listConsultToolIds()` 暴露已注册工具列表；
- `src/agents.ts`：配置模型后创建 `augur-advisor` Agent；未配置时返回 `null`，不阻塞接口；支持 OpenAI 兼容网关（`AUGUR_AGENT_BASE_URL` + `AUGUR_AGENT_API_KEY`），并强制使用 Chat Completions 兼容免费模型线路；`resolveAdvisorModelPlan` 解析主模型 + 备用模型（去重、最多 4 个），`resolveAttemptTimeoutMs` 按候选数均分总预算，`resolveAgentMaxSteps` 约束工具步数；
- `src/harness.ts`：纯函数 harness 层。`runAdvisorHarness` 按候选顺序尝试，每次尝试带独立 AbortController 与超时，记录 `success / timeout / error / empty`；首个非空结果即返回，`fallbackUsed` 标记是否用过备用；全部失败返回 `mode: 'local'`、`degraded: true`，不抛异常；`summarizeAgentOutput` 从 Mastra 返回值中提取文本、工具名、工具错误、步数与 Token；
- `src/metrics.ts`：进程内环形观测（默认 200 条，不存问题原文与用户身份），聚合成功率、回退/降级次数、平均与 P95 耗时、各模型尝试结果、工具使用次数与最近运行摘要；
- `src/workflow.ts`：Mastra Workflow，三步：
  1. `prepare-consult`：安全网关、选择两位不同门派大师、检索古籍片段；
  2. `compose-blind-match`：调用 `composeBlindMatch` 生成两师本地规则回答；
  3. `advisor-note`：若配置模型，补充 3 条、150 字以内的“会诊补充”；模型超时、空返回、报错或全部候选失败时回退本地结果；每次输出带 `harness` 字段（traceId、durationMs、configuredModels、attempts、fallbackUsed、degraded、toolCalls、toolErrors、steps、tokens、passageCount），工作流结束后写入观测；
- `src/evals.ts` / `src/eval.ts`：离线评测集（`npm run eval -w @augur/agent`），覆盖安全拦截、非法输入、本地契约、有生辰两师、主模型超时切备用、空返回切备用、全部失败降级，共 7 例；
- HTTP：
  - `GET /health` → 服务版本、当前模式（`local` / `mastra`）、主模型名、`models` 候选列表、`fallbackCount`、`tools` 工具 ID、`maxSteps` 与是否配置自定义网关；
  - `GET /api/harness/metrics` → 聚合观测、`modelPlan`、`tools`、`maxSteps` 与版本；
  - `POST /api/consult` → 入参 `{ question, domain?, birth?, askedAt? }`，返回 `{ ok: true, data: { match, mode, model, passages, agentNote, engine, harness } }`；
  - 安全阻断返回 `422 { ok: false, code: 'SAFETY_BLOCK', message }`。

Web 端 `/api/consult` 只是可选代理：只有配置 `AUGUR_AGENT_URL` 才转发，默认 90 秒超时（跟随 `AUGUR_AGENT_TIMEOUT_MS` 再宽限 15 秒）；Agent 不可用时返回 503/502/504 并明确提示“继续使用本地模式”，不影响主问事流程。报告页会展示模型生成的 `agentNote`、本次核对到的古籍片段与一行 harness 摘要（整理用时、尝试次数、回退/降级、工具调用与 Token）。运营后台通过 `GET /api/admin/agent-harness` 读取观测面板，Agent 未配置或不可达时显示原因而不报错。

Web 端 `/api/consult` 只是可选代理：只有配置 `AUGUR_AGENT_URL` 才转发，默认 90 秒超时（跟随 `AUGUR_AGENT_TIMEOUT_MS` 再宽限 15 秒）；Agent 不可用时返回 503/502/504 并明确提示“继续使用本地模式”，不影响主问事流程。报告页会展示模型生成的 `agentNote` 与本次核对到的古籍片段。

---

## 数据库与管理员

- SQLite 文件默认位于 `.data/augur.sqlite`；schema 在 `packages/db/src/schema.ts`，幂等 DDL 在 `packages/db/src/client.ts`。
- Better Auth 表：`user`、`session`、`account`、`verification`；`user.role` 取值 `user / operator / admin / owner`。
- 将已注册用户提升为管理员：

```bash
npm run promote-admin -w @augur/db -- you@example.com
```

或将邮箱加入 `AUGUR_ADMIN_EMAILS`（会话层动态提升，无需改库）。后台 `/admin` 支持搜索用户、查看活跃统计与按权限调整角色：运营仅可查看；管理员可调整普通用户与运营；只有站长可授予管理员。站长、环境变量管理员与本人账号受保护，每次角色调整都会写入审计日志；后台仍不提供删除用户或查看问事原文。

- 重置本地数据：停止服务后删除 `.data/augur.sqlite`（及 `-wal` / `-shm` 文件），重新启动即可。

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
- [CI 工作流](./.github/workflows/ci.yml)
- [版本发布](https://github.com/badhope/augur/releases)
