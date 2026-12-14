// Data dummy + logika transaksi (in-memory). Nanti diganti API Laravel.
import { reactive, computed } from 'vue'

const TODAY = new Date('2026-12-14T09:00:00')
let seed = 7
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const pick = (a) => a[Math.floor(rnd() * a.length)]
const pad = (n, l = 4) => String(n).padStart(l, '0')
const dayStr = (d) => d.toISOString().slice(0, 10)
const addDays = (d, n) => new Date(d.getTime() + n * 864e5)
const ymd = (d) => dayStr(d).replaceAll('-', '').slice(2)

export const fmt = (n) => Number(n).toLocaleString('id-ID')
export const fmtDate = (s) => new Date(s).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
export const fmtTime = (s) => new Date(s).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })

// ---------- Master ----------
const warehouses = [
  { code: 'WH-RM', name: 'Gudang Bahan Baku', type: 'Raw Material', address: 'Gedung A' },
  { code: 'WH-FG', name: 'Gudang Barang Jadi', type: 'Finished Goods', address: 'Gedung B' },
  { code: 'WH-SP', name: 'Gudang Sparepart', type: 'MRO', address: 'Gedung A, Lt.2' },
]

const bins = []
const binDef = { 'WH-RM': ['A', 'B', 'C'], 'WH-FG': ['A', 'B'], 'WH-SP': ['A'] }
for (const [wh, zones] of Object.entries(binDef)) {
  const p = wh.slice(3)
  for (const z of zones) for (let r = 1; r <= 8; r++) {
    bins.push({ code: `${p}-${z}${pad(r, 2)}`, wh, zone: z, capacity: 4 })
  }
}
bins.push({ code: 'RM-RCV', wh: 'WH-RM', zone: 'R', capacity: 20, staging: true })
bins.push({ code: 'FG-SHP', wh: 'WH-FG', zone: 'S', capacity: 20, staging: true })

const items = [
  { code: 'RM-STL-001', name: 'Steel Coil SPCC 1.2mm', uom: 'KG', cat: 'Raw Material', wh: 'WH-RM', min: 800, lot: true, price: 14500 },
  { code: 'RM-STL-002', name: 'Steel Sheet SPHC 2.0mm', uom: 'LBR', cat: 'Raw Material', wh: 'WH-RM', min: 200, lot: true, price: 182000 },
  { code: 'RM-ALU-010', name: 'Aluminium Bar 6061 Ø20', uom: 'BTG', cat: 'Raw Material', wh: 'WH-RM', min: 150, lot: true, price: 96000 },
  { code: 'RM-PNT-021', name: 'Cat Powder Coating Hitam', uom: 'KG', cat: 'Raw Material', wh: 'WH-RM', min: 120, lot: true, price: 61000, exp: true },
  { code: 'RM-BLT-105', name: 'Bolt M8 x 25 Zinc', uom: 'PCS', cat: 'Komponen', wh: 'WH-RM', min: 5000, lot: true, price: 450 },
  { code: 'RM-NUT-106', name: 'Nut M8 Flange', uom: 'PCS', cat: 'Komponen', wh: 'WH-RM', min: 5000, lot: true, price: 300 },
  { code: 'RM-RBR-210', name: 'Rubber Grommet 12mm', uom: 'PCS', cat: 'Komponen', wh: 'WH-RM', min: 2000, lot: true, price: 850 },
  { code: 'PK-BOX-301', name: 'Karton Box 40x30x20', uom: 'PCS', cat: 'Packaging', wh: 'WH-RM', min: 400, lot: false, price: 7200 },
  { code: 'PK-PLT-302', name: 'Pallet Plastik 1200', uom: 'PCS', cat: 'Packaging', wh: 'WH-RM', min: 40, lot: false, price: 410000 },
  { code: 'FG-BRK-501', name: 'Bracket Mounting Assy L', uom: 'PCS', cat: 'Barang Jadi', wh: 'WH-FG', min: 600, lot: true, price: 38500 },
  { code: 'FG-BRK-502', name: 'Bracket Mounting Assy R', uom: 'PCS', cat: 'Barang Jadi', wh: 'WH-FG', min: 600, lot: true, price: 38500 },
  { code: 'FG-CVR-610', name: 'Cover Panel Side', uom: 'PCS', cat: 'Barang Jadi', wh: 'WH-FG', min: 300, lot: true, price: 72000 },
  { code: 'SP-BRG-801', name: 'Bearing 6204 ZZ', uom: 'PCS', cat: 'Sparepart', wh: 'WH-SP', min: 20, lot: false, price: 48000 },
  { code: 'SP-OIL-802', name: 'Oli Hidrolik ISO 46', uom: 'LTR', cat: 'Sparepart', wh: 'WH-SP', min: 60, lot: false, price: 38000 },
]

