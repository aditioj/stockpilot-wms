<script setup>defineProps({ title: String, wide: Boolean }); defineEmits(['close'])</script>
<template>
  <div class="ov" @mousedown.self="$emit('close')">
    <div class="md card" :class="{ wide }">
      <div class="card-h"><h2>{{ title }}</h2><button class="btn sm" @click="$emit('close')">Tutup</button></div>
      <div class="card-b body"><slot /></div>
      <div v-if="$slots.foot" class="foot"><slot name="foot" /></div>
    </div>
  </div>
</template>
<style scoped>
.ov { position: fixed; inset: 0; background: rgba(15, 23, 32, .45); display: grid; place-items: center; z-index: 50; padding: 20px; }
.md { width: 640px; max-width: 100%; max-height: 90vh; display: flex; flex-direction: column; }
.md.wide { width: 980px; }
.body { overflow: auto; }
.foot { display: flex; justify-content: flex-end; gap: 8px; padding: 12px 16px; border-top: 1px solid var(--border); }
</style>
