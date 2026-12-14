<script setup>
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import { state, fmt, fmtDate, fmtTime, itemOf, whOf, onHand, LEDGER_TYPES, TODAY, dayStr, addDays } from '../store'
import Modal from '../components/Modal.vue'

const route = useRoute()
const q = ref(''), wh = ref(''), cat = ref(''), lowOnly = ref(!!route.query.low), view = ref('item')
const cats = [...new Set(state.items.map((i) => i.cat))]
const match = (it) => (!q.value || (it.code + it.name).toLowerCase().includes(q.value.toLowerCase())) && (!cat.value || it.cat === cat.value)

const perItem = computed(() => state.items.filter(match).map((it) => {
  const rows = state.stock.filter((s) => s.item === it.code && (!wh.value || s.wh === wh.value))
  const oh = rows.reduce((a, s) => a + s.qty, 0)
  const alloc = state.mrs.filter((m) => m.status === 'Disetujui').flatMap((m) => m.lines).filter((l) => l.item === it.code).reduce((a, l) => a + l.qty - l.issued, 0)
  const transit = state.transfers.filter((t) => t.status === 'In Transit').flatMap((t) => t.lines).filter((l) => l.item === it.code).reduce((a, l) => a + l.qty, 0)
  return { ...it, oh, alloc, avail: oh - alloc, transit, lots: rows.length, bins: new Set(rows.map((r) => r.bin)).size }
}).filter((r) => !lowOnly.value || r.oh < r.min))

const perLot = computed(() => state.stock.filter((s) => match(itemOf(s.item)) && (!wh.value || s.wh === wh.value))
  .map((s) => ({ ...s, it: itemOf(s.item), age: Math.round((TODAY - new Date(s.inDate)) / 864e5) }))
  .sort((a, b) => a.item.localeCompare(b.item) || a.inDate.localeCompare(b.inDate)))

const sel = ref(null)
const selLots = computed(() => sel.value ? state.stock.filter((s) => s.item === sel.value.code).sort((a, b) => a.inDate.localeCompare(b.inDate)) : [])
const card = computed(() => {
  if (!sel.value) return []
  const rows = state.ledger.filter((l) => l.item === sel.value.code).slice().reverse()
  let bal = 0
  return rows.map((r) => ({ ...r, bal: (bal += r.qty) })).reverse()
})
const status = (r) => r.oh === 0 ? ['Habis', 'red'] : r.oh < r.min ? ['Di bawah min', 'amber'] : ['Aman', 'gray']
const expSoon = (e) => e && e <= dayStr(addDays(TODAY, 90))
</script>

