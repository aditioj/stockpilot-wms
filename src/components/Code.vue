<script setup>
// Render barcode (Code128) atau QR
import { ref, watch, onMounted } from 'vue'
import JsBarcode from 'jsbarcode'
import QRCode from 'qrcode'
const p = defineProps({ value: String, type: { type: String, default: 'qr' }, size: { type: Number, default: 96 } })
const svg = ref(null), img = ref('')
async function draw() {
  if (p.type === 'qr') img.value = await QRCode.toDataURL(p.value, { margin: 0, width: p.size * 2 })
  else if (svg.value) JsBarcode(svg.value, p.value, { format: 'CODE128', height: p.size / 2, displayValue: false, margin: 0, width: 1.4 })
}
onMounted(draw); watch(() => p.value, draw)
</script>
<template>
  <img v-if="type === 'qr'" :src="img" :width="size" :height="size" alt="QR" />
  <svg v-else ref="svg" />
</template>
