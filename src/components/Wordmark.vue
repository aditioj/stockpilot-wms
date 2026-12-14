<script setup>
import Mark from './Mark.vue'
// full: tampilkan '-WMS' (hanya di tempat lebar)
defineProps({ size: { type: Number, default: 24 }, full: Boolean })
</script>
<template>
  <span class="wm"><Mark :size="size" /><span><b>StockPilot</b><span v-if="full" class="sfx">-WMS</span></span></span>
</template>
<style scoped>
.wm { display: inline-flex; align-items: center; gap: 9px; font-size: 16px; letter-spacing: -.01em; }
.wm b { font-weight: 600; }
.sfx { font-weight: 500; color: var(--brand); }
</style>
