<template>
  <svg class="orbital-seal" viewBox="0 0 440 440" role="img" aria-label="天机台星盘印章：八卦、二十四节气刻度与二十八宿环">
    <defs>
      <radialGradient id="sealBg" cx="50%" cy="46%" r="58%">
        <stop offset="0%" stop-color="#fffaf0" />
        <stop offset="66%" stop-color="#f4ecdc" />
        <stop offset="100%" stop-color="#e7dcc7" />
      </radialGradient>
      <linearGradient id="sealInk" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#2a3832" />
        <stop offset="100%" stop-color="#1b241f" />
      </linearGradient>
      <radialGradient id="sealRed" cx="42%" cy="36%" r="70%">
        <stop offset="0%" stop-color="#b84a39" />
        <stop offset="100%" stop-color="#8d2e22" />
      </radialGradient>
      <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="5" stdDeviation="7" flood-color="#1e2521" flood-opacity="0.16" />
      </filter>
    </defs>

    <circle cx="220" cy="220" r="208" fill="url(#sealBg)" stroke="#d2c4aa" stroke-width="1.5" filter="url(#softShadow)" />
    <circle cx="220" cy="220" r="198" fill="none" stroke="#c9b999" stroke-width="1" stroke-dasharray="2 6" />

    <!-- 外环刻度：二十四节气 -->
    <g class="spin-slow">
      <g v-for="i in 24" :key="`tick-${i}`" :transform="`rotate(${i * 15} 220 220)`">
        <line x1="220" y1="30" :x2="220" :y2="i % 2 === 0 ? 44 : 38" stroke="#9d8a68" :stroke-width="i % 2 === 0 ? 1.6 : 1" />
      </g>
      <g v-for="(name, i) in solarTerms" :key="name" :transform="`rotate(${i * 15} 220 220) translate(220 60) rotate(${-i * 15})`">
        <text text-anchor="middle" class="seal-term">{{ name }}</text>
      </g>
    </g>

    <!-- 八卦环 -->
    <g class="spin-reverse">
      <circle cx="220" cy="220" r="146" fill="none" stroke="#bca987" stroke-width="1.2" />
      <circle cx="220" cy="220" r="112" fill="none" stroke="#bca987" stroke-width="1" stroke-dasharray="4 5" />
      <g v-for="(gua, i) in trigrams" :key="gua.name" :transform="`rotate(${i * 45} 220 220) translate(220 88) rotate(${-i * 45})`">
        <circle cx="0" cy="0" r="17" fill="#fffaf0" stroke="#cdbb9c" stroke-width="1" />
        <text x="0" y="4.5" text-anchor="middle" class="seal-trigram">{{ gua.symbol }}</text>
        <text x="0" y="35" text-anchor="middle" class="seal-gua-name">{{ gua.name }}</text>
      </g>
    </g>

    <!-- 二十八宿短点 -->
    <g>
      <circle
        v-for="i in 28"
        :key="`star-${i}`"
        :cx="220 + 168 * Math.cos(((i * 360) / 28 - 90) * (Math.PI / 180))"
        :cy="220 + 168 * Math.sin(((i * 360) / 28 - 90) * (Math.PI / 180))"
        :r="i % 4 === 0 ? 2.4 : 1.5"
        :fill="i % 4 === 0 ? '#a43a2c' : '#a58b5c'"
        opacity="0.85"
      />
    </g>

    <!-- 内圈 -->
    <circle cx="220" cy="220" r="84" fill="#fffdf8" stroke="#d0c1a6" stroke-width="1.4" />
    <circle cx="220" cy="220" r="72" fill="none" stroke="#d9ccb5" stroke-width="1" stroke-dasharray="1 4" />

    <!-- 中心朱印 -->
    <circle cx="220" cy="220" r="52" fill="url(#sealRed)" />
    <circle cx="220" cy="220" r="45" fill="none" stroke="#fff5e4" stroke-width="1.2" opacity="0.55" />
    <text x="220" y="212" text-anchor="middle" class="seal-center-main">天</text>
    <text x="220" y="244" text-anchor="middle" class="seal-center-main">机</text>

    <!-- 轨道点与连线 -->
    <line x1="220" y1="220" x2="386" y2="160" stroke="#a43a2c" stroke-width="0.9" opacity="0.35" />
    <line x1="220" y1="220" x2="72" y2="286" stroke="#2e6a59" stroke-width="0.9" opacity="0.35" />
    <circle cx="386" cy="160" r="5" fill="#a43a2c" />
    <circle cx="386" cy="160" r="11" fill="none" stroke="#a43a2c" stroke-width="1" opacity="0.35" />
    <circle cx="72" cy="286" r="4" fill="#2e6a59" />
    <circle cx="72" cy="286" r="9" fill="none" stroke="#2e6a59" stroke-width="1" opacity="0.35" />
    <circle cx="120" cy="98" r="2.5" fill="#aa8547" />
    <circle cx="342" cy="328" r="2.5" fill="#aa8547" />
  </svg>
</template>

<script setup lang="ts">
const solarTerms = [
  '立春', '雨水', '惊蛰', '春分', '清明', '谷雨',
  '立夏', '小满', '芒种', '夏至', '小暑', '大暑',
  '立秋', '处暑', '白露', '秋分', '寒露', '霜降',
  '立冬', '小雪', '大雪', '冬至', '小寒', '大寒',
]

const trigrams = [
  { name: '乾', symbol: '☰' },
  { name: '兑', symbol: '☱' },
  { name: '离', symbol: '☲' },
  { name: '震', symbol: '☳' },
  { name: '巽', symbol: '☴' },
  { name: '坎', symbol: '☵' },
  { name: '艮', symbol: '☶' },
  { name: '坤', symbol: '☷' },
]
</script>

<style scoped>
.seal-term {
  font-family: var(--font-serif);
  font-size: 8px;
  fill: #8f7a58;
  letter-spacing: 0.08em;
}

.seal-trigram {
  font-family: var(--font-serif);
  font-size: 20px;
  fill: #26332d;
}

.seal-gua-name {
  font-family: var(--font-serif);
  font-size: 10px;
  fill: #7e6a4a;
  letter-spacing: 0.1em;
}

.seal-center-main {
  font-family: var(--font-serif);
  font-size: 27px;
  font-weight: 700;
  fill: #fff5e4;
  letter-spacing: 0.04em;
}
</style>