const suppliers = ['PT Baja Prima Sentosa', 'PT Mitra Fastener', 'CV Kemas Jaya', 'PT Warna Industri', 'PT Teknik Hidrolika']
const departments = ['Produksi Line 1', 'Produksi Line 2', 'Maintenance', 'QC', 'Painting']

// ---------- Akses ----------
export const PERMS = [
  { key: 'dashboard', label: 'Dashboard', group: 'Monitoring' },
  { key: 'inventory', label: 'Inventory', group: 'Monitoring' },
  { key: 'report', label: 'Laporan & Export', group: 'Monitoring' },
  { key: 'warehouse', label: 'Kelola Gudang & Lokasi', group: 'Master' },
  { key: 'gr', label: 'Goods Receiving', group: 'Transaksi' },
  { key: 'gi', label: 'Goods Issue', group: 'Transaksi' },
  { key: 'transfer', label: 'Stock Transfer', group: 'Transaksi' },
  { key: 'mr.create', label: 'Buat Material Request', group: 'Material Request' },
  { key: 'mr.approve', label: 'Approve Material Request', group: 'Material Request' },
  { key: 'opname', label: 'Hitung Stock Opname', group: 'Stock Opname' },
  { key: 'opname.post', label: 'Posting Selisih Opname', group: 'Stock Opname' },
  { key: 'label', label: 'Cetak Label Barcode/QR', group: 'Barcode' },
  { key: 'pda', label: 'Akses PDA Scanner', group: 'Barcode' },
  { key: 'user', label: 'User & Hak Akses', group: 'Admin' },
]
const all = PERMS.map((p) => p.key)
const roles = [
  { id: 'admin', name: 'Administrator', perms: [...all] },
  { id: 'kagud', name: 'Kepala Gudang', perms: all.filter((k) => k !== 'user') },
  { id: 'staff', name: 'Staff Gudang', perms: ['dashboard', 'inventory', 'gr', 'gi', 'transfer', 'opname', 'label', 'pda'] },
  { id: 'prod', name: 'Produksi (Peminta)', perms: ['dashboard', 'inventory', 'mr.create'] },
  { id: 'mgmt', name: 'Manajemen', perms: ['dashboard', 'inventory', 'report', 'mr.approve'] },
]
const users = [
  { id: 1, name: 'Rina Kartika', username: 'rina', role: 'admin', wh: ['WH-RM', 'WH-FG', 'WH-SP'], active: true, last: '2026-12-14T08:12:00' },
  { id: 2, name: 'Budi Santoso', username: 'budi', role: 'kagud', wh: ['WH-RM', 'WH-FG', 'WH-SP'], active: true, last: '2026-12-14T07:45:00' },
  { id: 3, name: 'Agus Pratama', username: 'agus', role: 'staff', wh: ['WH-RM'], active: true, last: '2026-12-14T07:02:00' },
  { id: 4, name: 'Dewi Lestari', username: 'dewi', role: 'staff', wh: ['WH-FG'], active: true, last: '2026-12-13T16:40:00' },
  { id: 5, name: 'Hendra Wijaya', username: 'hendra', role: 'prod', wh: [], active: true, last: '2026-12-14T08:30:00' },
  { id: 6, name: 'Sari Ayu', username: 'sari', role: 'mgmt', wh: ['WH-RM', 'WH-FG', 'WH-SP'], active: true, last: '2026-12-12T10:05:00' },
  { id: 7, name: 'Yoga Firmansyah', username: 'yoga', role: 'staff', wh: ['WH-SP'], active: false, last: '2026-11-02T13:20:00' },
]

