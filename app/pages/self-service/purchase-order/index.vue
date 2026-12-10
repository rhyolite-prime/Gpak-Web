<script setup lang="ts">
import { onMounted } from 'vue'

// Purchase orders are always opened with an id in the URL. If someone lands on
// the bare route, send them to the demo/mock order so the page is reachable
// until the API supplies real order links.
const DEMO_ORDER_ID = '3f1c9b6e-7a4d-4c2b-9a11-8e2d5f6c0b74'

onMounted(() => {
  navigateTo(`/self-service/purchase-order/${DEMO_ORDER_ID}`, { replace: true })
})
</script>

<template>
  <div class="po-redirect">
    <p>Opening purchase order…</p>
  </div>
</template>

<style scoped>
.po-redirect {
  display: grid;
  place-items: center;
  min-height: 100vh;
  background: #f3f4f6;
  color: #5a6461;
  font-family: 'DM Sans', Arial, sans-serif;
  font-size: 0.9rem;
}
</style>
