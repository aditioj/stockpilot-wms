<script setup>
defineProps({ s: String })
const map = { 'Selesai': 'gray', 'Diposting': 'gray', 'Disetujui': 'blue', 'Open': 'blue', 'In Transit': 'amber', 'Sebagian': 'amber', 'Menunggu Approval': 'amber', 'Hitung': 'violet', 'Ditolak': 'red', 'Aktif': 'gray', 'Nonaktif': 'gray' }
</script>
<template><span class="badge" :class="'b-' + (map[s] || 'gray')">{{ s }}</span></template>
