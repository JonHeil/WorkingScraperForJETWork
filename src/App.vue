<script setup>
import { RouterView, useRoute, useRouter } from 'vue-router'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import TopNav from './components/TopNav.vue'
import { routeItems } from './routes'

const route = useRoute()
const router = useRouter()
const transitionName = ref('slide-left')

watch(
  () => route.meta.index,
  (next, prev) => {
    if (typeof next !== 'number' || typeof prev !== 'number') return
    transitionName.value = next >= prev ? 'slide-left' : 'slide-right'
  }
)

const currentIndex = computed(() => Number(route.meta.index ?? 0))
const prevItem = computed(() => routeItems[currentIndex.value - 1] ?? null)
const nextItem = computed(() => routeItems[currentIndex.value + 1] ?? null)

function goPrev() {
  if (prevItem.value) router.push(prevItem.value.path)
}

function goNext() {
  if (nextItem.value) router.push(nextItem.value.path)
}

function handleKey(event) {
  if (event.key === 'ArrowLeft') goPrev()
  if (event.key === 'ArrowRight') goNext()
}

onMounted(() => window.addEventListener('keydown', handleKey))
onBeforeUnmount(() => window.removeEventListener('keydown', handleKey))
</script>

<template>
  <div class="app-shell">
    <TopNav />
    <button
      class="edge-nav left"
      type="button"
      :disabled="!prevItem"
      @click="goPrev"
      aria-label="Vorherige Folie"
    />
    <button
      class="edge-nav right"
      type="button"
      :disabled="!nextItem"
      @click="goNext"
      aria-label="Naechste Folie"
    />
    <main class="stage">
      <transition :name="transitionName" mode="out-in">
        <RouterView v-slot="{ Component }">
          <component :is="Component" />
        </RouterView>
      </transition>
    </main>
  </div>
</template>
