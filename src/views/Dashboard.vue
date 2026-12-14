<script setup>
// Pertanyaan layar: "Apa yang harus dikerjakan gudang hari ini, dan stok apa yang kritis?"
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { state, fmt, fmtTime, fmtDate, itemOf, whOf, onHand, can, TODAY, dayStr, addDays, LEDGER_TYPES } from '../store'
const router = useRouter()
const today = dayStr(TODAY)

const value = computed(() => state.stock.reduce((a, s) => a + s.qty * itemOf(s.item).price, 0))
const low = computed(() => state.items.map((i) => ({ ...i, oh: onHand(i.code) })).filter((i) => i.oh < i.min).sort((a, b) => a.oh / a.min - b.oh / b.min))
const expSoon = computed(() => state.stock.filter((s) => s.exp && s.exp <= dayStr(addDays(TODAY, 90))))
const lastSto = computed(() => state.opnames.find((o) => o.status === 'Diposting'))
const acc = (o) => { const c = o.rows.filter((r) => r.count != null); return c.length ? ((c.length - c.filter((r) => r.count !== r.system).length) / c.length) * 100 : null }

// antrian kerja: satu baris = satu hal yang harus dikerjakan, dengan aksinya
const queue = computed(() => {
  const q = []
  for (const p of state.pos.filter((x) => x.status !== 'Selesai' && x.eta <= today)) {
    const late = Math.round((TODAY - new Date(p.eta)) / 864e5)
    q.push({ kind: 'Terima PO', ref: p.no, what: `${p.supplier} · ${p.lines.length} item`, when: late > 0 ? `Terlambat ${late} hari` : 'Jatuh tempo hari ini', urgent: late > 0, act: 'Terima', to: '/receiving', ok: can('gr') })
  }
  for (const m of state.mrs.filter((x) => x.status === 'Disetujui')) q.push({ kind: 'Siapkan MR', ref: m.no, what: `${m.dept} · ${m.lines.length} item`, when: `Dibutuhkan ${fmtDate(m.need)}`, urgent: m.need <= today, act: 'Keluarkan', to: '/mr', ok: can('gi') })
  for (const m of state.mrs.filter((x) => x.status === 'Menunggu Approval')) q.push({ kind: 'Approval MR', ref: m.no, what: `${m.dept} · ${m.lines.map((l) => itemOf(l.item).name).join(', ')}`, when: `Dibutuhkan ${fmtDate(m.need)}`, urgent: false, act: 'Tinjau', to: '/mr', ok: can('mr.approve') })
  for (const t of state.transfers.filter((x) => x.status === 'In Transit')) q.push({ kind: 'Terima transfer', ref: t.no, what: `${t.from} → ${t.to} · ${fmt(t.lines.reduce((a, l) => a + l.qty, 0))} pcs`, when: `Dikirim ${fmtTime(t.date)}`, urgent: false, act: 'Terima', to: '/transfer', ok: can('transfer') })
  for (const o of state.opnames.filter((x) => x.status === 'Hitung')) q.push({ kind: 'Opname', ref: o.no, what: `${whOf(o.wh).name} · ${o.rows.filter((r) => r.count == null).length} baris belum dihitung`, when: fmtTime(o.date), urgent: false, act: 'Lanjutkan', to: '/opname', ok: can('opname') })
  return q.sort((a, b) => b.urgent - a.urgent)
})
const urgentCount = computed(() => queue.value.filter((q) => q.urgent).length)

const days = computed(() => {
  const out = []
  for (let d = 13; d >= 0; d--) {
    const k = dayStr(addDays(TODAY, -d))
    const rows = state.ledger.filter((l) => l.ts.slice(0, 10) === k)
    out.push({ k, in: rows.filter((l) => l.type === 'GR').length, out: rows.filter((l) => l.type === 'GI').length, sun: new Date(k).getDay() === 0 })
  }
  return out
})
const yMax = computed(() => { const m = Math.max(...days.value.map((d) => Math.max(d.in, d.out))); return Math.max(4, Math.ceil(m / 2) * 2) })
const ticks = computed(() => [yMax.value, yMax.value / 2, 0])
const sum14 = computed(() => days.value.reduce((a, d) => ({ in: a.in + d.in, out: a.out + d.out }), { in: 0, out: 0 }))

