<template>
  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          <NuxtLink to="/" class="brand">
            <span class="brand-seal">A</span>
            <span class="brand-text">
              <span class="brand-name">Augur</span>
              <span class="brand-sub">观兆问事</span>
            </span>
          </NuxtLink>
          <p>以确定性排盘为事实底座的传统文化研究与自省平台。先算事实，再看分歧，每条引文都能回到古籍原文。</p>
        </div>
        <div class="footer-col">
          <h5>开始使用</h5>
          <NuxtLink to="/divine">问事会诊</NuxtLink>
          <NuxtLink to="/oracle">摇签小玩</NuxtLink>
          <NuxtLink to="/chart">排盘工作台</NuxtLink>
          <NuxtLink to="/library">典籍阅览室</NuxtLink>
          <NuxtLink to="/knowledge">知识库</NuxtLink>
          <NuxtLink to="/ledger">应验簿</NuxtLink>
        </div>
        <div class="footer-col">
          <h5>了解 Augur</h5>
          <NuxtLink to="/masters">三师与榜单</NuxtLink>
          <NuxtLink to="/articles">方法论文章</NuxtLink>
          <NuxtLink to="/about">定位与边界</NuxtLink>
          <NuxtLink to="/me">我的档案</NuxtLink>
        </div>
        <div class="footer-col">
          <h5>说明</h5>
          <NuxtLink to="/about#boundary">安全与边界</NuxtLink>
          <NuxtLink to="/about#privacy">隐私与数据</NuxtLink>
          <NuxtLink to="/about#tech">技术与开源</NuxtLink>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© 2026 Augur · 传统文化研究与自省工具，不构成医疗、法律或投资建议。</span>
        <span>古籍原文为公版文献，仅作文化研究；报告由本地规则与可选 AI 会诊生成，请理性参考。</span>
      </div>
    </div>
  </footer>
</template>