// ---------- State ----------
export const state = reactive({
  warehouses, bins, items, suppliers, departments, roles, users,
  stock: [], // { item, bin, wh, lot, exp, qty, inDate }
  ledger: [], // { id, ts, type, ref, item, wh, bin, lot, qty, user, note }
  pos: [], grs: [], gis: [], transfers: [], mrs: [], opnames: [], audit: [],
  currentUserId: null,
  toast: null,
})

export const itemOf = (code) => state.items.find((i) => i.code === code)
export const binOf = (code) => state.bins.find((b) => b.code === code)
export const whOf = (code) => state.warehouses.find((w) => w.code === code)
export const userOf = (id) => state.users.find((u) => u.id === id)
export const currentUser = computed(() => userOf(state.currentUserId))
export const currentRole = computed(() => state.roles.find((r) => r.id === currentUser.value?.role))
export const can = (perm) => !!currentRole.value?.perms.includes(perm)

const counters = {}
const nextNo = (prefix) => {
  counters[prefix] = (counters[prefix] || 0) + 1
  return `${prefix}-${ymd(TODAY)}-${pad(counters[prefix])}`
}
let ledgerSeq = 1
const uname = () => currentUser.value?.name || 'System'

export function toast(msg, kind = 'ok') {
  state.toast = { msg, kind, t: Date.now() }
  setTimeout(() => { if (state.toast && Date.now() - state.toast.t >= 2900) state.toast = null }, 3000)
}

function audit(action, ref) {
  state.audit.unshift({ ts: new Date().toISOString(), user: uname(), action, ref })
}

// Pergerakan stok: satu-satunya pintu ubah saldo -> ledger selalu konsisten.
function move({ type, ref, item, bin, lot = '-', qty, ts, user, note, exp }) {
  const b = binOf(bin)
  let row = state.stock.find((s) => s.item === item && s.bin === bin && s.lot === lot)
  if (qty < 0 && (!row || row.qty + qty < 0)) throw new Error(`Stok tidak cukup: ${item} @ ${bin} lot ${lot}`)
  if (!row) {
    row = { item, bin, wh: b.wh, lot, exp: exp || null, qty: 0, inDate: ts || new Date().toISOString() }
    state.stock.push(row)
  }
  row.qty += qty
  if (row.qty === 0) state.stock.splice(state.stock.indexOf(row), 1)
  state.ledger.unshift({ id: ledgerSeq++, ts: ts || new Date().toISOString(), type, ref, item, wh: b.wh, bin, lot, qty, user: user || uname(), note })
}

export const onHand = (item, wh) => state.stock.filter((s) => s.item === item && (!wh || s.wh === wh)).reduce((a, s) => a + s.qty, 0)

// FIFO: lot paling lama masuk dulu
export function fifoLots(item, wh) {
  return state.stock.filter((s) => s.item === item && s.wh === wh && s.qty > 0).sort((a, b) => a.inDate.localeCompare(b.inDate))
}

// ---------- Transaksi ----------
export function postGR({ po, supplier, sj, lines }) {
  const no = nextNo('GR')
  for (const l of lines) {
    move({ type: 'GR', ref: no, item: l.item, bin: l.bin, lot: l.lot, qty: +l.qty, exp: l.exp, note: supplier })
    if (po) {
      const pl = po.lines.find((x) => x.item === l.item)
      if (pl) pl.received += +l.qty
    }
  }
  if (po) po.status = po.lines.every((l) => l.received >= l.qty) ? 'Selesai' : 'Sebagian'
  state.grs.unshift({ no, date: new Date().toISOString(), po: po?.no || '-', supplier, sj, lines, user: uname() })
  audit('Posting Goods Receipt', no)
  return no
}

export function postGI({ purpose, dept, mr, lines }) {
  const no = nextNo('GI')
  for (const l of lines) move({ type: 'GI', ref: no, item: l.item, bin: l.bin, lot: l.lot, qty: -l.qty, note: dept })
  state.gis.unshift({ no, date: new Date().toISOString(), purpose, dept, mr: mr || '-', lines, user: uname() })
  audit('Posting Goods Issue', no)
  return no
}