const util = computed(() => state.warehouses.map((w) => {
  const bs = state.bins.filter((b) => b.wh === w.code && !b.staging)
  const used = bs.filter((b) => state.stock.some((s) => s.bin === b.code)).length
  return { ...w, bins: bs.length, used }
}))
const recent = computed(() => state.ledger.filter((l) => l.type !== 'SALDO').slice(0, 6))
const rupiah = (n) => 'Rp ' + (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt'
const finding = computed(() => {
  const p = []
  if (urgentCount.value) p.push(`${urgentCount.value} pekerjaan terlambat`)
  if (low.value.length) p.push(`${low.value.length} SKU di bawah minimum`)
  if (expSoon.value.length) p.push(`${expSoon.value.length} lot kedaluwarsa ≤ 90 hari`)
  return p.length ? p.join(', ') + '.' : 'Tidak ada pekerjaan terlambat.'
})
</script>

<template>
  <div class="head">
    <div>
      <h1>Ringkasan gudang</h1>
      <p class="find">{{ finding }} <span class="muted">Data per {{ fmtTime(new Date().toISOString()) }}</span></p>
    </div>
    <div class="toolbar">
      <button v-if="can('gi')" class="btn" @click="router.push('/issuing')">Keluarkan barang</button>
      <button v-if="can('gr')" class="btn primary" @click="router.push('/receiving')">Terima barang</button>
    </div>
  </div>

  <div class="card kpis">
    <div><span>Nilai persediaan</span><b>{{ rupiah(value) }}</b><small>{{ state.items.length }} SKU · {{ state.stock.length }} lot</small></div>
    <div class="click" @click="router.push('/inventory?low=1')"><span>Di bawah stok minimum</span><b :class="{ neg: low.length }">{{ low.length }} <small>SKU</small></b><small>{{ low.length ? low[0].name : 'Semua aman' }}</small></div>
    <div><span>Lot kedaluwarsa ≤ 90 hari</span><b :class="{ warn: expSoon.length }">{{ expSoon.length }} <small>lot</small></b><small>{{ expSoon.length ? [...new Set(expSoon.map((s) => s.item))].join(', ') : '–' }}</small></div>
    <div class="click" @click="router.push('/opname')"><span>Akurasi opname terakhir</span><b>{{ lastSto ? acc(lastSto).toFixed(1) + '%' : '–' }}</b><small>{{ lastSto ? `${lastSto.no} · ${whOf(lastSto.wh).name}` : 'Belum ada opname' }}</small></div>
  </div>

  <div class="g12">
    <section class="card s7">
      <div class="card-h"><h2>Pekerjaan hari ini <span class="muted n">{{ queue.length }}</span></h2></div>
      <table class="t q">
        <colgroup><col style="width:132px"><col><col style="width:168px"><col style="width:112px"></colgroup>
        <tbody>
          <tr v-for="q in queue.slice(0, 7)" :key="q.ref">
            <td class="kc"><b class="k">{{ q.kind }}</b></td>
            <td><span class="mono">{{ q.ref }}</span><div class="muted sub">{{ q.what }}</div><div class="sub m-only" :class="q.urgent ? 'neg' : 'muted'">{{ q.kind }} · {{ q.when }}</div></td>
            <td class="wc" :class="q.urgent ? 'neg' : 'muted'">{{ q.when }}</td>
            <td class="num"><button class="btn sm" :disabled="!q.ok" @click="router.push(q.to)">{{ q.act }}</button></td>
          </tr>
          <tr v-if="!queue.length"><td class="empty">Tidak ada pekerjaan tertunda.</td></tr>
        </tbody>
      </table>
    </section>
    <div class="s5 stack">
    <section class="card">
      <div class="card-h"><h2>Stok di bawah minimum</h2><router-link to="/inventory?low=1" class="muted">Lihat semua</router-link></div>
      <table class="t"><thead><tr><th>Item</th><th class="num">On hand</th><th class="num">Min</th></tr></thead>
        <tbody>
          <tr v-for="i in low.slice(0, 5)" :key="i.code"><td>{{ i.name }}<div class="mono muted sub">{{ i.code }}</div></td><td class="num neg">{{ fmt(i.oh) }} <small class="muted">{{ i.uom }}</small></td><td class="num muted">{{ fmt(i.min) }}</td></tr>
          <tr v-if="!low.length"><td colspan="3" class="empty">Semua item di atas stok minimum.</td></tr>
        </tbody>
      </table>
    </section>

    <section class="card">
      <div class="card-h"><h2>Lokasi terisi</h2><router-link to="/warehouse" class="muted">Denah</router-link></div>
      <div class="card-b util">
        <div v-for="w in util" :key="w.code">
          <div class="row"><span>{{ w.name }}</span><span class="spacer" /><span>{{ w.used }} <small class="muted">/ {{ w.bins }}</small></span></div>
          <div class="slots"><i v-for="n in w.bins" :key="n" :class="{ on: n <= w.used }" /></div>
        </div>
      </div>
    </section>

    </div>

    <section class="card s12">
      <div class="card-h"><h2>Baris transaksi per hari</h2>
        <div class="lg"><span><i class="sw in" />Penerimaan {{ sum14.in }}</span><span><i class="sw out" />Pengeluaran {{ sum14.out }}</span><span class="muted">14 hari</span></div>
      </div>
      <div class="card-b">
        <div class="chart">
          <div class="yax"><span v-for="t in ticks" :key="t">{{ t }}</span></div>
          <div class="plot">
            <i v-for="t in ticks" :key="t" class="grid" :style="{ bottom: (t / yMax) * 100 + '%' }" />
            <div v-for="d in days" :key="d.k" class="col" :title="`${fmtDate(d.k)}: ${d.in} penerimaan, ${d.out} pengeluaran`">
              <div class="bars"><i class="in" :style="{ height: (d.in / yMax) * 100 + '%' }" /><i class="out" :style="{ height: (d.out / yMax) * 100 + '%' }" /></div>
              <small :class="{ today: d.k === today }">{{ d.sun ? 'Min' : d.k.slice(8) }}</small>
            </div>
          </div>
        </div>
      </div>
    </section>
    <section class="card s12">
      <div class="card-h"><h2>Pergerakan terakhir</h2><router-link to="/movements" class="muted">Semua pergerakan</router-link></div>
      <table class="t"><thead><tr><th>Waktu</th><th>Tipe</th><th>Referensi</th><th>Item</th><th>Lokasi</th><th>Lot</th><th>Oleh</th><th class="num">Qty</th></tr></thead>
        <tbody><tr v-for="l in recent" :key="l.id"><td class="muted">{{ fmtTime(l.ts) }}</td><td><span class="badge" :class="'b-' + LEDGER_TYPES[l.type].cls">{{ LEDGER_TYPES[l.type].label }}</span></td><td class="mono">{{ l.ref }}</td><td>{{ itemOf(l.item).name }}</td><td class="mono">{{ l.bin }}</td><td class="mono">{{ l.lot }}</td><td class="muted">{{ l.user }}</td><td class="num" :class="l.qty > 0 ? 'pos' : 'neg'">{{ l.qty > 0 ? '+' : '−' }}{{ fmt(Math.abs(l.qty)) }}</td></tr></tbody></table>
    </section>
  </div>
</template>

<style scoped>
.head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 20px; flex-wrap: wrap; }
.find { margin: 6px 0 0; font-size: 14px; } .find .muted { margin-left: 6px; font-size: 13px; }
.kpis { display: grid; grid-template-columns: repeat(4, 1fr); margin-bottom: 16px; }
.kpis > div { padding: 16px 20px; display: flex; flex-direction: column; gap: 4px; border-left: 1px solid var(--border); min-width: 0; }
.kpis > div:first-child { border-left: 0; }
.kpis span { font-size: 13px; color: var(--muted); }
.kpis b { font-size: 28px; font-weight: 400; letter-spacing: -.01em; } .kpis b small { font-size: 14px; color: var(--muted); }
.kpis > div > small { font-size: 12.5px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.kpis .warn { color: var(--amber); }
.click { cursor: pointer; } .click:hover { background: var(--surface-2); }
.g12 { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 16px; align-items: start; }
.s7 { grid-column: span 7; } .s5 { grid-column: span 5; } .s8 { grid-column: span 8; } .s4 { grid-column: span 4; } .s12 { grid-column: span 12; }
.n { font-weight: 400; margin-left: 4px; }
.k { font-weight: 500; font-size: 13.5px; }
.sub { font-size: 12.5px; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.q { table-layout: fixed; } .q td { overflow: hidden; } .wc { white-space: nowrap; text-overflow: ellipsis; }
.m-only { display: none; }
.stack { display: flex; flex-direction: column; gap: 16px; }
.lg { display: flex; gap: 14px; font-size: 12.5px; }
.sw { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 6px; vertical-align: -1px; }
.in { background: var(--chart-1); } .out { background: var(--chart-2); }
.chart { display: flex; gap: 8px; height: 150px; }
.yax { display: flex; flex-direction: column; justify-content: space-between; font-size: 11.5px; color: var(--muted); padding-bottom: 20px; margin-top: -6px; text-align: right; width: 18px; }
.plot { flex: 1; display: flex; gap: 6px; position: relative; padding-bottom: 20px; }
.grid { position: absolute; left: 0; right: 0; border-top: 1px solid var(--rule); margin-bottom: 20px; }
.col { flex: 1; display: flex; flex-direction: column; align-items: center; position: relative; }
.bars { flex: 1; width: 100%; display: flex; gap: 2px; align-items: flex-end; justify-content: center; }
.bars i { width: 38%; max-width: 12px; border-radius: 2px 2px 0 0; }
.col small { position: absolute; bottom: -20px; font-size: 11.5px; color: var(--muted); }
.col small.today { color: var(--text); font-weight: 600; }
.util { display: flex; flex-direction: column; gap: 16px; } .util .row { font-size: 13.5px; margin-bottom: 8px; }
.slots { display: grid; grid-template-columns: repeat(24, 1fr); gap: 3px; }
.slots i { height: 14px; border-radius: 2px; background: var(--gray-soft); } .slots i.on { background: var(--chart-1); }
@media (max-width: 1100px) { .s7, .s5 { grid-column: span 12; } .kpis { grid-template-columns: 1fr 1fr; } .kpis > div:nth-child(3) { border-left: 0; } }
@media (max-width: 560px) { .q { table-layout: auto; } .q td { max-width: 230px; } .q col:first-child, .q col:nth-child(3), .q .kc, .q .wc { display: none; } .q col:first-child { width: 0; } .m-only { display: block; } .q col:last-child { width: 104px; } .kpis { grid-template-columns: 1fr 1fr; } .kpis b { font-size: 22px; } .lg span.muted { display: none; } .s12 .t th:nth-child(n+5), .s12 .t td:nth-child(n+5):not(:last-child) { display: none; } }
</style>
