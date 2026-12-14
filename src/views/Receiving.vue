<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { state, fmt, fmtDate, fmtTime, itemOf, postGR, toast, TODAY, dayStr } from '../store'
import Modal from '../components/Modal.vue'
import Status from '../components/Status.vue'
const router = useRouter()
const tab = ref('po'), open = ref(false), detail = ref(null)
const form = ref(null)
const rcvBins = (it) => state.bins.filter((b) => b.wh === itemOf(it).wh)
const lotSuggest = (i) => `L${dayStr(TODAY).replaceAll('-', '').slice(2)}-${String(50 + i).padStart(2, '0')}`

function start(po) {
  form.value = {
    po, supplier: po?.supplier || state.suppliers[0], sj: '',
    lines: po ? po.lines.filter((l) => l.received < l.qty).map((l, i) => ({ item: l.item, ordered: l.qty - l.received, qty: l.qty - l.received, lot: itemOf(l.item).lot ? lotSuggest(i) : '-', bin: rcvBins(l.item)[0].code, exp: itemOf(l.item).exp ? '2027-08-01' : null }))
      : [{ item: state.items[0].code, ordered: null, qty: 0, lot: lotSuggest(0), bin: rcvBins(state.items[0].code)[0].code, exp: null }],
  }
  open.value = true
}
function addLine() { const it = state.items[0].code; form.value.lines.push({ item: it, qty: 0, lot: lotSuggest(form.value.lines.length), bin: rcvBins(it)[0].code }) }
const over = (l) => l.ordered != null && l.qty > l.ordered
function submit() {
  const f = form.value
  if (!f.sj) return toast('No. surat jalan wajib diisi', 'err')
  const lines = f.lines.filter((l) => +l.qty > 0)
  if (!lines.length) return toast('Qty belum diisi', 'err')
  if (lines.some(over)) return toast('Qty melebihi sisa PO', 'err')
  const no = postGR({ po: f.po, supplier: f.supplier, sj: f.sj, lines: lines.map((l) => ({ ...l, qty: +l.qty })) })
  open.value = false
  toast(`${no} diposting, stok bertambah`)
  tab.value = 'hist'
}
const pct = (p) => { const t = p.lines.reduce((a, l) => a + l.qty, 0); return (p.lines.reduce((a, l) => a + l.received, 0) / t) * 100 }
</script>

