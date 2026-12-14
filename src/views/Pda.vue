<script setup>
// PDA: layout HP. Input scan = keyboard wedge (scanner fisik kirim teks + Enter) atau chip "simulasi scan" saat demo.
import { ref, computed, nextTick, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import Check from '../components/Check.vue'
import PdaFrame from '../components/PdaFrame.vue'
import { state, fmt, itemOf, binOf, whOf, fifoLots, onHand, currentUser, postGR, postGI, createTransfer, toast, TODAY, dayStr } from '../store'

const router = useRouter()
const embed = !!useRoute().query.embed
const narrow = window.innerWidth <= 760
const screen = ref('home')
const scanInput = ref(''), scanEl = ref(null)
const msg = ref(null) // { text, kind }
const ctx = ref({})

const MENU = [
  { id: 'gr', name: 'Terima', sub: 'Goods receiving dari PO', d: 'M12 3v12m0 0l-4-4m4 4l4-4M4 17v3h16v-3' },
  { id: 'pick', name: 'Ambil', sub: 'Picking Material Request', d: 'M12 15V3m0 0L8 7m4-4l4 4M4 17v3h16v-3' },
  { id: 'move', name: 'Pindah', sub: 'Transfer lokasi', d: 'M4 7h13l-3-3m3 13H4l3 3' },
  { id: 'count', name: 'Opname', sub: 'Hitung fisik', d: 'M9 11l3 3 8-8M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V5a2 2 0 012-2h9' },
  { id: 'check', name: 'Cek stok', sub: 'Scan item / lokasi', d: 'M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z' },
]
const TITLES = { home: 'Menu', gr: 'Terima barang', pick: 'Ambil material', move: 'Pindah lokasi', count: 'Stock opname', check: 'Cek stok' }

function go(s) { screen.value = s; ctx.value = {}; msg.value = null; focus() }
function back() {
  if (ctx.value.sel && screen.value !== 'check') { ctx.value = {}; msg.value = null; return }
  go('home')
}
const say = (text, kind = 'ok') => { msg.value = { text, kind }; if (kind === 'err' && navigator.vibrate) navigator.vibrate(200) }
const focus = () => nextTick(() => scanEl.value?.focus())

function parse(raw) {
  const p = raw.trim().split('|')
  if (p[0] === 'BIN' && binOf(p[1])) return { t: 'bin', bin: p[1] }
  if (p[0] === 'ITM' && itemOf(p[1])) return { t: 'item', item: p[1], lot: p[2] || '-', qty: +p[3] || 0 }
  if (binOf(raw.trim().toUpperCase())) return { t: 'bin', bin: raw.trim().toUpperCase() }
  if (itemOf(raw.trim().toUpperCase())) return { t: 'item', item: raw.trim().toUpperCase(), lot: '-', qty: 0 }
  return null
}
function onScan(raw) {
  const v = raw ?? scanInput.value
  scanInput.value = ''
  if (!v) return
  const s = parse(v)
  if (!s) return say(`Kode tidak dikenal: ${v}`, 'err')
  handlers[screen.value]?.(s)
  focus()
}

// ---------------- Terima (GR) ----------------
const openPOs = computed(() => state.pos.filter((p) => p.status !== 'Selesai'))
function grStart(po) { ctx.value = { sel: po, step: 'bin', bin: null, lines: [], cur: null }; say('Scan label lokasi simpan'); focus() }
function grPickLine(l) { if (!ctx.value.bin) return say('Scan lokasi dulu', 'err'); ctx.value.cur = { item: l.item, qty: l.qty - l.received - grAdded(l.item), lot: itemOf(l.item).lot ? `L${dayStr(TODAY).replaceAll('-', '').slice(2)}-${String(60 + ctx.value.lines.length).padStart(2, '0')}` : '-' } }
const grAdded = (item) => ctx.value.lines?.filter((x) => x.item === item).reduce((a, x) => a + x.qty, 0) || 0
function grAdd() {
  const c = ctx.value.cur, po = ctx.value.sel, pl = po.lines.find((l) => l.item === c.item)
  if (!(c.qty > 0)) return say('Qty harus > 0', 'err')
  if (c.qty > pl.qty - pl.received - grAdded(c.item)) return say('Qty melebihi sisa PO', 'err')
  ctx.value.lines.push({ item: c.item, qty: +c.qty, lot: c.lot, bin: ctx.value.bin, exp: itemOf(c.item).exp ? '2027-08-01' : null })
  ctx.value.cur = null; say(`${c.item} +${fmt(c.qty)} → ${ctx.value.bin}`)
}
function grPost() {
  const no = postGR({ po: ctx.value.sel, supplier: ctx.value.sel.supplier, sj: 'PDA', lines: ctx.value.lines })
  toast(`${no} diposting dari PDA`); ctx.value = { done: no }; say(`${no} tersimpan. Cetak label di web.`)
}

// ---------------- Ambil (MR picking, FIFO) ----------------
const readyMRs = computed(() => state.mrs.filter((m) => m.status === 'Disetujui'))
function pickStart(mr) {
  const list = []
  for (const l of mr.lines) {
    let need = l.qty - l.issued
    for (const s of fifoLots(l.item, itemOf(l.item).wh)) { if (need <= 0) break; const q = Math.min(need, s.qty); list.push({ item: l.item, bin: s.bin, lot: s.lot, qty: q, done: false }); need -= q }
    if (need > 0) list.push({ item: l.item, bin: '-', lot: '-', qty: need, short: true })
  }
  ctx.value = { sel: mr, list, reason: null }
  say('Scan label item sesuai urutan FIFO')
  focus()
}
const pickNext = computed(() => ctx.value.list?.find((x) => !x.done && !x.short))
function pickPost() {
  const mr = ctx.value.sel
  const lines = ctx.value.list.filter((x) => x.done).map(({ item, bin, lot, qty }) => ({ item, bin, lot, qty }))
  try {
    const no = postGI({ purpose: 'Material Request', dept: mr.dept, mr: mr.no, lines })
    for (const l of mr.lines) l.issued = lines.filter((x) => x.item === l.item).reduce((a, x) => a + x.qty, 0)
    mr.status = mr.lines.every((l) => l.issued >= l.qty) ? 'Selesai' : 'Disetujui'
    mr.log.push({ ts: new Date().toISOString(), by: currentUser.value.name, act: `Diambil via PDA (${no})` })
    toast(`${no} diposting dari PDA`); ctx.value = { done: no }; say(`${no} tersimpan`)
  } catch (e) { say(e.message, 'err') }
}

// ---------------- Pindah ----------------
function moveAddScan(s) {
  const c = ctx.value
  if (!c.from) { if (s.t !== 'bin') return say('Scan lokasi asal dulu', 'err'); c.from = s.bin; c.lines = []; c.sel = true; return say(`Asal ${s.bin}. Scan label item.`) }
  if (s.t === 'item') {
    const st = state.stock.find((x) => x.bin === c.from && x.item === s.item && (s.lot === '-' || x.lot === s.lot))
    if (!st) return say(`${s.item} lot ${s.lot} tidak ada di ${c.from}`, 'err')
    if (c.lines.some((l) => l.item === st.item && l.lot === st.lot)) return say('Sudah discan', 'err')
    c.lines.push({ item: st.item, lot: st.lot, qty: st.qty, max: st.qty })
    return say(`${st.item} · ${st.lot} ditambahkan (${fmt(st.qty)})`)
  }
  if (s.t === 'bin') {
    if (!c.lines.length) return say('Scan item dulu', 'err')
    if (s.bin === c.from) return say('Tujuan sama dengan asal', 'err')
    c.to = s.bin; return say(`Tujuan ${s.bin}. Tekan Proses.`)
  }
}
function movePost() {
  const c = ctx.value
  if (c.lines.some((l) => !(l.qty > 0) || l.qty > l.max)) return say('Qty tidak valid', 'err')
  const t = createTransfer({ from: c.from, to: c.to, note: 'PDA', lines: c.lines.map(({ item, lot, qty }) => ({ item, lot, qty: +qty })) })
  toast(`${t.no} dari PDA`); ctx.value = { done: t.no }; say(`${t.no} · ${t.status}`)
}

// ---------------- Opname ----------------
const openSessions = computed(() => state.opnames.filter((o) => o.status === 'Hitung'))
function countStart(o) { ctx.value = { sel: o, bin: null, cur: null }; say('Scan label lokasi'); focus() }
const binRows = computed(() => ctx.value.sel && ctx.value.bin ? ctx.value.sel.rows.filter((r) => r.bin === ctx.value.bin) : [])
function countSave() {
  const c = ctx.value.cur
  if (c.qty === '' || c.qty == null || c.qty < 0) return say('Isi qty fisik', 'err')
  if (c.row) c.row.count = +c.qty
  else ctx.value.sel.rows.push({ item: c.item, bin: ctx.value.bin, lot: c.lot, system: 0, count: +c.qty, found: true })
  say(`${c.item} · ${c.lot} = ${fmt(c.qty)}`); ctx.value.cur = null
}

// ---------------- Cek stok ----------------
const checkRes = computed(() => {
  const s = ctx.value.res
  if (!s) return null
  if (s.t === 'bin') return { title: s.bin, sub: whOf(binOf(s.bin).wh).name, rows: state.stock.filter((x) => x.bin === s.bin).map((x) => ({ a: itemOf(x.item).name, b: `${x.item} · ${x.lot}`, q: x.qty, u: itemOf(x.item).uom })) }
  const it = itemOf(s.item)
  return { title: it.name, sub: `${it.code} · total ${fmt(onHand(it.code))} ${it.uom}`, rows: state.stock.filter((x) => x.item === s.item).sort((a, b) => a.inDate.localeCompare(b.inDate)).map((x, i) => ({ a: x.bin, b: `${x.lot}${i === 0 ? ' · FIFO berikutnya' : ''}`, q: x.qty, u: it.uom, hi: x.lot === s.lot })) }
})

const handlers = {
  gr: (s) => {
    if (!ctx.value.sel) return say('Pilih PO dulu', 'err')
    if (s.t === 'bin') {
      if (binOf(s.bin).wh !== itemOf(ctx.value.sel.lines[0].item).wh) return say(`${s.bin} bukan di ${whOf(itemOf(ctx.value.sel.lines[0].item).wh).name}`, 'err')
      ctx.value.bin = s.bin; return say(`Lokasi ${s.bin}. Pilih item yang diterima.`)
    }
    const pl = ctx.value.sel.lines.find((l) => l.item === s.item)
    if (!pl) return say(`${s.item} tidak ada di PO ini`, 'err')
    grPickLine(pl)
  },
  pick: (s) => {
    if (!ctx.value.sel) return say('Pilih MR dulu', 'err')
    if (s.t !== 'item') return say('Scan label item, bukan lokasi', 'err')
    const exp = pickNext.value
    if (!exp) return say('Semua sudah diambil')
    if (s.item !== exp.item) return say(`Salah item. Harusnya ${exp.item}`, 'err')
    if (s.lot !== exp.lot) {
      const alt = state.stock.find((x) => x.item === s.item && x.lot === s.lot)
      if (!alt) return say(`Lot ${s.lot} tidak ada stok`, 'err')
      return (ctx.value.reason = { scanned: alt, exp })
    }
    exp.done = true; say(`OK ${exp.item} · ${exp.lot} · ${fmt(exp.qty)}`)
  },
  move: moveAddScan,
  count: (s) => {
    if (!ctx.value.sel) return say('Pilih sesi dulu', 'err')
    if (s.t === 'bin') { if (binOf(s.bin).wh !== ctx.value.sel.wh) return say('Lokasi bukan di gudang sesi ini', 'err'); ctx.value.bin = s.bin; ctx.value.cur = null; return say(`Lokasi ${s.bin}. Scan item.`) }
    if (!ctx.value.bin) return say('Scan lokasi dulu', 'err')
    const row = ctx.value.sel.rows.find((r) => r.bin === ctx.value.bin && r.item === s.item && (s.lot === '-' || r.lot === s.lot))
    ctx.value.cur = { row, item: s.item, lot: row?.lot || s.lot, qty: row?.count ?? '' }
    if (!row) say('Item tidak tercatat di lokasi ini, akan dicatat sebagai temuan', 'warn')
  },
  check: (s) => { ctx.value = { res: s }; msg.value = null },
}
function useAltLot() {
  // lot non-FIFO: wajib alasan
  const { scanned, exp } = ctx.value.reason
  const r = prompt('Lot bukan FIFO. Alasan?', 'Lot FIFO tertutup / sulit dijangkau')
  if (!r) return
  const q = Math.min(exp.qty, scanned.qty)
  exp.done = true; exp.bin = scanned.bin; exp.lot = scanned.lot; exp.qty = q; exp.note = r
  ctx.value.reason = null; say(`Lot ${scanned.lot} dipakai · alasan dicatat`, 'warn')
}

// chip simulasi scan sesuai konteks
const sims = computed(() => {
  const c = ctx.value, out = []
  const itm = (s) => ({ v: `ITM|${s.item}|${s.lot}|${s.qty}`, l: `${s.item} · ${s.lot}` })
  const bin = (b) => ({ v: `BIN|${b}`, l: b })
  if (screen.value === 'gr' && c.sel && !c.done) {
    const wh = itemOf(c.sel.lines[0].item).wh
    if (!c.bin) state.bins.filter((b) => b.wh === wh).slice(0, 3).forEach((b) => out.push(bin(b.code)))
  }
  if (screen.value === 'pick' && pickNext.value) {
    const n = pickNext.value; out.push(itm(n))
    const other = state.stock.find((x) => x.item === n.item && x.lot !== n.lot); if (other) out.push({ ...itm(other), l: itm(other).l + ' (non-FIFO)' })
  }
  if (screen.value === 'move' && !c.done) {
    if (!c.from) [...new Set(state.stock.filter((s) => s.wh === 'WH-RM').map((s) => s.bin))].slice(0, 3).forEach((b) => out.push(bin(b)))
    else { state.stock.filter((s) => s.bin === c.from && !c.lines.some((l) => l.lot === s.lot && l.item === s.item)).slice(0, 2).forEach((s) => out.push(itm(s))); if (c.lines.length) state.bins.filter((b) => b.wh === binOf(c.from).wh && b.code !== c.from).slice(0, 2).forEach((b) => out.push(bin(b.code))) }
  }
  if (screen.value === 'count' && c.sel) {
    if (!c.bin) [...new Set(c.sel.rows.filter((r) => r.count == null).map((r) => r.bin))].slice(0, 3).forEach((b) => out.push(bin(b)))
    else binRows.value.filter((r) => r.count == null).slice(0, 2).forEach((r) => out.push(itm({ ...r, qty: r.system })))
  }
  if (screen.value === 'check') { const s = state.stock[3], t = state.stock[12]; out.push(itm(s), bin(t.bin)) }
  return out
})
const showScan = computed(() => ['gr', 'pick', 'move', 'count', 'check'].includes(screen.value) && !ctx.value.done && (screen.value === 'check' || ctx.value.sel))
const clock = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
watch(screen, focus)
</script>

<template>
  <div class="stage" :class="{ embed }">
    <div class="aside">
      <div class="row"><button class="btn sm" @click="router.push('/')">← Ke WMS web</button><button class="btn sm" @click="router.push('/start')">Pilih tampilan</button></div>
      <h1>PDA Scanner</h1>
      <p class="muted">Untuk PDA Android atau HP gudang, dibuka dari browser tanpa install APK. Scanner fisik mengetik hasil scan ke kolom scan.</p>
      
      <p class="muted">Login: <b>{{ currentUser?.name }}</b></p>
    </div>
    <PdaFrame class="device" :bare="embed || narrow">
      <div class="phone">
        <div class="status"><span>{{ clock }}</span><span>●●● 4G 82%</span></div>
        <header class="bar">
          <button v-if="screen !== 'home'" class="ib" @click="back">‹</button>
          <b>{{ TITLES[screen] }}</b>
          <span class="who">{{ currentUser?.name.split(' ')[0] }}</span>
        </header>

        <div v-if="showScan" class="scan">
          <input ref="scanEl" v-model="scanInput" placeholder="Scan / ketik kode lalu Enter" @keyup.enter="onScan()" />
          <div v-if="sims.length" class="sims"><small>Simulasi scan (demo)</small><button v-for="s in sims" :key="s.v" @click="onScan(s.v)">{{ s.l }}</button></div>
        </div>
        <div v-if="msg" class="msg" :class="msg.kind">{{ msg.text }}</div>

        <div class="body">
          <!-- HOME -->
          <div v-if="screen === 'home'" class="menu">
            <button v-for="m in MENU" :key="m.id" class="tile" @click="go(m.id)">
              <span class="ic"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path :d="m.d" /></svg></span>
              <b>{{ m.name }}</b><small>{{ m.sub }}</small>
            </button>
            <div class="today">
              <div><b>{{ readyMRs.length }}</b><small>MR siap ambil</small></div>
              <div><b>{{ openPOs.length }}</b><small>PO belum terima</small></div>
              <div><b>{{ openSessions.length }}</b><small>Sesi opname</small></div>
            </div>
          </div>

          <!-- DONE -->
          <div v-else-if="ctx.done" class="done">
            <div class="ok"><Check :size="34" /></div><b>{{ ctx.done }}</b><small>Tersimpan & stok ter-update</small>
            <button class="pbtn" @click="go(screen)">Transaksi baru</button><button class="pbtn ghost" @click="go('home')">Menu</button>
          </div>

          <!-- GR -->
          <template v-else-if="screen === 'gr'">
            <div v-if="!ctx.sel" class="list">
              <div class="lh">Pilih PO</div>
              <button v-for="p in openPOs" :key="p.no" class="li" @click="grStart(p)"><b class="mono">{{ p.no }}</b><small>{{ p.supplier }}</small><small>{{ p.lines.length }} item · ETA {{ p.eta }}</small></button>
            </div>
            <template v-else>
              <div class="chip-row"><span class="pill">{{ ctx.sel.no }}</span><span class="pill" :class="{ warn: !ctx.bin }">{{ ctx.bin || 'Lokasi belum discan' }}</span></div>
              <div class="list">
                <button v-for="l in ctx.sel.lines.filter((x) => x.received < x.qty)" :key="l.item" class="li" @click="grPickLine(l)">
                  <b>{{ itemOf(l.item).name }}</b><small class="mono">{{ l.item }}</small>
                  <small>Sisa {{ fmt(l.qty - l.received - grAdded(l.item)) }} {{ itemOf(l.item).uom }} <span v-if="grAdded(l.item)" class="okc">· +{{ fmt(grAdded(l.item)) }} discan</span></small>
                </button>
              </div>
              <div v-if="ctx.cur" class="sheet">
                <b>{{ itemOf(ctx.cur.item).name }}</b>
                <label>Qty ({{ itemOf(ctx.cur.item).uom }})<input type="number" v-model.number="ctx.cur.qty" inputmode="numeric" /></label>
                <label v-if="itemOf(ctx.cur.item).lot">Lot<input v-model="ctx.cur.lot" class="mono" /></label>
                <div class="row2"><button class="pbtn ghost" @click="ctx.cur = null">Batal</button><button class="pbtn" @click="grAdd">Tambah</button></div>
              </div>
            </template>
          </template>

          <!-- PICK -->
          <template v-else-if="screen === 'pick'">
            <div v-if="!ctx.sel" class="list">
              <div class="lh">MR disetujui</div>
              <button v-for="m in readyMRs" :key="m.no" class="li" @click="pickStart(m)"><b class="mono">{{ m.no }}</b><small>{{ m.dept }} · butuh {{ m.need }}</small><small>{{ m.lines.map((l) => l.item).join(', ') }}</small></button>
              <div v-if="!readyMRs.length" class="empty-m">Belum ada MR yang disetujui. Approve dulu di web (role Manajemen / Kepala Gudang).</div>
            </div>
            <template v-else>
              <div class="chip-row"><span class="pill">{{ ctx.sel.no }}</span><span class="pill">{{ ctx.sel.dept }}</span></div>
              <div class="list">
                <div v-for="(p, i) in ctx.list" :key="i" class="pk" :class="{ done: p.done, next: p === pickNext, short: p.short }">
                  <span class="n"><Check v-if="p.done" :size="13" /><template v-else>{{ i + 1 }}</template></span>
                  <div><b>{{ p.bin }}</b> · <span class="mono">{{ p.lot }}</span><small>{{ itemOf(p.item).name }}</small><small v-if="p.note" class="warnc">Non-FIFO: {{ p.note }}</small><small v-if="p.short" class="errc">Stok kurang</small></div>
                  <b class="q">{{ fmt(p.qty) }}</b>
                </div>
              </div>
              <div v-if="ctx.reason" class="sheet">
                <b class="warnc">Bukan lot FIFO</b>
                <small>Seharusnya <span class="mono">{{ ctx.reason.exp.lot }}</span> di {{ ctx.reason.exp.bin }}. Discan <span class="mono">{{ ctx.reason.scanned.lot }}</span> di {{ ctx.reason.scanned.bin }}.</small>
                <div class="row2"><button class="pbtn ghost" @click="ctx.reason = null">Batal</button><button class="pbtn" @click="useAltLot">Pakai + alasan</button></div>
              </div>
            </template>
          </template>

          <!-- MOVE -->
          <template v-else-if="screen === 'move'">
            <div v-if="!ctx.sel" class="hint">1. Scan lokasi asal<br>2. Scan label item yang dipindah<br>3. Scan lokasi tujuan</div>
            <template v-else>
              <div class="chip-row"><span class="pill">Dari {{ ctx.from }}</span><span class="pill" :class="{ warn: !ctx.to }">Ke {{ ctx.to || '?' }}</span></div>
              <div class="list">
                <div v-for="(l, i) in ctx.lines" :key="i" class="pk"><div><b>{{ itemOf(l.item).name }}</b><small class="mono">{{ l.lot }} · maks {{ fmt(l.max) }}</small></div><input type="number" v-model.number="l.qty" class="qin" /></div>
              </div>
            </template>
          </template>

          <!-- COUNT -->
          <template v-else-if="screen === 'count'">
            <div v-if="!ctx.sel" class="list">
              <div class="lh">Sesi opname aktif</div>
              <button v-for="o in openSessions" :key="o.no" class="li" @click="countStart(o)"><b class="mono">{{ o.no }}</b><small>{{ whOf(o.wh).name }} · zona {{ o.zone }}</small><small>{{ o.rows.filter((r) => r.count != null).length }}/{{ o.rows.length }} dihitung</small></button>
              <div v-if="!openSessions.length" class="empty-m">Belum ada sesi. Buat sesi di web: Stock Opname → Sesi opname.</div>
            </div>
            <template v-else>
              <div class="chip-row"><span class="pill">{{ ctx.sel.no }}</span><span class="pill" :class="{ warn: !ctx.bin }">{{ ctx.bin || 'Scan lokasi' }}</span></div>
              <div class="prog"><i :style="{ width: (ctx.sel.rows.filter((r) => r.count != null).length / ctx.sel.rows.length) * 100 + '%' }" /></div>
              <div class="list">
                <div v-for="(r, i) in binRows" :key="i" class="pk" :class="{ done: r.count != null }"><span class="n"><Check v-if="r.count != null" :size="13" /></span><div><b>{{ itemOf(r.item).name }}</b><small class="mono">{{ r.lot }}{{ r.found ? ' · temuan' : '' }}</small></div><b class="q">{{ r.count ?? '–' }}</b></div>
              </div>
              <div v-if="ctx.cur" class="sheet">
                <b>{{ itemOf(ctx.cur.item).name }}</b><small class="mono">{{ ctx.cur.lot }}</small>
                <label>Qty fisik ({{ itemOf(ctx.cur.item).uom }})<input type="number" v-model.number="ctx.cur.qty" inputmode="numeric" /></label>
                <div class="row2"><button class="pbtn ghost" @click="ctx.cur = null">Batal</button><button class="pbtn" @click="countSave">Simpan</button></div>
              </div>
            </template>
          </template>

          <!-- CHECK -->
          <template v-else-if="screen === 'check'">
            <div v-if="!checkRes" class="hint">Scan label item atau lokasi.</div>
            <template v-else>
              <div class="res"><b>{{ checkRes.title }}</b><small>{{ checkRes.sub }}</small></div>
              <div class="list"><div v-for="(r, i) in checkRes.rows" :key="i" class="pk" :class="{ next: r.hi }"><div><b>{{ r.a }}</b><small class="mono">{{ r.b }}</small></div><b class="q">{{ fmt(r.q) }} <small>{{ r.u }}</small></b></div>
                <div v-if="!checkRes.rows.length" class="empty-m">Kosong</div></div>
            </template>
          </template>
        </div>

        <footer v-if="!ctx.done && ctx.sel" class="foot">
          <button v-if="screen === 'gr'" class="pbtn" :disabled="!ctx.lines?.length" @click="grPost">Posting ({{ ctx.lines?.length || 0 }})</button>
          <button v-if="screen === 'pick'" class="pbtn" :disabled="!ctx.list?.some((x) => x.done)" @click="pickPost">Posting ({{ ctx.list?.filter((x) => x.done).length }}/{{ ctx.list?.length }})</button>
          <button v-if="screen === 'move'" class="pbtn" :disabled="!ctx.to" @click="movePost">Proses pindah</button>
          <button v-if="screen === 'count'" class="pbtn ghost" @click="ctx.bin = null; ctx.cur = null; say('Scan lokasi berikutnya')">Lokasi berikutnya</button>
        </footer>
      </div>
    </PdaFrame>
  </div>
</template>

<style scoped>
.stage { min-height: 100vh; display: flex; align-items: center; justify-content: center; gap: 72px; padding: 28px 32px; background: var(--bg); }
.aside { width: 280px; } .aside h1 { font-size: 22px; margin: 20px 0 8px; } .aside p { line-height: 1.55; }
.device { width: 432px; }
.phone { width: 380px; height: 660px; background: #f3f4f6; border-radius: 0; overflow: hidden; display: flex; flex-direction: column; position: relative; font-size: 15px; }
.status { display: flex; justify-content: space-between; padding: 10px 22px 4px; font-size: 12px; font-weight: 600; background: #1c1e20; color: #fff; }
.bar { display: flex; align-items: center; gap: 8px; height: 52px; padding: 0 14px; background: #1c1e20; color: #fff; border-radius: 0; overflow: visible; }
.bar b { flex: 1; font-size: 17px; } .who { font-size: 12px; color: #9fb0bf; }
.ib { background: none; border: 0; color: #fff; font-size: 30px; line-height: 1; padding: 0 6px 4px 0; cursor: pointer; }
.scan { padding: 10px 12px; background: #fff; border-bottom: 1px solid var(--border); }
.scan input { width: 100%; height: 46px; font-size: 16px; border: 2px solid var(--brand); border-radius: 10px; }
.sims { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin-top: 8px; }
.sims small { font-size: 11px; color: var(--muted); width: 100%; }
.sims button { border: 1px dashed #94a3b8; background: #f8fafc; border-radius: 6px; font: 12px var(--mono); padding: 5px 8px; cursor: pointer; }
.msg { padding: 10px 14px; font-size: 14px; font-weight: 550; }
.msg.ok { background: var(--green-soft); color: var(--green-ink); } .msg.err { background: var(--red-soft); color: var(--red-ink); } .msg.warn { background: var(--amber-soft); color: var(--amber); }
.body { flex: 1; overflow: auto; padding: 12px; position: relative; }
.menu { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.tile { background: #fff; border: 1px solid var(--border); border-radius: 12px; padding: 18px 16px; text-align: left; display: flex; flex-direction: column; gap: 4px; cursor: pointer; font: inherit; }
.tile:active { background: var(--active); }
.ic { display: block; color: var(--text); margin-bottom: 14px; }
.tile b { font-size: 16px; } .tile small { color: var(--muted); font-size: 12px; }
.today { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(3, 1fr); background: #fff; border: 1px solid var(--border); border-radius: 14px; padding: 14px 6px; text-align: center; }
.today b { font-size: 22px; display: block; } .today small { font-size: 11.5px; color: var(--muted); }
.list { display: flex; flex-direction: column; gap: 8px; }
.lh { font-size: 12px; font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: .05em; margin: 4px 2px; }
.li { background: #fff; border: 1px solid var(--border); border-radius: 12px; padding: 12px 14px; text-align: left; display: flex; flex-direction: column; gap: 2px; font: inherit; cursor: pointer; }
.li small, .pk small { color: var(--muted); font-size: 12.5px; display: block; }
.pk { background: #fff; border: 1px solid var(--border); border-radius: 12px; padding: 10px 12px; display: flex; align-items: center; gap: 10px; }
.pk > div { flex: 1; min-width: 0; } .pk .q { font-size: 17px; }
.pk .n { width: 26px; height: 26px; border-radius: 50%; background: var(--gray-soft); display: grid; place-items: center; font-size: 12px; font-weight: 600; flex-shrink: 0; }
.pk.next { border: 2px solid var(--brand); } .pk.done { opacity: .6; } .pk.done .n { background: var(--green); color: #fff; } .pk.short { border-color: #fca5a5; }
.qin { width: 84px; height: 40px; text-align: right; font-size: 16px; }
.chip-row { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 10px; }
.pill { background: #fff; border: 1px solid var(--border); border-radius: 99px; padding: 4px 10px; font-size: 12.5px; font-family: var(--mono); }
.pill.warn { border-color: #fbbf24; background: var(--amber-soft); color: var(--amber); }
.sheet { position: sticky; bottom: -12px; margin: 12px -12px -12px; background: #fff; border-top: 1px solid var(--border); box-shadow: 0 -8px 20px rgba(0,0,0,.08); padding: 14px; display: flex; flex-direction: column; gap: 10px; border-radius: 16px 16px 0 0; }
.sheet label { display: flex; flex-direction: column; gap: 4px; font-size: 12.5px; color: var(--muted); }
.sheet input { height: 46px; font-size: 18px; }
.row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.foot { padding: 10px 12px 18px; background: #fff; border-top: 1px solid var(--border); }
.pbtn { width: 100%; height: 52px; border: 0; border-radius: 10px; background: var(--brand); color: #fff; font: 600 16px 'IBM Plex Sans', sans-serif; cursor: pointer; }
.pbtn.ghost { background: var(--gray-soft); color: var(--text); }
.pbtn:disabled { opacity: .4; }
.done { display: flex; flex-direction: column; align-items: center; gap: 8px; padding-top: 60px; }
.done .ok { width: 72px; height: 72px; border-radius: 50%; background: var(--green); color: #fff; font-size: 36px; display: grid; place-items: center; }
.done small { color: var(--muted); margin-bottom: 20px; } .done .pbtn { width: 80%; }
.hint { background: #fff; border: 1px dashed #cbd5e1; border-radius: 12px; padding: 16px; line-height: 1.9; color: var(--muted); }
.empty-m { padding: 20px; text-align: center; color: var(--muted); font-size: 13.5px; }
.res { background: #fff; border-radius: 12px; padding: 12px 14px; margin-bottom: 10px; border: 1px solid var(--border); } .res small { display: block; color: var(--muted); }
.prog { height: 5px; background: var(--gray-soft); border-radius: 9px; margin-bottom: 10px; overflow: hidden; } .prog i { display: block; height: 100%; background: var(--chart-1); }
.okc { color: var(--green); } .warnc { color: var(--amber) !important; } .errc { color: var(--red) !important; }
.embed { padding: 0; display: block; background: none; min-height: 0; }
.embed .aside { display: none; }
.embed .phone { width: 100vw; height: 100vh; border-radius: 0; }
@media (max-width: 760px) {
  .stage { padding: 0; display: block; } .aside { display: none; } 
  .phone { width: 100%; height: 100vh; border-radius: 0; } .status { display: none; }
}
</style>
