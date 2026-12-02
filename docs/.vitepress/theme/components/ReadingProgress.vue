<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useData, useRoute } from 'vitepress'

const { frontmatter } = useData()
const route = useRoute()
const progress = ref(0)
const isDocPage = computed(() => frontmatter.value.layout !== 'home')

let frameId = 0

function updateProgress() {
  frameId = 0
  if (!isDocPage.value) {
    progress.value = 0
    return
  }
  const scrollHeight = document.documentElement.scrollHeight - window.innerHeight
  if (scrollHeight <= 0) {
    progress.value = 0
    return
  }
  const ratio = Math.min(1, Math.max(0, window.scrollY / scrollHeight))
  progress.value = ratio
}

function scheduleUpdate() {
  if (frameId !== 0) return
  frameId = window.requestAnimationFrame(updateProgress)
}

onMounted(() => {
  updateProgress()
  window.addEventListener('scroll', scheduleUpdate, { passive: true })
  window.addEventListener('resize', scheduleUpdate, { passive: true })
})

onUnmounted(() => {
  window.removeEventListener('scroll', scheduleUpdate)
  window.removeEventListener('resize', scheduleUpdate)
  if (frameId !== 0) {
    window.cancelAnimationFrame(frameId)
  }
})

watch(
  () => route.path,
  () => {
    if (typeof window !== 'undefined') {
      scheduleUpdate()
    }
  },
)
</script>

<template>
  <div v-if="isDocPage && progress > 0.01" class="reading-progress" aria-hidden="true">
    <div class="reading-progress-bar" :style="{ transform: `scaleX(${progress})` }" />
  </div>
</template>