export function createTransfer({ from, to, lines, note }) {
  const no = nextNo('TRF')
  const sameWh = binOf(from).wh === binOf(to).wh
  const t = { no, date: new Date().toISOString(), from, to, fromWh: binOf(from).wh, toWh: binOf(to).wh, lines, note, user: uname(), status: sameWh ? 'Selesai' : 'In Transit' }
  for (const l of lines) move({ type: 'TRF-OUT', ref: no, item: l.item, bin: from, lot: l.lot, qty: -l.qty })
  if (sameWh) for (const l of lines) move({ type: 'TRF-IN', ref: no, item: l.item, bin: to, lot: l.lot, qty: +l.qty })
  state.transfers.unshift(t)
  audit('Buat Stock Transfer', no)
  return t
}

export function receiveTransfer(t) {
  for (const l of t.lines) move({ type: 'TRF-IN', ref: t.no, item: l.item, bin: t.to, lot: l.lot, qty: +l.qty })
  t.status = 'Selesai'
  t.receivedBy = uname()
  audit('Terima Stock Transfer', t.no)
}

export function createMR({ dept, need, note, lines }) {
  const no = nextNo('MR')
  state.mrs.unshift({ no, date: new Date().toISOString(), need, dept, note, lines: lines.map((l) => ({ ...l, issued: 0 })), status: 'Menunggu Approval', requester: uname(), log: [{ ts: new Date().toISOString(), by: uname(), act: 'Dibuat' }] })
  audit('Buat Material Request', no)
  return no
}
export function approveMR(mr, ok, reason) {
  mr.status = ok ? 'Disetujui' : 'Ditolak'
  mr.log.push({ ts: new Date().toISOString(), by: uname(), act: ok ? 'Disetujui' : `Ditolak: ${reason || '-'}` })
  audit(ok ? 'Approve MR' : 'Tolak MR', mr.no)
}
export function issueMR(mr) {
  // ambil FIFO otomatis
  const lines = []
  for (const l of mr.lines) {
    let need = l.qty - l.issued
    for (const s of fifoLots(l.item, itemOf(l.item).wh)) {
      if (need <= 0) break
      const q = Math.min(need, s.qty)
      lines.push({ item: l.item, bin: s.bin, lot: s.lot, qty: q })
      need -= q
    }
    if (need > 0) throw new Error(`Stok ${l.item} kurang ${fmt(need)} ${itemOf(l.item).uom}`)
  }
  const no = postGI({ purpose: 'Material Request', dept: mr.dept, mr: mr.no, lines })
  for (const l of mr.lines) l.issued = l.qty
  mr.status = 'Selesai'
  mr.gi = no
  mr.log.push({ ts: new Date().toISOString(), by: uname(), act: `Dikeluarkan (${no})` })
  return no
}

export function createOpname({ wh, zone, note }) {
  const no = nextNo('STO')
  const rows = state.stock
    .filter((s) => s.wh === wh && (!zone || binOf(s.bin).zone === zone))
    .map((s) => ({ item: s.item, bin: s.bin, lot: s.lot, system: s.qty, count: null }))
    .sort((a, b) => a.bin.localeCompare(b.bin))
  const o = { no, date: new Date().toISOString(), wh, zone: zone || 'Semua', note, rows, status: 'Hitung', user: uname() }
  state.opnames.unshift(o)
  audit('Buat sesi Stock Opname', no)
  return o
}
export function postOpname(o) {
  for (const r of o.rows) {
    if (r.count == null) continue
    const diff = r.count - r.system
    if (diff !== 0) move({ type: 'ADJ', ref: o.no, item: r.item, bin: r.bin, lot: r.lot, qty: diff, note: 'Selisih opname' })
  }
  o.status = 'Diposting'
  o.postedBy = uname()
  audit('Posting Stock Opname', o.no)
}