<template>
  <div class="page-head">
    <div><h1>Goods Receiving</h1><p>Terima barang dari PO supplier, tentukan lot & lokasi simpan.</p></div>
    <button class="btn primary" @click="start(null)">+ Terima tanpa PO</button>
  </div>
  <div class="tabs"><button :class="{ on: tab === 'po' }" @click="tab = 'po'">PO outstanding ({{ state.pos.filter((p) => p.status !== 'Selesai').length }})</button><button :class="{ on: tab === 'hist' }" @click="tab = 'hist'">Riwayat penerimaan</button></div>

  <div v-if="tab === 'po'" class="card">
    <table class="t"><thead><tr><th>No. PO</th><th>Tanggal</th><th>Supplier</th><th>ETA</th><th>Item</th><th style="width:160px">Progres</th><th>Status</th><th></th></tr></thead>
      <tbody><tr v-for="p in state.pos" :key="p.no">
        <td class="mono">{{ p.no }}</td><td class="muted">{{ fmtDate(p.date) }}</td><td>{{ p.supplier }}</td>
        <td :class="{ neg: p.status !== 'Selesai' && p.eta < dayStr(TODAY) }">{{ fmtDate(p.eta) }}</td>
        <td class="muted">{{ p.lines.map((l) => l.item).join(', ') }}</td>
        <td><div class="bar"><i :style="{ width: pct(p) + '%' }" /></div><small class="muted">{{ pct(p).toFixed(0) }}%</small></td>
        <td><Status :s="p.status" /></td>
        <td class="num"><button class="btn sm primary" v-if="p.status !== 'Selesai'" @click="start(p)">Terima</button></td>
      </tr></tbody></table>
  </div>

  <div v-else class="card scroll">
    <table class="t"><thead><tr><th>No. GR</th><th>Waktu</th><th>PO</th><th>Supplier</th><th>Surat jalan</th><th class="num">Baris</th><th>Petugas</th><th></th></tr></thead>
      <tbody><tr v-for="g in state.grs.slice(0, 100)" :key="g.no" class="click" @click="detail = g">
        <td class="mono">{{ g.no }}</td><td class="muted">{{ fmtTime(g.date) }}</td><td class="mono">{{ g.po }}</td><td>{{ g.supplier }}</td><td class="mono">{{ g.sj }}</td><td class="num">{{ g.lines.length }}</td><td class="muted">{{ g.user }}</td>
        <td class="num"><button class="btn sm" @click.stop="router.push({ path: '/labels', query: { gr: g.no } })">Cetak label</button></td>
      </tr></tbody></table>
  </div>

  <Modal v-if="open" :title="form.po ? 'Terima ' + form.po.no : 'Penerimaan tanpa PO'" wide @close="open = false">
    <div class="grid g3" style="margin-bottom:16px">
      <div class="field"><label>Supplier</label><select v-model="form.supplier" :disabled="!!form.po"><option v-for="s in state.suppliers" :key="s">{{ s }}</option></select></div>
      <div class="field"><label>No. surat jalan *</label><input v-model="form.sj" placeholder="SJ/xxxx" /></div>
      <div class="field"><label>Tanggal terima</label><input type="date" :value="dayStr(TODAY)" /></div>
    </div>
    <table class="t">
      <thead><tr><th>Item</th><th class="num">Sisa PO</th><th class="num">Qty terima</th><th>Lot</th><th>Expired</th><th>Lokasi simpan</th><th></th></tr></thead>
      <tbody><tr v-for="(l, i) in form.lines" :key="i">
        <td><select v-if="!form.po" v-model="l.item" style="width:220px"><option v-for="it in state.items" :key="it.code" :value="it.code">{{ it.code }} · {{ it.name }}</option></select><template v-else><div>{{ itemOf(l.item).name }}</div><small class="mono muted">{{ l.item }}</small></template></td>
        <td class="num muted">{{ l.ordered != null ? fmt(l.ordered) : '–' }}</td>
        <td><input type="number" v-model="l.qty" style="width:100px; text-align:right" :style="over(l) ? 'border-color:var(--red)' : ''" /> <small class="muted">{{ itemOf(l.item).uom }}</small></td>
        <td><input v-model="l.lot" :disabled="!itemOf(l.item).lot" class="mono" style="width:130px" /></td>
        <td><input v-if="itemOf(l.item).exp" type="date" v-model="l.exp" /><span v-else class="muted">–</span></td>
        <td><select v-model="l.bin"><option v-for="b in rcvBins(l.item)" :key="b.code">{{ b.code }}</option></select></td>
        <td><button class="btn sm danger" @click="form.lines.splice(i, 1)">×</button></td>
      </tr></tbody>
    </table>
    <button v-if="!form.po" class="btn sm" style="margin-top:10px" @click="addLine">+ Baris</button>
    <template #foot><button class="btn" @click="open = false">Batal</button><button class="btn primary" @click="submit">Posting penerimaan</button></template>
  </Modal>

  <Modal v-if="detail" :title="detail.no" @close="detail = null">
    <p class="muted" style="margin-top:0">{{ detail.supplier }} · {{ detail.sj }} · PO {{ detail.po }} · {{ detail.user }}</p>
    <table class="t"><thead><tr><th>Item</th><th>Lot</th><th>Lokasi</th><th class="num">Qty</th></tr></thead>
      <tbody><tr v-for="(l, i) in detail.lines" :key="i"><td>{{ itemOf(l.item).name }}</td><td class="mono">{{ l.lot }}</td><td class="mono">{{ l.bin }}</td><td class="num">{{ fmt(l.qty) }}</td></tr></tbody></table>
  </Modal>
</template>
