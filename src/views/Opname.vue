<script setup>
import { ref, computed } from 'vue'
import { state, fmt, fmtTime, itemOf, whOf, binOf, createOpname, postOpname, toast, can } from '../store'
import Modal from '../components/Modal.vue'
import Status from '../components/Status.vue'
const open = ref(false), form = ref({ wh: 'WH-RM', zone: '', note: '' }), cur = ref(null), onlyDiff = ref(false)
const zones = computed(() => [...new Set(state.bins.filter((b) => b.wh === form.value.wh && !b.staging).map((b) => b.zone))])
function create() { cur.value = createOpname(form.value); open.value = false; toast(`${cur.value.no} dibuat, ${cur.value.rows.length} baris siap dihitung`) }
const stat = (o) => {
  const c = o.rows.filter((r) => r.count != null)
  const d = c.filter((r) => r.count !== r.system)
  const val = c.reduce((a, r) => a + (r.count - r.system) * itemOf(r.item).price, 0)
  return { total: o.rows.length, counted: c.length, diff: d.length, acc: c.length ? ((c.length - d.length) / c.length) * 100 : 0, val }
}
const rows = computed(() => cur.value ? cur.value.rows.filter((r) => !onlyDiff.value || (r.count != null && r.count !== r.system)) : [])
function fillDemo() { cur.value.rows.forEach((r, i) => { r.count = i % 7 === 3 ? Math.max(0, r.system - 10) : i % 11 === 5 ? r.system + 5 : r.system }) }
function post() {
  const s = stat(cur.value)
  if (s.counted < s.total && !confirm(`${s.total - s.counted} baris belum dihitung dan akan diabaikan. Lanjut posting?`)) return
  postOpname(cur.value); toast(`${cur.value.no} diposting, ${s.diff} adjustment dibuat`)
}
const rp = (n) => (n < 0 ? '-' : '') + 'Rp ' + fmt(Math.abs(Math.round(n)))
</script>
<template>
  <template v-if="!cur">
    <div class="page-head">
      <div><h1>Stock Opname</h1><p>Hitung fisik per gudang/zona, bandingkan dengan sistem, posting selisih.</p></div>
      <button class="btn primary" @click="open = true">+ Sesi opname</button>
    </div>
    <div class="card">
      <table class="t"><thead><tr><th>No.</th><th>Tanggal</th><th>Gudang</th><th>Zona</th><th>Progres</th><th class="num">Selisih</th><th class="num">Akurasi</th><th class="num">Nilai selisih</th><th>Status</th></tr></thead>
        <tbody><tr v-for="o in state.opnames" :key="o.no" class="click" @click="cur = o">
          <td class="mono">{{ o.no }}</td><td class="muted">{{ fmtTime(o.date) }}</td><td>{{ whOf(o.wh).name }}</td><td>{{ o.zone }}</td>
          <td style="width:140px"><div class="bar"><i :style="{ width: (stat(o).counted / stat(o).total) * 100 + '%' }" /></div><small class="muted">{{ stat(o).counted }}/{{ stat(o).total }}</small></td>
          <td class="num">{{ stat(o).diff }}</td><td class="num">{{ stat(o).acc.toFixed(1) }}%</td><td class="num" :class="{ neg: stat(o).val < 0 }">{{ rp(stat(o).val) }}</td><td><Status :s="o.status" /></td>
        </tr></tbody></table>
    </div>
  </template>

  <template v-else>
    <div class="page-head">
      <div><button class="btn sm" @click="cur = null">← Daftar sesi</button><h1 style="margin-top:10px">{{ cur.no }}</h1><p>{{ whOf(cur.wh).name }} · zona {{ cur.zone }} · {{ cur.user }}</p></div>
      <div class="toolbar">
        <label class="row muted"><input type="checkbox" v-model="onlyDiff" style="height:auto" /> Hanya selisih</label>
        <template v-if="cur.status === 'Hitung'">
          <button class="btn" @click="fillDemo">Isi contoh hasil hitung</button>
          <button class="btn primary" :disabled="!can('opname.post')" :title="can('opname.post') ? '' : 'Butuh izin posting'" @click="post">Posting selisih</button>
        </template>
        <Status v-else :s="cur.status" />
      </div>
    </div>
    <div class="grid g4" style="margin-bottom:16px">
      <div class="card kpi"><div class="l">Dihitung</div><div class="v">{{ stat(cur).counted }}/{{ stat(cur).total }}</div></div>
      <div class="card kpi"><div class="l">Baris selisih</div><div class="v" :class="{ neg: stat(cur).diff }">{{ stat(cur).diff }}</div></div>
      <div class="card kpi"><div class="l">Akurasi</div><div class="v">{{ stat(cur).acc.toFixed(1) }}%</div></div>
      <div class="card kpi"><div class="l">Nilai selisih</div><div class="v" :class="{ neg: stat(cur).val < 0 }">{{ rp(stat(cur).val) }}</div></div>
    </div>
    <div class="card scroll">
      <table class="t"><thead><tr><th>Lokasi</th><th>Item</th><th>Lot</th><th class="num">Sistem</th><th class="num">Fisik</th><th class="num">Selisih</th></tr></thead>
        <tbody><tr v-for="(r, i) in rows" :key="i">
          <td class="mono">{{ r.bin }}</td><td>{{ itemOf(r.item).name }} <small class="mono muted">{{ r.item }}</small></td><td class="mono">{{ r.lot }}</td>
          <td class="num muted">{{ fmt(r.system) }}</td>
          <td class="num"><input v-if="cur.status === 'Hitung'" type="number" v-model.number="r.count" style="width:100px; text-align:right" /><span v-else>{{ r.count ?? '–' }}</span></td>
          <td class="num"><b v-if="r.count != null" :class="r.count - r.system > 0 ? 'pos' : r.count - r.system < 0 ? 'neg' : 'muted'">{{ r.count - r.system > 0 ? '+' : '' }}{{ fmt(r.count - r.system) }}</b></td>
        </tr></tbody></table>
    </div>
  </template>

  <Modal v-if="open" title="Sesi opname baru" @close="open = false">
    <div class="grid g2">
      <div class="field"><label>Gudang</label><select v-model="form.wh"><option v-for="w in state.warehouses" :key="w.code" :value="w.code">{{ w.name }}</option></select></div>
      <div class="field"><label>Zona</label><select v-model="form.zone"><option value="">Semua zona</option><option v-for="z in zones" :key="z" :value="z">Zona {{ z }}</option></select></div>
    </div>
    <div class="field" style="margin-top:12px"><label>Catatan</label><input v-model="form.note" placeholder="mis. opname akhir bulan" /></div>
    <p class="muted" style="margin-bottom:0">Saldo sistem di-snapshot saat sesi dibuat. Hitung bisa lewat PDA atau input manual.</p>
    <template #foot><button class="btn" @click="open = false">Batal</button><button class="btn primary" @click="create">Buat sesi</button></template>
  </Modal>
</template>
