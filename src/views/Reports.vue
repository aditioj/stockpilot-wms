<script setup>
import { ref, computed } from 'vue'
import { state, fmt, fmtTime, itemOf, whOf, TODAY } from '../store'
const rep = ref('stock'), from = ref('2026-12-01'), to = ref('2026-12-14'), wh = ref('')
const REPORTS = [
  { id: 'stock', name: 'Posisi stok', desc: 'Saldo & nilai per item' },
  { id: 'mutasi', name: 'Mutasi stok', desc: 'Awal, masuk, keluar, akhir per periode' },
  { id: 'aging', name: 'Aging stok', desc: 'Umur lot per kelompok hari' },
  { id: 'slow', name: 'Slow moving', desc: 'Tidak ada pengeluaran ≥ 14 hari' },
  { id: 'opname', name: 'Akurasi opname', desc: 'Hasil tiap sesi opname' },
  { id: 'audit', name: 'Audit log', desc: 'Jejak aktivitas user' },
]
const inWh = (s) => !wh.value || s.wh === wh.value
const data = computed(() => {
  const items = state.items
  if (rep.value === 'stock') return { cols: ['Kode', 'Item', 'Kategori', 'UoM', 'Qty', 'Harga', 'Nilai'], num: [4, 5, 6], rows: items.map((i) => { const q = state.stock.filter((s) => s.item === i.code && inWh(s)).reduce((a, s) => a + s.qty, 0); return [i.code, i.name, i.cat, i.uom, q, i.price, q * i.price] }) }
  if (rep.value === 'mutasi') return { cols: ['Kode', 'Item', 'Saldo awal', 'Masuk', 'Keluar', 'Adjust', 'Saldo akhir'], num: [2, 3, 4, 5, 6], rows: items.map((i) => {
    const L = state.ledger.filter((l) => l.item === i.code && inWh(l)); const d = (l) => l.ts.slice(0, 10)
    const open = L.filter((l) => d(l) < from.value).reduce((a, l) => a + l.qty, 0)
    const P = L.filter((l) => d(l) >= from.value && d(l) <= to.value)
    const inn = P.filter((l) => l.type === 'GR' || l.type === 'TRF-IN').reduce((a, l) => a + l.qty, 0)
    const out = P.filter((l) => l.type === 'GI' || l.type === 'TRF-OUT').reduce((a, l) => a + l.qty, 0)
    const adj = P.filter((l) => l.type === 'ADJ').reduce((a, l) => a + l.qty, 0)
    return [i.code, i.name, open, inn, -out, adj, open + inn + out + adj] }) }
  if (rep.value === 'aging') { const b = [[0, 30], [31, 60], [61, 90], [91, 9999]]; return { cols: ['Kode', 'Item', '0–30 hr', '31–60 hr', '61–90 hr', '> 90 hr', 'Total'], num: [2, 3, 4, 5, 6], rows: items.map((i) => { const S = state.stock.filter((s) => s.item === i.code && inWh(s)); const v = b.map(([a, z]) => S.filter((s) => { const g = (TODAY - new Date(s.inDate)) / 864e5; return g >= a && g <= z }).reduce((x, s) => x + s.qty, 0)); return [i.code, i.name, ...v, v.reduce((a, x) => a + x, 0)] }) } }
  if (rep.value === 'slow') return { cols: ['Kode', 'Item', 'Keluar terakhir', 'Hari', 'Stok'], num: [3, 4], rows: items.map((i) => { const last = state.ledger.find((l) => l.item === i.code && l.type === 'GI'); const days = last ? Math.round((TODAY - new Date(last.ts)) / 864e5) : 999; return [i.code, i.name, last ? fmtTime(last.ts) : 'Belum pernah', days, state.stock.filter((s) => s.item === i.code).reduce((a, s) => a + s.qty, 0)] }).filter((r) => r[3] >= 14) }
  if (rep.value === 'opname') return { cols: ['No.', 'Gudang', 'Status', 'Baris', 'Selisih', 'Akurasi %'], num: [3, 4, 5], rows: state.opnames.map((o) => { const c = o.rows.filter((r) => r.count != null); const d = c.filter((r) => r.count !== r.system).length; return [o.no, whOf(o.wh).name, o.status, o.rows.length, d, c.length ? +(((c.length - d) / c.length) * 100).toFixed(1) : 0] }) }
  return { cols: ['Waktu', 'User', 'Aktivitas', 'Referensi'], num: [], rows: state.audit.map((a) => [fmtTime(a.ts), a.user, a.action, a.ref]) }
})
const cur = computed(() => REPORTS.find((r) => r.id === rep.value))
function csv() {
  const esc = (v) => `"${String(v).replaceAll('"', '""')}"`
  const text = [data.value.cols, ...data.value.rows].map((r) => r.map(esc).join(',')).join('\n')
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv' })); a.download = `${rep.value}-${to.value}.csv`; a.click()
}
const printNow = () => window.print()
const show = (v, i) => data.value.num.includes(i) && typeof v === 'number' ? fmt(v) : v
</script>
<template>
  <div class="page-head">
    <div><h1>Laporan</h1><p>Laporan persediaan siap ekspor.</p></div>
    <div class="toolbar">
      <select v-model="wh"><option value="">Semua gudang</option><option v-for="w in state.warehouses" :key="w.code" :value="w.code">{{ w.name }}</option></select>
      <template v-if="rep === 'mutasi'"><input type="date" v-model="from" /><span class="muted">s/d</span><input type="date" v-model="to" /></template>
      <button class="btn" @click="csv">Export Excel (CSV)</button><button class="btn" @click="printNow">Cetak / PDF</button>
    </div>
  </div>
  <div class="grid" style="grid-template-columns: 240px 1fr; align-items:start">
    <div class="card list"><button v-for="r in REPORTS" :key="r.id" :class="{ on: rep === r.id }" @click="rep = r.id"><b>{{ r.name }}</b><small>{{ r.desc }}</small></button></div>
    <div class="card">
      <div class="card-h"><h2>{{ cur.name }}</h2><small class="muted">{{ data.rows.length }} baris</small></div>
      <div class="scroll"><table class="t"><thead><tr><th v-for="(c, i) in data.cols" :key="c" :class="{ num: data.num.includes(i) }">{{ c }}</th></tr></thead>
        <tbody><tr v-for="(r, k) in data.rows" :key="k"><td v-for="(v, i) in r" :key="i" :class="{ num: data.num.includes(i), mono: i === 0 }">{{ show(v, i) }}</td></tr>
        <tr v-if="!data.rows.length"><td :colspan="data.cols.length" class="empty">Tidak ada data</td></tr></tbody></table></div>
    </div>
  </div>
</template>
<style scoped>
.list { overflow: hidden; } .list button { display: block; width: 100%; text-align: left; border: 0; background: none; padding: 12px 14px; border-bottom: 1px solid var(--border); cursor: pointer; font: inherit; }
.list button:last-child { border: 0; } .list button.on { background: var(--active); }
.list small { display: block; color: var(--muted); font-size: 12px; margin-top: 2px; }
@media print { :global(.side), :global(.top), .list, .toolbar { display: none !important; } .grid { display: block !important; } .scroll { max-height: none; } }
</style>
