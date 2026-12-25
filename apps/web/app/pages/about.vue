<script setup lang="ts">
useHead({
  title: '关于 Augur · 做什么与不做什么',
  meta: [{ name: 'description', content: 'Augur 是以传统文化研究为底座的问事会诊平台：确定性排盘、三师盲测会诊、古籍引文回查、应验簿校准与可替换 Agent 模块。' }],
})

const stacks = [
  { label: '平台底座', value: 'Nuxt 4 全栈（Vue 3 + Nitro）', note: 'SSR 首屏、文件路由与一体化 API，不依赖独立后端服务即可部署' },
  { label: '数据层', value: 'SQLite + Drizzle ORM', note: '开箱即用；契约层可迁移至 PostgreSQL / libSQL' },
  { label: '账号体系', value: 'Better Auth', note: '邮箱密码、会话管理与角色字段，无需第三方登录' },
  { label: '排盘内核', value: '@augur/core 本地计算', note: '八字、紫微、梅花与历法/安全网关，纯确定性 TypeScript' },
  { label: '会诊模块', value: 'Mastra Agent（可替换）', note: '可选服务；未配置模型密钥时使用本地规则回答，平台照常工作' },
  { label: '内容底座', value: '12 部公版古籍全文', note: '约 187 万字，支持繁简归一检索与章节引文回查' },
]

const defaults = [
  { tag: '历法', title: '四柱干支', text: '公历转农历、节气定月、日柱时柱；给经度时先做真太阳时校正。' },
  { tag: '紫微', title: '十二宫盘', text: '十二宫、五行局、主辅星、四化与大限，全部按公历生辰排定。' },
  { tag: '梅花', title: '本互变三卦', text: '按起卦时刻定本卦、互卦、变卦、动爻与体用生克，不靠随机。' },
  { tag: '典籍', title: '引文回查', text: '12 部公版古籍全文与 163 条本地断语，每句引文逐字回到原书。' },
]

const flow = [
  { step: '01', title: '写清问题', text: '时间范围、现实约束与可选生辰。太笼统或要求替代医疗、法律、投资决策的问题会被拦截或提醒。' },
  { step: '02', title: '确定盘面', text: '有生辰排八字或紫微，无生辰则按时刻起梅花。盘面由本地内核计算，不让模型编造。' },
  { step: '03', title: '两师盲测', text: '两位大师各自基于自己的体系与古籍作答：先给盘面事实，再给解读与可验证断言，彼此看不到对方答案。' },
  { step: '04', title: '投票与应验', text: '读者投票选更贴近处境的一方，系统记入 ELO 榜单；报告里的断言自动登记到应验簿，到期由本人回填。' },
]
</script>

