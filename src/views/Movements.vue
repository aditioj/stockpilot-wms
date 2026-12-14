<script setup>
import { ref, computed } from 'vue'
import { state, fmt, fmtTime, itemOf, whOf, LEDGER_TYPES } from '../store'
const type = ref(''), wh = ref(''), q = ref(''), from = ref('2026-12-01'), to = ref('2026-12-31')
const rows = computed(() => state.ledger.filter((l) =>
  (!type.value || (type.value === 'IN' ? l.qty > 0 : type.value === 'OUT' ? l.qty < 0 : l.type === type.value)) &&
  (!wh.value || l.wh === wh.value) && l.ts.slice(0, 10) >= from.value && l.ts.slice(0, 10) <= to.value &&
  (!q.value || (l.item + l.ref + itemOf(l.item).name + l.lot).toLowerCase().includes(q.value.toLowerCase()))).slice(0, 300))
const sumIn = computed(() => rows.value.filter((r) => r.qty > 0).length)
const sumOut = computed(() => rows.value.filter((r) => r.qty < 0).length)
</script>
<template>
  <div class="page-head">
    <div><h1>Stock In / Stock Out</h1><p>Ledger semua pergerakan stok. Saldo hanya berubah lewat ledger ini.</p></div>
    <div class="toolbar">
      <input type="search" v-model="q" placeholder="Item, referensi, lot" />
      <select v-model="type"><option value="">Semua tipe</option><option value="IN">Semua masuk</option><option value="OUT">Semua keluar</option><option v-for="(v, k) in LEDGER_TYPES" :key="k" :value="k">{{ v.label }}</option></select>
      <select v-model="wh"><option value="">Semua gudang</option><option v-for="w in state.warehouses" :key="w.code" :value="w.code">{{ w.name }}</option></select>
      <input type="date" v-model="from" /><span class="muted">s/d</span><input type="date" v-model="to" />
    </div>
  </div>
  <div class="row" style="margin-bottom:12px; gap:16px"><span class="badge b-green">{{ sumIn }} masuk</span><span class="badge b-red">{{ sumOut }} keluar</span><span class="muted">menampilkan maks. 300 baris</span></div>
  <div class="card scroll">
    <table class="t"><thead><tr><th>Waktu</th><th>Tipe</th><th>Referensi</th><th>Item</th><th>Gudang</th><th>Lokasi</th><th>Lot</th><th>Keterangan</th><th>User</th><th class="num">Qty</th></tr></thead>
      <tbody><tr v-for="l in rows" :key="l.id">
        <td class="muted">{{ fmtTime(l.ts) }}</td><td><span class="badge" :class="'b-' + LEDGER_TYPES[l.type].cls">{{ LEDGER_TYPES[l.type].label }}</span></td>
        <td class="mono">{{ l.ref }}</td><td><div>{{ itemOf(l.item).name }}</div><small class="mono muted">{{ l.item }}</small></td>
        <td class="muted">{{ whOf(l.wh).code }}</td><td class="mono">{{ l.bin }}</td><td class="mono">{{ l.lot }}</td><td class="muted">{{ l.note || '–' }}</td><td class="muted">{{ l.user }}</td>
        <td class="num" :class="l.qty > 0 ? 'pos' : 'neg'"><b>{{ l.qty > 0 ? '+' : '' }}{{ fmt(l.qty) }}</b></td>
      </tr><tr v-if="!rows.length"><td colspan="10" class="empty">Tidak ada transaksi</td></tr></tbody></table>
  </div>
</template>