<template>
  <div class="page-head">
    <div><h1>Inventory</h1><p>Stok real-time per item, gudang, lokasi, dan lot.</p></div>
    <div class="toolbar">
      <input type="search" v-model="q" placeholder="Cari kode / nama item" />
      <select v-model="wh"><option value="">Semua gudang</option><option v-for="w in state.warehouses" :key="w.code" :value="w.code">{{ w.name }}</option></select>
      <select v-model="cat"><option value="">Semua kategori</option><option v-for="c in cats" :key="c">{{ c }}</option></select>
      <label class="row muted"><input type="checkbox" v-model="lowOnly" style="height:auto" /> Di bawah min</label>
    </div>
  </div>
  <div class="tabs"><button :class="{ on: view === 'item' }" @click="view = 'item'">Per item</button><button :class="{ on: view === 'lot' }" @click="view = 'lot'">Per lokasi & lot</button></div>

  <div class="card scroll" v-if="view === 'item'">
    <table class="t">
      <thead><tr><th>Kode</th><th>Nama item</th><th>Kategori</th><th class="num">On hand</th><th class="num">Dialokasikan</th><th class="num">Tersedia</th><th class="num">In transit</th><th class="num">Min</th><th>UoM</th><th>Lokasi</th><th>Status</th></tr></thead>
      <tbody>
        <tr v-for="r in perItem" :key="r.code" class="click" @click="sel = r">
          <td class="mono">{{ r.code }}</td><td>{{ r.name }}</td><td class="muted">{{ r.cat }}</td>
          <td class="num"><b>{{ fmt(r.oh) }}</b></td><td class="num muted">{{ fmt(r.alloc) }}</td><td class="num">{{ fmt(r.avail) }}</td><td class="num muted">{{ r.transit ? fmt(r.transit) : '–' }}</td>
          <td class="num muted">{{ fmt(r.min) }}</td><td class="muted">{{ r.uom }}</td><td class="muted">{{ r.bins }} bin · {{ r.lots }} lot</td>
          <td><span class="badge" :class="'b-' + status(r)[1]">{{ status(r)[0] }}</span></td>
        </tr>
        <tr v-if="!perItem.length"><td colspan="11" class="empty">Tidak ada data</td></tr>
      </tbody>
    </table>
  </div>

  <div class="card scroll" v-else>
    <table class="t">
      <thead><tr><th>Item</th><th>Gudang</th><th>Lokasi</th><th>Lot</th><th>Tgl masuk</th><th class="num">Umur</th><th>Expired</th><th class="num">Qty</th></tr></thead>
      <tbody>
        <tr v-for="s in perLot" :key="s.item + s.bin + s.lot" class="click" @click="sel = s.it">
          <td><div>{{ s.it.name }}</div><small class="mono muted">{{ s.item }}</small></td>
          <td class="muted">{{ whOf(s.wh).name }}</td><td class="mono">{{ s.bin }}</td><td class="mono">{{ s.lot }}</td>
          <td class="muted">{{ fmtDate(s.inDate) }}</td><td class="num" :class="{ neg: s.age > 60 }">{{ s.age }} hr</td>
          <td><span v-if="s.exp" class="badge" :class="expSoon(s.exp) ? 'b-red' : 'b-gray'">{{ fmtDate(s.exp) }}</span><span v-else class="muted">–</span></td>
          <td class="num"><b>{{ fmt(s.qty) }}</b> <small class="muted">{{ s.it.uom }}</small></td>
        </tr>
      </tbody>
    </table>
  </div>

  <Modal v-if="sel" :title="sel.name" wide @close="sel = null">
    <div class="grid g4" style="margin-bottom:16px">
      <div class="card kpi"><div class="l">Kode</div><div class="mono" style="margin-top:8px">{{ sel.code }}</div></div>
      <div class="card kpi"><div class="l">On hand</div><div class="v">{{ fmt(onHand(sel.code)) }} <small class="muted" style="font-size:13px">{{ sel.uom }}</small></div></div>
      <div class="card kpi"><div class="l">Stok minimum</div><div class="v">{{ fmt(sel.min) }}</div></div>
      <div class="card kpi"><div class="l">Gudang default</div><div style="margin-top:8px">{{ whOf(sel.wh).name }}</div></div>
    </div>
    <h3>Lot (urutan FIFO)</h3>
    <table class="t" style="margin-bottom:20px"><thead><tr><th>#</th><th>Lokasi</th><th>Lot</th><th>Tgl masuk</th><th>Expired</th><th class="num">Qty</th></tr></thead>
      <tbody><tr v-for="(s, i) in selLots" :key="s.bin + s.lot"><td><span v-if="i === 0" class="badge b-green">Ambil dulu</span><span v-else class="muted">{{ i + 1 }}</span></td><td class="mono">{{ s.bin }}</td><td class="mono">{{ s.lot }}</td><td>{{ fmtDate(s.inDate) }}</td><td>{{ s.exp ? fmtDate(s.exp) : '–' }}</td><td class="num">{{ fmt(s.qty) }}</td></tr></tbody></table>
    <h3>Kartu stok</h3>
    <div class="scroll" style="max-height:300px">
      <table class="t"><thead><tr><th>Waktu</th><th>Tipe</th><th>Referensi</th><th>Lokasi</th><th>Lot</th><th>User</th><th class="num">Qty</th><th class="num">Saldo</th></tr></thead>
        <tbody><tr v-for="l in card" :key="l.id"><td class="muted">{{ fmtTime(l.ts) }}</td><td><span class="badge" :class="'b-' + LEDGER_TYPES[l.type].cls">{{ LEDGER_TYPES[l.type].label }}</span></td><td class="mono">{{ l.ref }}</td><td class="mono">{{ l.bin }}</td><td class="mono">{{ l.lot }}</td><td class="muted">{{ l.user }}</td><td class="num" :class="l.qty > 0 ? 'pos' : 'neg'">{{ l.qty > 0 ? '+' : '' }}{{ fmt(l.qty) }}</td><td class="num"><b>{{ fmt(l.bal) }}</b></td></tr></tbody></table>
    </div>
  </Modal>
</template>
