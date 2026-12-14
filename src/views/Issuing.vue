<script setup>
import { ref, computed } from 'vue'
import { state, fmt, fmtTime, itemOf, fifoLots, onHand, postGI, toast } from '../store'
import Modal from '../components/Modal.vue'
const open = ref(false), detail = ref(null), q = ref('')
const form = ref(null)
const purposes = ['Produksi', 'Maintenance', 'Sample / QC', 'Scrap', 'Retur ke supplier', 'Lainnya']
function start() { form.value = { purpose: 'Produksi', dept: state.departments[0], lines: [{ item: state.items[0].code, qty: 0 }] }; open.value = true }
// alokasi FIFO otomatis per baris
function alloc(l) {
  let need = +l.qty || 0; const out = []
  for (const s of fifoLots(l.item, itemOf(l.item).wh)) { if (need <= 0) break; const q = Math.min(need, s.qty); out.push({ bin: s.bin, lot: s.lot, qty: q, inDate: s.inDate }); need -= q }
  return { out, short: need }
}
function submit() {
  const lines = []
  for (const l of form.value.lines.filter((x) => +x.qty > 0)) {
    const a = alloc(l)
    if (a.short > 0) return toast(`Stok ${l.item} kurang ${fmt(a.short)}`, 'err')
    a.out.forEach((o) => lines.push({ item: l.item, bin: o.bin, lot: o.lot, qty: o.qty }))
  }
  if (!lines.length) return toast('Qty belum diisi', 'err')
  try { const no = postGI({ purpose: form.value.purpose, dept: form.value.dept, lines }); open.value = false; toast(`${no} diposting, stok berkurang`) } catch (e) { toast(e.message, 'err') }
}
const rows = computed(() => state.gis.filter((g) => !q.value || (g.no + g.dept + g.purpose + g.lines.map((l) => l.item).join()).toLowerCase().includes(q.value.toLowerCase())).slice(0, 150))
</script>
<template>
  <div class="page-head">
    <div><h1>Goods Issue</h1><p>Pengeluaran barang dengan alokasi lot FIFO otomatis.</p></div>
    <div class="toolbar"><input type="search" v-model="q" placeholder="Cari no / dept / item" /><button class="btn primary" @click="start">+ Pengeluaran baru</button></div>
  </div>
  <div class="card scroll">
    <table class="t"><thead><tr><th>No. GI</th><th>Waktu</th><th>Tujuan</th><th>Departemen</th><th>Ref. MR</th><th>Item</th><th class="num">Total qty</th><th>Petugas</th></tr></thead>
      <tbody><tr v-for="g in rows" :key="g.no" class="click" @click="detail = g">
        <td class="mono">{{ g.no }}</td><td class="muted">{{ fmtTime(g.date) }}</td><td>{{ g.purpose }}</td><td>{{ g.dept }}</td><td class="mono">{{ g.mr }}</td>
        <td class="muted">{{ [...new Set(g.lines.map((l) => itemOf(l.item).name))].join(', ') }}</td><td class="num">{{ fmt(g.lines.reduce((a, l) => a + l.qty, 0)) }}</td><td class="muted">{{ g.user }}</td>
      </tr></tbody></table>
  </div>

  <Modal v-if="open" title="Pengeluaran barang" wide @close="open = false">
    <div class="grid g2" style="margin-bottom:16px">
      <div class="field"><label>Tujuan</label><select v-model="form.purpose"><option v-for="p in purposes" :key="p">{{ p }}</option></select></div>
      <div class="field"><label>Departemen</label><select v-model="form.dept"><option v-for="d in state.departments" :key="d">{{ d }}</option></select></div>
    </div>
    <div v-for="(l, i) in form.lines" :key="i" class="line card">
      <div class="row">
        <select v-model="l.item" style="flex:1"><option v-for="it in state.items" :key="it.code" :value="it.code">{{ it.code }} · {{ it.name }}</option></select>
        <input type="number" v-model="l.qty" placeholder="Qty" style="width:110px; text-align:right" /><span class="muted">{{ itemOf(l.item).uom }}</span>
        <span class="muted" style="width:130px; text-align:right">Stok: {{ fmt(onHand(l.item)) }}</span>
        <button class="btn sm danger" @click="form.lines.splice(i, 1)">×</button>
      </div>
      <div v-if="+l.qty > 0" class="alloc">
        <span class="muted">Ambil dari (FIFO):</span>
        <span v-for="o in alloc(l).out" :key="o.bin + o.lot" class="badge b-blue mono">{{ o.bin }} · {{ o.lot }} · {{ fmt(o.qty) }}</span>
        <span v-if="alloc(l).short > 0" class="badge b-red">Kurang {{ fmt(alloc(l).short) }}</span>
      </div>
    </div>
    <button class="btn sm" @click="form.lines.push({ item: state.items[0].code, qty: 0 })">+ Baris</button>
    <template #foot><button class="btn" @click="open = false">Batal</button><button class="btn primary" @click="submit">Posting pengeluaran</button></template>
  </Modal>

  <Modal v-if="detail" :title="detail.no" @close="detail = null">
    <p class="muted" style="margin-top:0">{{ detail.purpose }} · {{ detail.dept }} · {{ detail.user }}</p>
    <table class="t"><thead><tr><th>Item</th><th>Lokasi</th><th>Lot</th><th class="num">Qty</th></tr></thead>
      <tbody><tr v-for="(l, i) in detail.lines" :key="i"><td>{{ itemOf(l.item).name }}</td><td class="mono">{{ l.bin }}</td><td class="mono">{{ l.lot }}</td><td class="num">{{ fmt(l.qty) }}</td></tr></tbody></table>
  </Modal>
</template>
<style scoped>
.line { padding: 12px; margin-bottom: 10px; box-shadow: none; }
.alloc { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin-top: 10px; font-size: 12.5px; }
</style>
