<template>
  <div class="orbital-wrap">
    <div class="orbital-halo" aria-hidden="true"></div>
    <svg class="orbital-seal" viewBox="0 0 440 440" role="img" aria-label="Augur 星盘印章：八卦、二十四节气刻度与二十八宿环">
      <defs>
        <radialGradient id="sealBg" cx="50%" cy="46%" r="60%">
          <stop offset="0%" stop-color="#1b2148" />
          <stop offset="56%" stop-color="#10152f" />
          <stop offset="100%" stop-color="#070a18" />
        </radialGradient>
        <radialGradient id="sealCore" cx="50%" cy="45%" r="60%">
          <stop offset="0%" stop-color="#151b3b" />
          <stop offset="100%" stop-color="#0a0e21" />
        </radialGradient>
        <radialGradient id="sealRed" cx="38%" cy="32%" r="74%">
          <stop offset="0%" stop-color="#ff9370" />
          <stop offset="48%" stop-color="#e85637" />
          <stop offset="100%" stop-color="#8f2417" />
        </radialGradient>
        <linearGradient id="ringGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#f7dca4" />
          <stop offset="50%" stop-color="#c99955" />
          <stop offset="100%" stop-color="#6f5a35" />
        </linearGradient>
        <linearGradient id="orbitLine" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffd898" />
          <stop offset="55%" stop-color="#9b8cff" />
          <stop offset="100%" stop-color="#5fe3c4" />
        </linearGradient>
        <filter id="softGlow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="6" stdDeviation="9" flood-color="#000000" flood-opacity="0.55" />
        </filter>
      </defs>

      <!-- 底盘 -->
      <circle cx="220" cy="220" r="208" fill="url(#sealBg)" stroke="url(#ringGold)" stroke-width="1.5" filter="url(#softShadow)" />
      <circle cx="220" cy="220" r="198" fill="none" stroke="#d9b46f" stroke-width="1" stroke-dasharray="2 6" opacity="0.55" />
      <circle cx="220" cy="220" r="190" fill="none" stroke="#6f7cff" stroke-width="0.7" opacity="0.28" />

      <!-- 外环刻度：二十四节气 -->
      <g class="spin-slow">
        <g v-for="i in 24" :key="`tick-${i}`" :transform="`rotate(${i * 15} 220 220)`">
          <line x1="220" y1="30" :x2="220" :y2="i % 2 === 0 ? 45 : 38" stroke="#e2bd79" :stroke-width="i % 2 === 0 ? 1.5 : 0.9" opacity="0.8" />
        </g>
        <g v-for="(name, i) in solarTerms" :key="name" :transform="`rotate(${i * 15} 220 220) translate(220 60) rotate(${-i * 15})`">
          <text text-anchor="middle" class="seal-term">{{ name }}</text>
        </g>
      </g>

      <!-- 八卦环 -->
      <g class="spin-reverse">
        <circle cx="220" cy="220" r="146" fill="none" stroke="#d9b46f" stroke-width="1.1" opacity="0.55" />
        <circle cx="220" cy="220" r="112" fill="none" stroke="#8f9cff" stroke-width="0.9" stroke-dasharray="4 5" opacity="0.45" />
        <g v-for="(gua, i) in trigrams" :key="gua.name" :transform="`rotate(${i * 45} 220 220) translate(220 88) rotate(${-i * 45})`">
          <circle cx="0" cy="0" r="17" fill="#121935" stroke="url(#ringGold)" stroke-width="1.1" />
          <circle cx="0" cy="0" r="13" fill="none" stroke="#d9b46f" stroke-width="0.6" opacity="0.35" />
          <text x="0" y="5" text-anchor="middle" class="seal-trigram">{{ gua.symbol }}</text>
          <text x="0" y="36" text-anchor="middle" class="seal-gua-name">{{ gua.name }}</text>
        </g>
      </g>

      <!-- 二十八宿星点 -->
      <g>
        <circle
          v-for="i in 28"
          :key="`star-${i}`"
          :cx="220 + 168 * Math.cos(((i * 360) / 28 - 90) * (Math.PI / 180))"
          :cy="220 + 168 * Math.sin(((i * 360) / 28 - 90) * (Math.PI / 180))"
          :r="i % 4 === 0 ? 2.6 : 1.45"
          :fill="i % 4 === 0 ? '#ff9b7a' : '#f4d496'"
          opacity="0.9"
        />
      </g>

      <!-- 内圈星盘 -->
      <circle cx="220" cy="220" r="84" fill="url(#sealCore)" stroke="url(#ringGold)" stroke-width="1.2" />
      <circle cx="220" cy="220" r="72" fill="none" stroke="#d9b46f" stroke-width="0.8" stroke-dasharray="1 4" opacity="0.6" />
      <g opacity="0.85">
        <circle v-for="(star, i) in innerStars" :key="`is-${i}`" :cx="star[0]" :cy="star[1]" :r="star[2]" :fill="star[3]" />
      </g>

      <!-- 中心朱印 -->
      <circle cx="220" cy="220" r="52" fill="url(#sealRed)" filter="url(#softGlow)" />
      <circle cx="220" cy="220" r="45" fill="none" stroke="#ffe7c4" stroke-width="1.1" opacity="0.6" />
      <circle cx="220" cy="220" r="40" fill="none" stroke="#ffe7c4" stroke-width="0.7" opacity="0.28" stroke-dasharray="2 3" />
      <text x="220" y="212" text-anchor="middle" class="seal-center-main">天</text>
      <text x="220" y="244" text-anchor="middle" class="seal-center-main">机</text>

      <!-- 轨道点与连线 -->
      <line x1="220" y1="220" x2="386" y2="160" stroke="url(#orbitLine)" stroke-width="0.9" opacity="0.55" />
      <line x1="220" y1="220" x2="72" y2="286" stroke="url(#orbitLine)" stroke-width="0.9" opacity="0.55" />
      <circle cx="386" cy="160" r="4.5" fill="#ffd48c" />
      <circle cx="386" cy="160" r="11" fill="none" stroke="#ffd48c" stroke-width="1" opacity="0.4" />
      <circle cx="72" cy="286" r="3.8" fill="#5fe3c4" />
      <circle cx="72" cy="286" r="9" fill="none" stroke="#5fe3c4" stroke-width="1" opacity="0.4" />
      <circle cx="120" cy="98" r="2.3" fill="#c8bdff" />
      <circle cx="342" cy="328" r="2.3" fill="#ffd48c" />
      <circle cx="94" cy="130" r="1.6" fill="#fff6df" opacity="0.8" />
      <circle cx="364" cy="260" r="1.6" fill="#fff6df" opacity="0.8" />
    </svg>
  </div>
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

// [cx, cy, r, fill] 内圈星点
const innerStars: Array<[number, number, number, string]> = [
  [165, 178, 1.5, '#fff6df'],
  [272, 170, 2, '#ffd48c'],
  [285, 255, 1.4, '#c8bdff'],
  [150, 260, 1.8, '#5fe3c4'],
  [196, 146, 1.2, '#cfe4ff'],
  [246, 292, 1.4, '#ffd48c'],
]
</script>

<style scoped>
.seal-term {
  font-family: var(--font-serif);
  font-size: 8px;
  fill: #e0bd82;
  letter-spacing: 0.08em;
  opacity: 0.88;
}

.seal-trigram {
  font-family: var(--font-serif);
  font-size: 20px;
  fill: #fff0cf;
}

.seal-gua-name {
  font-family: var(--font-serif);
  font-size: 10px;
  fill: #ecca8d;
  letter-spacing: 0.12em;
}

.seal-center-main {
  font-family: var(--font-display);
  font-size: 27px;
  font-weight: 700;
  fill: #fff6e4;
  letter-spacing: 0.04em;
}
</style>