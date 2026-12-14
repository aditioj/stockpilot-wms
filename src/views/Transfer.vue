<script setup>
import { ref, computed } from 'vue'
import { state, fmt, fmtTime, itemOf, whOf, binOf, createTransfer, receiveTransfer, toast, can } from '../store'
import Modal from '../components/Modal.vue'
import Status from '../components/Status.vue'
const open = ref(false), form = ref(null), filter = ref('')
const binsWithStock = computed(() => [...new Set(state.stock.map((s) => s.bin))].sort())
function start() { form.value = { from: binsWithStock.value[0], to: '', note: '', pick: {} }; open.value = true }
const avail = computed(() => form.value ? state.stock.filter((s) => s.bin === form.value.from) : [])
const key = (s) => s.item + '|' + s.lot
function submit() {
  const f = form.value
  if (!f.to || f.to === f.from) return toast('Pilih lokasi tujuan yang berbeda', 'err')
  const lines = avail.value.filter((s) => +f.pick[key(s)] > 0).map((s) => ({ item: s.item, lot: s.lot, qty: +f.pick[key(s)], max: s.qty }))
  if (!lines.length) return toast('Isi qty yang dipindah', 'err')
  if (lines.some((l) => l.qty > l.max)) return toast('Qty melebihi stok di lokasi asal', 'err')
  const t = createTransfer({ from: f.from, to: f.to, note: f.note, lines: lines.map(({ max, ...l }) => l) })
  open.value = false
  toast(t.status === 'Selesai' ? `${t.no} selesai (dalam gudang yang sama)` : `${t.no} dikirim, status In Transit sampai diterima`)
}
function recv(t) { receiveTransfer(t); toast(`${t.no} diterima di ${t.to}`) }
const rows = computed(() => state.transfers.filter((t) => !filter.value || t.status === filter.value))
</script>
<template>
  <div class="page-head">
    <div><h1>Stock Transfer</h1><p>Pindah antar lokasi (langsung) atau antar gudang (via In Transit).</p></div>
    <div class="toolbar">
      <select v-model="filter"><option value="">Semua status</option><option>In Transit</option><option>Selesai</option></select>
      <button class="btn primary" @click="start">+ Transfer baru</button>
    </div>
  </div>
  <div class="card">
    <table class="t"><thead><tr><th>No.</th><th>Waktu</th><th>Dari</th><th></th><th>Ke</th><th>Item</th><th class="num">Qty</th><th>Dibuat</th><th>Status</th><th></th></tr></thead>
      <tbody><tr v-for="t in rows" :key="t.no">
        <td class="mono">{{ t.no }}</td><td class="muted">{{ fmtTime(t.date) }}</td>
        <td><div class="mono">{{ t.from }}</div><small class="muted">{{ whOf(t.fromWh).name }}</small></td><td class="muted">→</td>
        <td><div class="mono">{{ t.to }}</div><small class="muted">{{ whOf(t.toWh).name }}</small></td>
        <td>{{ t.lines.map((l) => itemOf(l.item).name).join(', ') }}</td><td class="num">{{ fmt(t.lines.reduce((a, l) => a + l.qty, 0)) }}</td>
        <td class="muted">{{ t.user }}</td><td><Status :s="t.status" /></td>
        <td class="num"><button v-if="t.status === 'In Transit'" class="btn sm primary" :disabled="!can('transfer')" @click="recv(t)">Terima</button></td>
      </tr><tr v-if="!rows.length"><td colspan="10" class="empty">Belum ada transfer</td></tr></tbody></table>
  </div>

  <Modal v-if="open" title="Transfer baru" wide @close="open = false">
    <div class="grid g3" style="margin-bottom:16px">
      <div class="field"><label>Dari lokasi</label><select v-model="form.from" @change="form.pick = {}"><option v-for="b in binsWithStock" :key="b" :value="b">{{ b }} · {{ whOf(binOf(b).wh).name }}</option></select></div>
      <div class="field"><label>Ke lokasi</label><select v-model="form.to"><option value="">Pilih…</option><option v-for="b in state.bins" :key="b.code" :value="b.code">{{ b.code }} · {{ whOf(b.wh).name }}{{ b.staging ? ' (staging)' : '' }}</option></select></div>
      <div class="field"><label>Catatan</label><input v-model="form.note" placeholder="opsional" /></div>
    </div>
    <p v-if="form.to && binOf(form.to).wh !== binOf(form.from).wh" class="badge b-amber" style="margin:0 0 12px">Antar gudang, stok berstatus In Transit sampai diterima di tujuan</p>
    <table class="t"><thead><tr><th>Item</th><th>Lot</th><th class="num">Stok</th><th class="num">Qty pindah</th></tr></thead>
      <tbody><tr v-for="s in avail" :key="key(s)"><td>{{ itemOf(s.item).name }} <small class="mono muted">{{ s.item }}</small></td><td class="mono">{{ s.lot }}</td><td class="num">{{ fmt(s.qty) }}</td>
        <td class="num"><input type="number" v-model="form.pick[key(s)]" style="width:100px; text-align:right" /> <button class="btn sm" @click="form.pick[key(s)] = s.qty">Semua</button></td></tr></tbody></table>
    <template #foot><button class="btn" @click="open = false">Batal</button><button class="btn primary" @click="submit">Proses transfer</button></template>
  </Modal>
</template>
