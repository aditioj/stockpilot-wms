<script setup>
import { ref, computed } from 'vue'
import { state, fmt, itemOf, toast, can } from '../store'
import Modal from '../components/Modal.vue'
const wh = ref('WH-RM'), sel = ref(null), add = ref(null)
const whBins = computed(() => state.bins.filter((b) => b.wh === wh.value))
const zones = computed(() => [...new Set(whBins.value.map((b) => b.zone))])
// kapasitas lokasi dihitung dalam slot palet (1 lot = 1 slot)
const lotsIn = (b) => state.stock.filter((s) => s.bin === b).length
const qtyIn = lotsIn
const fill = (b) => Math.min(1, lotsIn(b.code) / b.capacity)
const color = (f) => f === 0 ? 'e0' : f <= .25 ? 'lo' : f < 1 ? 'md' : 'hi'
const content = computed(() => sel.value ? state.stock.filter((s) => s.bin === sel.value.code) : [])
const sum = (w) => { const bs = state.bins.filter((b) => b.wh === w); const used = bs.filter((b) => qtyIn(b.code) > 0).length; return { bins: bs.length, used, sku: new Set(state.stock.filter((s) => s.wh === w).map((s) => s.item)).size } }
function addBin() {
  const f = add.value
  if (!f.code) return toast('Kode lokasi wajib', 'err')
  if (state.bins.some((b) => b.code === f.code)) return toast('Kode sudah ada', 'err')
  state.bins.push({ code: f.code.toUpperCase(), wh: wh.value, zone: f.zone.toUpperCase() || 'A', capacity: +f.capacity || 4 })
  add.value = null; toast('Lokasi ditambahkan')
}
</script>
<template>
  <div class="page-head">
    <div><h1>Warehouse</h1><p>Gudang, zona, dan lokasi rak (bin) beserta tingkat isinya.</p></div>
    <button v-if="can('warehouse')" class="btn primary" @click="add = { code: '', zone: '', capacity: 4 }">+ Lokasi</button>
  </div>
  <div class="grid g3" style="margin-bottom:16px">
    <div v-for="w in state.warehouses" :key="w.code" class="card whc" :class="{ on: wh === w.code }" @click="wh = w.code; sel = null">
      <div class="row"><b>{{ w.name }}</b><span class="spacer" /><span class="badge b-gray mono">{{ w.code }}</span></div>
      <div class="muted" style="margin:4px 0 12px">{{ w.type }} · {{ w.address }}</div>
      <div class="row"><span>{{ sum(w.code).used }}/{{ sum(w.code).bins }} lokasi terisi</span><span class="spacer" /><span class="muted">{{ sum(w.code).sku }} SKU</span></div>
      <div class="bar" style="margin-top:8px"><i :style="{ width: (sum(w.code).used / sum(w.code).bins) * 100 + '%' }" /></div>
    </div>
  </div>
  <div class="grid" style="grid-template-columns: 1fr 340px">
    <div class="card">
      <div class="card-h"><h2>Denah lokasi</h2><div class="lgd"><span><i class="e0" />Kosong</span><span><i class="lo" />1 slot</span><span><i class="md" />2–3 slot</span><span><i class="hi" />Penuh</span></div></div>
      <div class="card-b">
        <div v-for="z in zones" :key="z" class="zone">
          <div class="zl">{{ z === 'R' ? 'Area terima' : z === 'S' ? 'Area kirim' : 'Zona ' + z }}</div>
          <div class="bins">
            <button v-for="b in whBins.filter((x) => x.zone === z)" :key="b.code" class="bin" :class="[color(fill(b)), { sel: sel?.code === b.code }]" @click="sel = b">
              <b class="mono">{{ b.code }}</b><small>{{ lotsIn(b.code) }}/{{ b.capacity }} slot</small>
            </button>
          </div>
        </div>
      </div>
    </div>
    <div class="card">
      <div class="card-h"><h2>{{ sel ? sel.code : 'Pilih lokasi' }}</h2><small v-if="sel" class="muted">{{ lotsIn(sel.code) }} dari {{ sel.capacity }} slot palet</small></div>
      <div v-if="!sel" class="empty">Klik lokasi di denah</div>
      <table v-else class="t"><thead><tr><th>Item</th><th>Lot</th><th class="num">Qty</th></tr></thead>
        <tbody><tr v-for="s in content" :key="s.item + s.lot"><td>{{ itemOf(s.item).name }}<br><small class="mono muted">{{ s.item }}</small></td><td class="mono">{{ s.lot }}</td><td class="num">{{ fmt(s.qty) }}</td></tr>
        <tr v-if="!content.length"><td colspan="3" class="empty">Kosong</td></tr></tbody></table>
    </div>
  </div>
  <Modal v-if="add" title="Tambah lokasi" @close="add = null">
    <div class="grid g3"><div class="field"><label>Kode</label><input v-model="add.code" placeholder="RM-D01" /></div><div class="field"><label>Zona</label><input v-model="add.zone" placeholder="D" /></div><div class="field"><label>Kapasitas (slot palet)</label><input type="number" v-model="add.capacity" /></div></div>
    <template #foot><button class="btn" @click="add = null">Batal</button><button class="btn primary" @click="addBin">Simpan</button></template>
  </Modal>
</template>
<style scoped>
.whc { padding: 16px; cursor: pointer; } .whc.on { border-color: var(--text); background: var(--surface-2); }
.zone { margin-bottom: 18px; } .zl { font-size: 12px; color: var(--muted); font-weight: 600; margin-bottom: 8px; }
.bins { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 8px; }
@media (max-width: 1200px) { .bins { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
.bin { border: 1px solid var(--border); border-radius: 8px; padding: 10px 8px; text-align: left; cursor: pointer; font: inherit; display: flex; flex-direction: column; gap: 2px; }
.bin small { font-size: 11px; opacity: .8; }
.bin.sel { outline: 2px solid var(--text); }
.e0 { background: var(--surface-2); color: var(--muted); } .lo { background: #dcecf0; } .md { background: #9cc8d3; } .hi { background: var(--chart-1); color: #fff; border-color: var(--chart-1); }
.lgd { display: flex; gap: 10px; font-size: 12px; color: var(--muted); } .lgd i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 4px; vertical-align: -1px; border: 1px solid var(--border); }
</style>
