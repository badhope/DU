<template>
  <div class="mansion-ribbon" aria-label="二十八宿星图">
    <div v-for="group in groups" :key="group.beast" class="mansion-group" :class="group.tone">
      <span class="mansion-beast">
        <i aria-hidden="true">{{ group.mark }}</i>
        {{ group.beast }}
      </span>
      <span class="mansion-stars">{{ group.stars.join(' · ') }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
const groups = [
  { beast: '东方青龙', mark: '龙', tone: 'tone-teal', stars: ['角', '亢', '氐', '房', '心', '尾', '箕'] },
  { beast: '北方玄武', mark: '玄', tone: 'tone-blue', stars: ['斗', '牛', '女', '虚', '危', '室', '壁'] },
  { beast: '西方白虎', mark: '虎', tone: 'tone-silver', stars: ['奎', '娄', '胃', '昴', '毕', '觜', '参'] },
  { beast: '南方朱雀', mark: '雀', tone: 'tone-red', stars: ['井', '鬼', '柳', '星', '张', '翼', '轸'] },
]
</script>