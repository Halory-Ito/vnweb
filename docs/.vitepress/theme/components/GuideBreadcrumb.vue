<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'

import { guideModules } from '../../guide-modules'

const { lang, page } = useData()
const isChinese = computed(() => lang.value === 'zh-CN')
const currentPath = computed(() => '/' + page.value.relativePath.replace(/\.md$/, ''))
const indexPath = computed(() => (isChinese.value ? '/zh/roadmap' : '/roadmap'))
const group = computed(() =>
  guideModules(lang.value).find(({ items }) =>
    items.some(({ link }) => link === currentPath.value),
  ),
)
</script>

<template>
  <nav v-if="group" class="guide-breadcrumb" :aria-label="isChinese ? '当前位置' : 'Breadcrumb'">
    <a class="guide-breadcrumb-link" :href="withBase(indexPath)">
      {{ isChinese ? '使用指南' : 'User Guide' }}
    </a>
    <span class="guide-breadcrumb-separator" aria-hidden="true">/</span>
    <span class="guide-breadcrumb-current">{{ group.text }}</span>
  </nav>
</template>
