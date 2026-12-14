<script setup>defineProps({ size: { type: Number, default: 24 }, color: { type: String, default: 'var(--brand)' } })</script>
<template>
  <!-- tiga karton bertumpuk di atas palet -->
  <svg :width="size" :height="size" viewBox="0 0 24 24" aria-hidden="true">
    <rect x="3" y="11" width="8" height="7" rx="1" :fill="color" />
    <rect x="13" y="11" width="8" height="7" rx="1" :fill="color" opacity=".55" />
    <rect x="8" y="3" width="8" height="7" rx="1" :fill="color" opacity=".8" />
    <rect x="2" y="19.5" width="20" height="2" rx="1" fill="currentColor" />
  </svg>
</template>