// ---------- Seed histori 30 hari ----------
function seedData() {
  const start = addDays(TODAY, -30)
  const lotNo = (d, i) => `L${ymd(d)}-${pad(i, 2)}`
  const binsFor = (wh) => state.bins.filter((b) => b.wh === wh && !b.staging)
  // saldo awal
  items.forEach((it, i) => {
    const bs = binsFor(it.wh)
    const n = it.lot ? 2 : 1
    for (let k = 0; k < n; k++) {
      const d = addDays(start, -10 - k * 5)
      const lot = it.lot ? lotNo(d, i + k) : '-'
      const qty = Math.round((it.min * (0.6 + rnd() * 1.4)) / 10) * 10
      move({ type: 'SALDO', ref: 'SALDO-AWAL', item: it.code, bin: pick(bs).code, lot, qty, ts: d.toISOString(), user: 'System', exp: it.exp ? dayStr(addDays(d, 240)) : null })
    }
  })
  // PO
  for (let i = 1; i <= 7; i++) {
    const sup = suppliers[i % suppliers.length]
    const its = items.filter((x) => x.wh === 'WH-RM').sort(() => rnd() - 0.5).slice(0, 2 + (i % 3))
    state.pos.push({
      no: `PO-2612-${pad(100 + i)}`, date: dayStr(addDays(TODAY, -12 + i)), supplier: sup, eta: dayStr(addDays(TODAY, i - 3)),
      status: i <= 2 ? 'Selesai' : i === 3 ? 'Sebagian' : 'Open',
      lines: its.map((x) => { const q = Math.round((x.min * (0.5 + rnd())) / 10) * 10; return { item: x.code, qty: q, received: i <= 2 ? q : i === 3 ? Math.round(q / 2) : 0 } }),
    })
  }
  // transaksi harian
  for (let d = 0; d < 30; d++) {
    const day = addDays(start, d)
    if (day.getDay() === 0) continue
    const nIn = 1 + Math.floor(rnd() * 3)
    for (let k = 0; k < nIn; k++) {
      const it = pick(items)
      const ts = new Date(day.getTime() + (8 + k * 2) * 36e5).toISOString()
      const qty = Math.round((it.min * (0.2 + rnd() * 0.5)) / 10) * 10
      const no = `GR-${ymd(day)}-${pad(k + 1)}`
      const lot = it.lot ? lotNo(day, k + 1) : '-'
      const bin = pick(binsFor(it.wh)).code
      move({ type: 'GR', ref: no, item: it.code, bin, lot, qty, ts, user: pick(['Agus Pratama', 'Dewi Lestari']), note: pick(suppliers), exp: it.exp ? dayStr(addDays(day, 240)) : null })
      state.grs.unshift({ no, date: ts, po: pick(state.pos).no, supplier: pick(suppliers), sj: `SJ/${pad(Math.floor(rnd() * 9000), 4)}`, lines: [{ item: it.code, bin, lot, qty }], user: 'Agus Pratama' })
    }
    const nOut = 2 + Math.floor(rnd() * 3)
    for (let k = 0; k < nOut; k++) {
      const it = pick(items)
      const lots = fifoLots(it.code, it.wh)
      if (!lots.length) continue
      const s = lots[0]
      const qty = Math.min(s.qty, Math.round((it.min * (0.1 + rnd() * 0.3)) / 10) * 10)
      if (qty <= 0) continue
      const ts = new Date(day.getTime() + (9 + k * 2) * 36e5).toISOString()
      const no = `GI-${ymd(day)}-${pad(k + 1)}`
      const dept = pick(departments)
      move({ type: 'GI', ref: no, item: it.code, bin: s.bin, lot: s.lot, qty: -qty, ts, user: pick(['Agus Pratama', 'Dewi Lestari']), note: dept })
      state.gis.unshift({ no, date: ts, purpose: pick(['Produksi', 'Material Request', 'Maintenance']), dept, mr: '-', lines: [{ item: it.code, bin: s.bin, lot: s.lot, qty }], user: 'Agus Pratama' })
    }
  }
  state.ledger.sort((a, b) => b.ts.localeCompare(a.ts))
  state.grs.sort((a, b) => b.date.localeCompare(a.date))
  state.gis.sort((a, b) => b.date.localeCompare(a.date))

  // MR contoh
  const mrSeed = [
    { dept: 'Produksi Line 1', status: 'Menunggu Approval', lines: [{ item: 'RM-STL-001', qty: 250 }, { item: 'RM-BLT-105', qty: 1200 }] },
    { dept: 'Painting', status: 'Disetujui', lines: [{ item: 'RM-PNT-021', qty: 40 }] },
    { dept: 'Maintenance', status: 'Menunggu Approval', lines: [{ item: 'SP-BRG-801', qty: 4 }, { item: 'SP-OIL-802', qty: 20 }] },
    { dept: 'Produksi Line 2', status: 'Selesai', lines: [{ item: 'RM-ALU-010', qty: 30 }] },
    { dept: 'QC', status: 'Ditolak', lines: [{ item: 'PK-BOX-301', qty: 50 }] },
  ]
  mrSeed.forEach((m, i) => {
    const ts = new Date(TODAY.getTime() - (i + 1) * 5 * 36e5).toISOString()
    state.mrs.push({
      no: `MR-${ymd(TODAY)}-${pad(90 + i)}`, date: ts, need: dayStr(addDays(TODAY, 1 + (i % 2))), dept: m.dept, note: '', status: m.status, requester: 'Hendra Wijaya',
      lines: m.lines.map((l) => ({ ...l, issued: m.status === 'Selesai' ? l.qty : 0 })),
      log: [{ ts, by: 'Hendra Wijaya', act: 'Dibuat' }, ...(m.status !== 'Menunggu Approval' ? [{ ts, by: 'Budi Santoso', act: m.status === 'Ditolak' ? 'Ditolak: qty belum ada budget' : 'Disetujui' }] : [])],
    })
  })

  // transfer in transit contoh
  const fgItem = 'FG-BRK-501'
  const lot = fifoLots(fgItem, 'WH-FG')[0]
  if (lot) {
    const q = Math.min(100, lot.qty)
    const no = `TRF-${ymd(addDays(TODAY, -1))}-0001`
    move({ type: 'TRF-OUT', ref: no, item: fgItem, bin: lot.bin, lot: lot.lot, qty: -q, ts: addDays(TODAY, -1).toISOString(), user: 'Dewi Lestari' })
    state.transfers.push({ no, date: addDays(TODAY, -1).toISOString(), from: lot.bin, to: 'FG-SHP', fromWh: 'WH-FG', toWh: 'WH-FG', lines: [{ item: fgItem, lot: lot.lot, qty: q }], note: 'Persiapan kirim', user: 'Dewi Lestari', status: 'In Transit' })
  }

  // sesi opname yang sudah diposting
  state.opnames.push({ no: `STO-${ymd(addDays(TODAY, -14))}-0001`, date: addDays(TODAY, -14).toISOString(), wh: 'WH-SP', zone: 'Semua', note: 'Opname bulanan', status: 'Diposting', user: 'Budi Santoso', postedBy: 'Budi Santoso',
    rows: state.stock.filter((s) => s.wh === 'WH-SP').map((s, i) => ({ item: s.item, bin: s.bin, lot: s.lot, system: s.qty, count: s.qty - (i === 0 ? 2 : 0) })) })

  state.audit.push(
    { ts: '2026-12-14T08:12:00', user: 'Rina Kartika', action: 'Login', ref: '-' },
    { ts: '2026-12-13T15:02:00', user: 'Rina Kartika', action: 'Ubah role user Yoga → nonaktif', ref: 'yoga' },
    { ts: '2026-12-13T10:20:00', user: 'Budi Santoso', action: 'Approve MR', ref: `MR-${ymd(TODAY)}-0091` },
  )
}
seedData()

export const LEDGER_TYPES = {
  SALDO: { label: 'Saldo Awal', cls: 'gray' },
  GR: { label: 'Penerimaan', cls: 'green' },
  GI: { label: 'Pengeluaran', cls: 'red' },
  'TRF-OUT': { label: 'Transfer Keluar', cls: 'amber' },
  'TRF-IN': { label: 'Transfer Masuk', cls: 'blue' },
  ADJ: { label: 'Adjustment', cls: 'violet' },
}

export { TODAY, dayStr, addDays }
