<script setup>
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import { state, fmt, fmtDate, itemOf } from '../store'
import Code from '../components/Code.vue'
const route = useRoute()
const src = ref(route.query.gr ? 'gr' : 'stock'), gr = ref(route.query.gr || state.grs[0]?.no), wh = ref('WH-RM'), fmtCode = ref('qr'), copies = ref(1)
const picked = ref({})
const labels = computed(() => {
  let out = []
  if (src.value === 'gr') {
    const g = state.grs.find((x) => x.no === gr.value)
    out = (g?.lines || []).map((l) => ({ kind: 'item', item: l.item, lot: l.lot, qty: l.qty, bin: l.bin, ref: g.no, date: g.date }))
  } else if (src.value === 'stock') {
    out = state.stock.filter((s) => s.wh === wh.value && picked.value[s.item + s.lot + s.bin]).map((s) => ({ kind: 'item', item: s.item, lot: s.lot, qty: s.qty, bin: s.bin, ref: 'REPRINT', date: s.inDate }))
  } else out = state.bins.filter((b) => b.wh === wh.value).map((b) => ({ kind: 'bin', bin: b.code, wh: b.wh }))
  return out.flatMap((l) => Array.from({ length: copies.value }, () => l))
})
const payload = (l) => l.kind === 'bin' ? `BIN|${l.bin}` : `ITM|${l.item}|${l.lot}|${l.qty}`
const printNow = () => window.print()
const stockRows = computed(() => state.stock.filter((s) => s.wh === wh.value))
</script>
<template>
  <div class="page-head noprint">
    <div><h1>Label Barcode / QR</h1><p>Label item per lot dan label lokasi rak, siap dicetak ke printer label.</p></div>
    <button class="btn primary" @click="printNow" :disabled="!labels.length">Cetak {{ labels.length }} label</button>
  </div>
  <div class="grid noprint" style="grid-template-columns: 340px 1fr; align-items: start">
    <div class="card card-b" style="display:flex; flex-direction:column; gap:12px">
      <div class="field"><label>Sumber</label><select v-model="src"><option value="gr">Dari Goods Receipt</option><option value="stock">Cetak ulang dari stok</option><option value="bin">Label lokasi rak</option></select></div>
      <div class="field" v-if="src === 'gr'"><label>No. GR</label><select v-model="gr"><option v-for="g in state.grs.slice(0, 40)" :key="g.no">{{ g.no }}</option></select></div>
      <div class="field" v-else><label>Gudang</label><select v-model="wh"><option v-for="w in state.warehouses" :key="w.code" :value="w.code">{{ w.name }}</option></select></div>
      <div class="grid g2"><div class="field"><label>Jenis kode</label><select v-model="fmtCode"><option value="qr">QR Code</option><option value="bar">Barcode 128</option></select></div>
        <div class="field"><label>Salinan</label><input type="number" min="1" max="5" v-model.number="copies" /></div></div>
      <div v-if="src === 'stock'" class="scroll" style="max-height:300px; border:1px solid var(--border); border-radius:8px">
        <label v-for="s in stockRows" :key="s.item + s.lot + s.bin" class="pk"><input type="checkbox" v-model="picked[s.item + s.lot + s.bin]" style="height:auto" /><span><b>{{ s.item }}</b> · {{ s.lot }}<br><small class="muted">{{ s.bin }} · {{ fmt(s.qty) }}</small></span></label>
      </div>
      <p class="muted" style="margin:0; font-size:12.5px">Isi kode: <span class="mono">ITM|kode|lot|qty</span> atau <span class="mono">BIN|lokasi</span>, dibaca oleh PDA.</p>
    </div>
    <div class="sheet-wrap"><div class="sheet"><template v-for="(l, i) in labels" :key="i">
      <div class="lbl" v-if="l.kind === 'item'">
        <div class="lt"><b>{{ itemOf(l.item).name }}</b><span class="mono">{{ l.item }}</span></div>
        <div class="lc"><Code :value="payload(l)" :type="fmtCode" :size="fmtCode === 'qr' ? 78 : 60" /></div>
        <div class="lf"><span>LOT <b class="mono">{{ l.lot }}</b></span><span>QTY <b>{{ fmt(l.qty) }} {{ itemOf(l.item).uom }}</b></span><span>{{ fmtDate(l.date) }}</span><span class="mono">{{ l.bin }}</span></div>
      </div>
      <div class="lbl bin" v-else><div class="lc"><Code :value="payload(l)" :type="fmtCode" :size="fmtCode === 'qr' ? 90 : 60" /></div><b class="mono big">{{ l.bin }}</b></div>
    </template><div v-if="!labels.length" class="empty">Pilih data untuk dicetak</div></div></div>
  </div>
  <div class="print-only"><div class="sheet"><template v-for="(l, i) in labels" :key="'p' + i">
    <div class="lbl" v-if="l.kind === 'item'"><div class="lt"><b>{{ itemOf(l.item).name }}</b><span class="mono">{{ l.item }}</span></div><div class="lc"><Code :value="payload(l)" :type="fmtCode" :size="78" /></div><div class="lf"><span>LOT <b>{{ l.lot }}</b></span><span>QTY <b>{{ fmt(l.qty) }} {{ itemOf(l.item).uom }}</b></span><span>{{ fmtDate(l.date) }}</span><span>{{ l.bin }}</span></div></div>
    <div class="lbl bin" v-else><div class="lc"><Code :value="payload(l)" :type="fmtCode" :size="90" /></div><b class="mono big">{{ l.bin }}</b></div>
  </template></div></div>
</template>
<style scoped>
.pk { display: flex; gap: 8px; padding: 8px 10px; border-bottom: 1px solid var(--border); font-size: 12.5px; cursor: pointer; }
.sheet-wrap { background: #e9ebee; border-radius: var(--radius); padding: 20px; min-height: 400px; }
.sheet { display: grid; grid-template-columns: repeat(auto-fill, 300px); gap: 12px; }
.lbl { width: 300px; height: 150px; background: #fff; border: 1px solid #222; border-radius: 4px; padding: 8px 10px; display: grid; grid-template-columns: 1fr auto; grid-template-rows: auto 1fr; gap: 4px 10px; color: #000; }
.lt { display: flex; flex-direction: column; font-size: 12px; } .lt b { font-size: 13px; line-height: 1.2; }
.lc { grid-row: 1 / 3; grid-column: 2; display: grid; place-items: center; } .lc :deep(svg) { max-width: 150px; }
.lf { display: grid; grid-template-columns: 1fr 1fr; font-size: 11px; gap: 2px 8px; align-content: end; }
.lbl.bin { grid-template-columns: auto 1fr; align-items: center; } .lbl.bin .lc { grid-row: auto; grid-column: auto; } .big { font-size: 26px; }
.print-only { display: none; }
@media print {
  :global(.side), :global(.top), .noprint { display: none !important; }
  :global(.content) { padding: 0 !important; }
  .print-only { display: block; } .sheet { gap: 4mm; } .lbl { break-inside: avoid; }
}
</style>
