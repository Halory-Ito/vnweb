<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'

const { lang } = useData()
const isChinese = computed(() => lang.value === 'zh-CN')
const previewSrc = computed(() => withBase('/overview.png'))
const previewAlt = computed(() =>
  isChinese.value
    ? 'vnweb 游戏详情页界面预览，展示封面、游玩时长与攻略摘录标签'
    : 'vnweb game detail preview showing cover art, play history, and collection tabs',
)
</script>

<template>
  <section class="home-showcase" :aria-label="isChinese ? '界面预览' : 'Interface preview'">
    <div class="home-showcase-stage">
      <img
        class="home-showcase-image"
        :src="previewSrc"
        :alt="previewAlt"
        loading="eager"
        decoding="async"
      />
    </div>
  </section>
</template>