<template>
  <div class="container container-narrow">
    <div class="page-head">
      <p class="breadcrumb"><NuxtLink to="/">首页</NuxtLink><span>/</span><span>关于 Augur</span></p>
      <h1 class="page-title">一个把话说明白的传统文化研究平台</h1>
      <p class="page-desc">
        Augur 想做的事很克制：让传统术数回到可核对、可讨论、可被证伪的位置。它是一套独立 Web 平台，不是社交软件里的机器人插件，也不只是一个 AI 聊天壳。
      </p>
    </div>

    <section class="section-tight" style="padding-top: 0">
      <div class="two-column">
        <div class="card card-pad">
          <p class="eyebrow">我们会做</p>
          <h2 style="font-family: var(--font-serif); font-size: 24px; letter-spacing: 0.05em; margin: 6px 0 12px">Augur 做什么</h2>
          <ul class="prose-list">
            <li>用确定性程序排八字、紫微斗数、梅花易数，算出什么就展示什么。</li>
            <li>让不同门派基于自己的古籍与体系分别作答，观点并排呈现。</li>
            <li>所有引文可点回原书章节，用户能自己读懂出处。</li>
            <li>把报告中的可验证断言收进应验簿，事后按时间回填。</li>
            <li>用公开规则维护榜单，并清楚标注小样本的不确定性。</li>
          </ul>
        </div>
        <div class="card card-pad">
          <p class="eyebrow">我们不做</p>
          <h2 style="font-family: var(--font-serif); font-size: 24px; letter-spacing: 0.05em; margin: 6px 0 12px">Augur 不做什么</h2>
          <ul class="prose-list">
            <li>不承诺「百分百准确」「必应验」或任何改运、消灾、治病效果。</li>
            <li>不用恐吓话术诱导付费、转发或反复起卦。</li>
            <li>不提供医疗诊断、法律意见、投资建议或人身安全决策。</li>
            <li>不把用户问题原文与生辰用于公开榜单或训练。</li>
            <li>不在系统提示中制造虚假的“大师权威”或内部秘密。</li>
          </ul>
        </div>
      </div>
    </section>

    <section class="section-tight" style="padding-top: 0">
      <div class="section-head">
        <div>
          <p class="eyebrow">默认引擎 · 离线可用</p>
          <h2 class="section-title">不接智能体，也能完整问一次</h2>
          <p class="section-desc">
            历法、天干地支、五行、排盘与断语都由本机确定性算法给出，同样的时间与生辰永远得到同一份盘。大模型只是可选的第三位整理者；不配置、超时或报错时自动回到本地规则，报告照常完整。
          </p>
        </div>
      </div>
      <div class="steps-grid">
        <article v-for="item in defaults" :key="item.tag" class="step-card">
          <span class="step-num">{{ item.tag }}</span>
          <h3>{{ item.title }}</h3>
          <p>{{ item.text }}</p>
        </article>
      </div>
      <div style="display: flex; gap: 10px; flex-wrap: wrap; margin-top: 20px">
        <NuxtLink to="/chart" class="btn btn-outline btn-sm">去排盘工作台核对四柱 →</NuxtLink>
        <NuxtLink to="/knowledge" class="btn btn-outline btn-sm">查术语与古籍依据 →</NuxtLink>
      </div>
    </section>

    <section class="section-tight" style="padding-top: 0">
      <div class="section-head">
        <div>
          <p class="eyebrow">工作方式</p>
          <h2 class="section-title">一次问事，四步完成</h2>
        </div>
      </div>
      <div class="steps-grid">
        <article v-for="item in flow" :key="item.step" class="step-card">
          <span class="step-num">{{ item.step }}</span>
          <h3>{{ item.title }}</h3>
          <p>{{ item.text }}</p>
        </article>
      </div>
    </section>

    <section class="section-tight" style="padding-top: 0">
      <div class="section-head">
        <div>
          <p class="eyebrow">技术架构</p>
          <h2 class="section-title">平台底座与可替换的会诊模块</h2>
          <p class="section-desc">
            核心边界：排盘、历法、安全网关和古籍检索都属于确定性内核；大模型只负责“把盘面讲清楚”，不能改盘、不能编引文，并且可以整体停用或替换。
          </p>
        </div>
      </div>
      <div class="about-stack-list">
        <div v-for="item in stacks" :key="item.label" class="list-row" style="align-items: flex-start">
          <div class="list-row-main">
            <div class="list-row-sub" style="letter-spacing: 0.1em; text-transform: uppercase">{{ item.label }}</div>
            <div class="list-row-title" style="font-family: var(--font-serif); font-size: 20px; margin-top: 4px">{{ item.value }}</div>
            <div class="list-row-sub" style="margin-top: 4px">{{ item.note }}</div>
          </div>
        </div>
      </div>
    </section>

    <section class="section-tight" style="padding-top: 0">
      <div class="card card-pad" style="border-color: var(--red); background: rgba(180, 67, 45, 0.04)">
        <p class="eyebrow">边界声明</p>
        <h2 style="font-family: var(--font-serif); font-size: 24px; letter-spacing: 0.05em; margin: 6px 0 12px">请把这里当作研究与自我反思工具</h2>
        <p style="line-height: 1.95; color: var(--ink-soft)">
          传统术数是一套历史悠久的符号解释系统，它能提供换角度思考的线索，但不能预测未来，也不能替代你基于现实信息的判断。Augur 所有报告只供文化研究、阅读与个人反思；涉及健康、法律、财务与安全事项，请咨询相应专业人士。你也始终可以不用它做任何决定。
        </p>
      </div>
    </section>

    <section class="section-tight" style="padding-top: 0; padding-bottom: 64px">
      <div class="card card-pad" style="display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap">
        <div>
          <h3 style="font-family: var(--font-serif); font-size: 22px; letter-spacing: 0.04em">从读一本书，或者问一件具体的事开始</h3>
          <p class="form-hint" style="margin-top: 4px">当前处于公开测试期，核心功能免费，不设付费排序。</p>
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap">
          <NuxtLink to="/divine" class="btn btn-primary">开始问事 →</NuxtLink>
          <NuxtLink to="/library" class="btn btn-outline">进典籍阅览室</NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>