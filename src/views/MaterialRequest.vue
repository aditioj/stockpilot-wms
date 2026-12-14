<script setup>
import { ref, computed } from 'vue'
import { state, fmt, fmtTime, fmtDate, itemOf, onHand, createMR, approveMR, issueMR, toast, can, TODAY, dayStr, addDays } from '../store'
import Modal from '../components/Modal.vue'
import Status from '../components/Status.vue'
const tab = ref('Semua'), open = ref(false), form = ref(null), detail = ref(null), reason = ref('')
const tabs = ['Semua', 'Menunggu Approval', 'Disetujui', 'Selesai', 'Ditolak']
const rows = computed(() => state.mrs.filter((m) => tab.value === 'Semua' || m.status === tab.value))
function start() { form.value = { dept: state.departments[0], need: dayStr(addDays(TODAY, 1)), note: '', lines: [{ item: state.items[0].code, qty: 0 }] }; open.value = true }
function submit() {
  const lines = form.value.lines.filter((l) => +l.qty > 0).map((l) => ({ item: l.item, qty: +l.qty }))
  if (!lines.length) return toast('Isi minimal satu item', 'err')
  const no = createMR({ ...form.value, lines }); open.value = false; toast(`${no} dikirim untuk approval`)
}
function act(fn) { try { fn() } catch (e) { toast(e.message, 'err') } }
const steps = ['Dibuat', 'Approval', 'Disiapkan gudang', 'Selesai']
const stepIdx = (m) => m.status === 'Menunggu Approval' ? 1 : m.status === 'Disetujui' ? 2 : m.status === 'Selesai' ? 4 : 1
</script>
<template>
  <div class="page-head">
    <div><h1>Material Request</h1><p>Permintaan material dari departemen → approval → dikeluarkan gudang.</p></div>
    <button class="btn primary" v-if="can('mr.create')" @click="start">+ Buat permintaan</button>
  </div>
  <div class="tabs"><button v-for="t in tabs" :key="t" :class="{ on: tab === t }" @click="tab = t">{{ t }} <span class="muted">{{ t === 'Semua' ? state.mrs.length : state.mrs.filter((m) => m.status === t).length }}</span></button></div>
  <div class="card">
    <table class="t"><thead><tr><th>No. MR</th><th>Dibuat</th><th>Departemen</th><th>Peminta</th><th>Dibutuhkan</th><th>Item</th><th>Status</th><th></th></tr></thead>
      <tbody><tr v-for="m in rows" :key="m.no" class="click" @click="detail = m">
        <td class="mono">{{ m.no }}</td><td class="muted">{{ fmtTime(m.date) }}</td><td>{{ m.dept }}</td><td class="muted">{{ m.requester }}</td><td>{{ fmtDate(m.need) }}</td>
        <td class="muted">{{ m.lines.map((l) => `${itemOf(l.item).name} (${fmt(l.qty)})`).join(', ') }}</td><td><Status :s="m.status" /></td>
        <td class="num" @click.stop>
          <template v-if="m.status === 'Menunggu Approval' && can('mr.approve')"><button class="btn sm primary" @click="act(() => { approveMR(m, true); toast(m.no + ' disetujui') })">Setujui</button></template>
          <button v-if="m.status === 'Disetujui' && can('gi')" class="btn sm primary" @click="act(() => toast(issueMR(m) + ' dibuat (FIFO otomatis)'))">Keluarkan</button>
        </td>
      </tr><tr v-if="!rows.length"><td colspan="8" class="empty">Kosong</td></tr></tbody></table>
  </div>

  <Modal v-if="open" title="Material Request baru" @close="open = false">
    <div class="grid g2" style="margin-bottom:14px">
      <div class="field"><label>Departemen</label><select v-model="form.dept"><option v-for="d in state.departments" :key="d">{{ d }}</option></select></div>
      <div class="field"><label>Tanggal dibutuhkan</label><input type="date" v-model="form.need" /></div>
    </div>
    <div v-for="(l, i) in form.lines" :key="i" class="row" style="margin-bottom:8px">
      <select v-model="l.item" style="flex:1"><option v-for="it in state.items" :key="it.code" :value="it.code">{{ it.code }} · {{ it.name }}</option></select>
      <input type="number" v-model="l.qty" style="width:100px; text-align:right" /><span class="muted" style="width:40px">{{ itemOf(l.item).uom }}</span>
      <small class="muted" style="width:90px">stok {{ fmt(onHand(l.item)) }}</small>
      <button class="btn sm danger" @click="form.lines.splice(i, 1)">×</button>
    </div>
    <button class="btn sm" @click="form.lines.push({ item: state.items[0].code, qty: 0 })">+ Item</button>
    <div class="field" style="margin-top:14px"><label>Keterangan</label><textarea v-model="form.note" rows="2" /></div>
    <template #foot><button class="btn" @click="open = false">Batal</button><button class="btn primary" @click="submit">Kirim</button></template>
  </Modal>

  <Modal v-if="detail" :title="detail.no" @close="detail = null">
    <div class="steps"><div v-for="(s, i) in steps" :key="s" class="st" :class="{ done: i < stepIdx(detail), rej: detail.status === 'Ditolak' && i === 1 }"><i>{{ i + 1 }}</i>{{ s }}</div></div>
    <table class="t" style="margin:16px 0"><thead><tr><th>Item</th><th class="num">Diminta</th><th class="num">Dikeluarkan</th><th class="num">Stok saat ini</th></tr></thead>
      <tbody><tr v-for="l in detail.lines" :key="l.item"><td>{{ itemOf(l.item).name }}</td><td class="num">{{ fmt(l.qty) }}</td><td class="num">{{ fmt(l.issued) }}</td><td class="num" :class="{ neg: onHand(l.item) < l.qty - l.issued }">{{ fmt(onHand(l.item)) }}</td></tr></tbody></table>
    <h3>Riwayat</h3>
    <div v-for="(g, i) in detail.log" :key="i" class="lg"><span class="muted">{{ fmtTime(g.ts) }}</span> <b>{{ g.by }}</b>, {{ g.act }}</div>
    <template #foot v-if="detail.status === 'Menunggu Approval' && can('mr.approve')">
      <input v-model="reason" placeholder="Alasan tolak" style="flex:1" />
      <button class="btn danger" @click="approveMR(detail, false, reason); detail = null">Tolak</button>
      <button class="btn primary" @click="approveMR(detail, true); detail = null">Setujui</button>
    </template>
  </Modal>
</template>
<style scoped>
.steps { display: flex; gap: 8px; }
.st { flex: 1; display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: var(--muted); padding: 8px; border-radius: 8px; background: var(--surface-2); }
.st i { font-style: normal; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; background: var(--gray-soft); font-size: 11px; font-weight: 600; }
.st.done { color: var(--brand); } .st.done i { background: var(--brand); color: #fff; }
.st.rej { color: var(--red); } .st.rej i { background: var(--red); color: #fff; }
.lg { padding: 4px 0; font-size: 13px; }
</style>
