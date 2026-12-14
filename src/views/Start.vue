<script setup>
// Landing StockPilot-WMS: apa ini, fitur, alur satu lot, cakupan MVP, lalu ke /coba (pilih WMS web atau PDA).
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { state, itemOf, whOf, fmt, fmtTime, LEDGER_TYPES } from '../store'
import Mark from '../components/Mark.vue'
import Code from '../components/Code.vue'
const base = import.meta.env.BASE_URL

// papan pergerakan: data asli dari store demo
const rows = computed(() => state.ledger.filter((l) => l.type !== 'SALDO').slice(0, 8))
const open = ref(3)
const tone = { GR: 'ok', GI: 'out', 'TRF-OUT': 'move', 'TRF-IN': 'move', ADJ: 'adj' }

const stockValue = computed(() => state.stock.reduce((a, s) => a + s.qty * (itemOf(s.item)?.price || 0), 0))
const lots = computed(() => state.stock.filter((s) => s.lot && s.lot !== '-').length)
const fillOf = (wh) => {
  const bins = state.bins.filter((b) => b.wh === wh && !b.staging)
  const used = bins.filter((b) => state.stock.some((s) => s.bin === b.code)).length
  return { used, total: bins.length }
}
const slots = computed(() => state.warehouses.map((w) => ({ name: w.name, ...fillOf(w.code) })))
const fifo = computed(() => state.stock.filter((s) => s.item === 'RM-STL-001').sort((a, b) => a.inDate.localeCompare(b.inDate)).slice(0, 3))
const plusDays = (iso) => new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })

// entrance + shutter
const root = ref(null)
let io
onMounted(() => {
  io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -6% 0px' })
  root.value.querySelectorAll('.rise').forEach((el) => io.observe(el))
  requestAnimationFrame(() => root.value?.classList.add('ready'))
})
onBeforeUnmount(() => io?.disconnect())
</script>

<template>
  <div ref="root" class="land">
    <!-- ================= hero board ================= -->
    <header class="board hero">
      <router-link class="t logo" to="/start" aria-label="StockPilot"><Mark :size="30" color="#fff" /></router-link>
      <nav class="t links" aria-label="Bagian halaman">
        <a href="#fitur">Fitur</a><a href="#papan">Data</a><a href="#alur">Alur</a><a href="#mvp">Cakupan MVP</a>
      </nav>
      <router-link class="t act" to="/coba">Coba demo <span class="arrow" aria-hidden="true">→</span></router-link>

      <div class="t name"><h1 aria-label="StockPilot, WMS untuk gudang pabrik"><span>Stock</span><span>Pilot</span></h1></div>
      <figure class="t pic shutter"><img :src="base + 'img/arsip-gudang.webp'" width="946" height="723" alt="Foto arsip: gudang dengan rak dan peti barang"></figure>
      <figure class="t pic pic2"><img :src="base + 'img/arsip-rak.webp'" width="1004" height="663" alt="Foto arsip: lorong rak penuh kotak"></figure>
      <p class="t say dark">WMS web dan PDA scanner untuk gudang pabrik: stok per lot, dari barang datang sampai keluar ke produksi.</p>
      <p class="t say accent">Satu data untuk kantor dan lantai gudang. Scan di PDA, angkanya langsung berubah di web.</p>
    </header>

    <!-- ================= features mosaic ================= -->
    <section id="fitur" class="board feats" aria-labelledby="fitur-h">
      <div class="t h"><h2 id="fitur-h">Sepuluh modul, satu stok</h2></div>

      <div class="t f-s" data-ui>
        <div class="ui big"><small>Nilai persediaan</small><b>Rp {{ fmt(Math.round(stockValue / 1e6)) }} jt</b><small>{{ lots }} lot di {{ state.warehouses.length }} gudang</small></div>
        <p class="cap"><b>Stok real-time</b>Per item, lokasi, dan lot, dihitung dari setiap transaksi.</p>
      </div>

      <div class="t f-g" data-ui>
        <div class="ui slots">
          <div v-for="w in slots" :key="w.name" class="sl"><span>{{ w.name.replace('Gudang ', '') }}</span>
            <i v-for="n in w.total" :key="n" :class="{ on: n <= w.used }"></i></div>
        </div>
        <p class="cap"><b>Gudang dan rak</b>Denah lokasi dan isi tiap slot palet.</p>
      </div>

      <div class="t f-t" data-ui>
        <div class="ui status"><span class="blk amber">In Transit</span></div>
        <p class="cap"><b>Transfer</b>Antar gudang lewat status dalam perjalanan.</p>
      </div>

      <div class="t f-o" data-ui>
        <div class="ui fig">98,7<small>%</small></div>
        <p class="cap"><b>Stock opname</b>Snapshot, hitung, akurasi, posting selisih.</p>
      </div>

      <div class="t f-f" data-ui>
        <ol class="ui lots">
          <li v-for="(l, i) in fifo" :key="l.lot" :class="{ first: i === 0 }"><span>{{ l.lot }}</span><em>masuk {{ plusDays(l.inDate) }}</em></li>
        </ol>
        <p class="cap"><b>Barang keluar FIFO</b>Lot paling lama diambil dulu; selain itu wajib alasan.</p>
      </div>

      <div class="t f-m" data-ui>
        <div class="ui steps"><span class="done">Dibuat</span><span class="done">Disetujui</span><span class="now">Dikeluarkan</span></div>
        <p class="cap"><b>Material request</b>Produksi minta, atasan setuju, gudang keluarkan.</p>
      </div>

      <div class="t f-q" data-ui>
        <div class="ui label"><Code value="ITM|FG-BRK-501|L2612-041|50" :size="150" /><span>FG-BRK-501<br>Lot L2612-041 · 50 PCS</span></div>
        <p class="cap"><b>Label barcode dan QR</b>Per lot dan per rak, siap cetak.</p>
      </div>

      <div class="t f-a" data-ui>
        <div class="ui discs"><i>BS</i><i>AW</i><i>RK</i></div>
        <p class="cap"><b>Hak akses</b>Role × izin dan akses per gudang.</p>
      </div>

      <div class="t f-l" data-ui>
        <div class="ui bars"><i style="height:40%"></i><i style="height:72%"></i><i style="height:55%"></i><i style="height:90%"></i><i style="height:64%"></i></div>
        <p class="cap"><b>Laporan dan dashboard</b>Mutasi, aging, slow moving, ekspor CSV.</p>
      </div>

      <div class="t f-r" data-ui>
        <div class="ui po"><b>PO-2612-0103</b><span class="blk ok">Diterima</span></div>
        <p class="cap"><b>Barang masuk</b>Terima dari PO dengan lot dan kedaluwarsa.</p>
      </div>

      <div class="t f-c" data-ui>
        <div class="ui scan"><span>Scan lot…</span><i></i></div>
        <p class="cap"><b>PDA scanner</b>Terima, ambil, pindah, opname di lantai gudang.</p>
      </div>
    </section>

    <!-- ================= live board ================= -->
    <section id="papan" class="papan" aria-labelledby="papan-h">
      <h2 id="papan-h" class="rise">Pergerakan terakhir di gudang demo</h2>
      <div class="dep" data-ui role="list">
        <button v-for="(r, i) in rows" :key="r.id" type="button" role="listitem" class="row" :class="{ open: open === i }" :aria-expanded="open === i" @click="open = i">
          <span class="nm">{{ itemOf(r.item)?.name }}</span>
          <span class="c6">{{ r.lot !== '-' ? r.lot : '—' }}</span>
          <span class="c8 num">{{ r.qty > 0 ? '+' : '' }}{{ fmt(r.qty) }} {{ itemOf(r.item)?.uom }}</span>
          <span class="c10">{{ r.bin }}</span>
          <span class="st" :class="tone[r.type] || 'adj'">{{ LEDGER_TYPES[r.type]?.label }}</span>
          <span v-if="open === i" class="det">{{ r.ref }} · {{ whOf(r.wh)?.name }} · {{ fmtTime(r.ts) }} · oleh {{ r.user }}<br>{{ r.note || 'Tercatat otomatis dari transaksi.' }}</span>
        </button>
      </div>
    </section>

    <!-- ================= how it works ================= -->
    <section id="alur" class="alur" aria-labelledby="alur-h">
      <h2 id="alur-h" class="rise">Satu lot, dari dok ke produksi</h2>
      <div class="lotbar rise" data-ui>
        <div class="seg s1" style="flex-grow: 1.4"><b>Beberapa menit</b></div>
        <div class="seg s2" style="flex-grow: 6"><b>Hari sampai minggu</b></div>
        <div class="seg s3" style="flex-grow: 1.4"><b>Sekali scan</b></div>
        <div class="seg s4" style="flex-grow: 2"><b>Tiap periode</b></div>
      </div>
      <div class="legend rise">
        <p style="flex-grow: 1.4">Pertama, diterima dari PO, diberi lot dan label QR.</p>
        <p style="flex-grow: 6">Kedua, disimpan di rak; stoknya terlihat per lot dan per lokasi.</p>
        <p style="flex-grow: 1.4">Ketiga, diambil FIFO untuk material request.</p>
        <p style="flex-grow: 2">Lalu dihitung saat opname dan selisihnya diposting.</p>
      </div>
    </section>

    <!-- ================= MVP scope ================= -->
    <section id="mvp" class="mvp" aria-labelledby="mvp-h">
      <h2 id="mvp-h" class="rise">Cakupan MVP</h2>
      <div class="deck">
        <article class="mc c1 rise">
          <h3>Sudah bisa dicoba</h3>
          <p>Sepuluh modul berjalan di browser: stok, gudang, mutasi, GR, GI, transfer, opname, label, material request, laporan, hak akses.</p>
          <div class="foot"><span>WMS web + PDA</span><router-link to="/coba" class="tl">Coba →</router-link></div>
        </article>
        <article class="mc c2 rise">
          <h3>Satu pintu untuk stok</h3>
          <p>Saldo hanya berubah lewat transaksi, dan setiap transaksi tercatat di kartu stok beserta user dan waktunya.</p>
          <div class="foot"><span>Ledger + audit log</span><router-link to="/coba" class="tl">Lihat →</router-link></div>
        </article>
        <article class="mc c3 rise">
          <h3>Data demo</h3>
          <p>Demo memakai data contoh di memori: transaksi benar-benar mengubah stok, dan kembali ke awal saat halaman dimuat ulang.</p>
          <div class="foot"><span>Tanpa server</span><router-link to="/coba" class="tl">Coba →</router-link></div>
        </article>
        <article class="mc c1 rise">
          <h3>Tahap berikutnya</h3>
          <p>Backend dan database, login sungguhan, printer label, serta integrasi ke ERP atau akunting yang sudah dipakai.</p>
          <div class="foot"><span>Rencana</span><a href="#coba" class="tl">Diskusikan →</a></div>
        </article>
        <figure class="mc shot rise"><img :src="base + 'img/layar-dashboard.webp'" width="1440" height="900" alt="Layar dashboard StockPilot" loading="lazy"></figure>
      </div>
    </section>

    <!-- ================= CTA ================= -->
    <section id="coba" class="cta" aria-labelledby="cta-h">
      <figure class="side pic"><img :src="base + 'img/arsip-perakitan.webp'" width="978" height="651" alt="Foto arsip: jalur perakitan pabrik" loading="lazy"></figure>
      <div class="mid">
        <h2 id="cta-h">Coba dari layar mana pun</h2>
        <p>Pilih WMS web untuk kepala gudang atau PDA untuk staf. Datanya sama: scan di PDA, lihat hasilnya di web.</p>
        <router-link class="btn-c" to="/coba">Pilih tampilan demo <span class="arrow" aria-hidden="true">→</span></router-link>
      </div>
      <div class="quick">
        <router-link to="/login" class="q1"><b>WMS web</b><span>Kepala gudang, admin, manajemen</span></router-link>
        <router-link to="/pda?as=3" class="q2"><b>PDA scanner</b><span>Staf gudang di lantai</span></router-link>
      </div>
      <div class="side flat"></div>
    </section>

    <!-- ================= footer ================= -->
    <footer class="foot-b">
      <div class="blocks" aria-hidden="true">
        <i v-for="(h, i) in [70, 100, 62, 88, 76, 100, 58, 92, 80, 66]" :key="i" :style="{ height: h + '%' }" :class="'b' + (i % 3)">{{ 'STOCKPILOT'[i] }}</i>
      </div>
      <div class="cols">
        <ul><li><router-link to="/coba">Pilih demo</router-link></li><li><router-link to="/login">WMS web</router-link></li><li><router-link to="/pda?as=3">PDA scanner</router-link></li></ul>
        <ul><li><a href="#fitur">Fitur</a></li><li><a href="#alur">Alur</a></li><li><a href="#mvp">Cakupan MVP</a></li></ul>
        <p class="credits">Foto arsip: “C &amp; P Tel. Co” dan “Training assembly, VW Rabbits, New” oleh Library of Congress, <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a>; “Binders boxes shelves large archive”, <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a>; via <a href="https://www.rawpixel.com/">rawpixel</a>.</p>
      </div>
      <div class="last"><span>© 2026 StockPilot-WMS · prototipe demo</span><router-link class="btn-s" to="/coba">Coba demo</router-link></div>
    </footer>
  </div>
</template>

<style scoped>
.land {
  --g: 8px; --r: 8px;
  --tile: #e6ebe9; --tile-2: #dbe3e0; --ink: #131416; --paper: #f6f8f7; --muted: #4f5456;
  --acc: #1b6c80; --acc-ink: #fff; --acc-2: #2a8199; --acc-3: #155667;
  background: var(--paper); color: var(--ink); min-height: 100svh; overflow-x: clip; font-family: 'IBM Plex Sans', system-ui, sans-serif;
}
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.t { border-radius: var(--r); background: var(--tile); margin: 0; overflow: hidden; position: relative; }
a { color: inherit; }
.arrow { display: inline-block; transition: transform .2s; }
a:hover .arrow { transform: translateX(4px); }

/* ---------- hero board ---------- */
.board { display: grid; grid-template-columns: repeat(12, 1fr); gap: var(--g); padding: var(--g); }
.hero { grid-template-rows: 60px 1fr 1fr; height: max(100svh, 720px); }
.logo { grid-column: 1; background: var(--ink); display: grid; place-items: center; }
.links { grid-column: 2 / 11; display: flex; align-items: center; gap: 28px; padding-left: calc(50% - 8.33% - 4px); font-size: 15px; }
.links a { text-decoration: none; }
.links a:hover { text-decoration: underline; text-underline-offset: 4px; }
.act { grid-column: 11 / 13; background: var(--ink); color: #fff; display: flex; align-items: center; justify-content: space-between; padding: 0 20px; font-weight: 600; text-decoration: none; transition: background-color .2s; }
.act:hover { background: var(--acc); }
.name { grid-column: 1 / 7; grid-row: 2; display: flex; align-items: flex-end; padding: 24px; }
.name { background: #fff; }
.name h1 { margin: 0; font-size: clamp(84px, 10.4vw, 168px); font-weight: 600; letter-spacing: -.05em; line-height: .86; }
.name h1 span:not(.sr) { display: block; }
.name h1 span:nth-child(2) { color: var(--acc); }
.pic img { width: 100%; height: 100%; object-fit: cover; display: block; }
.hero .pic { grid-column: 7 / 13; grid-row: 2; }
.hero .pic2 { grid-column: 1 / 7; grid-row: 3; }
.say { margin: 0; padding: 24px; font-size: 24px; line-height: 1.3; font-weight: 500; }
.say.dark { grid-column: 7 / 10; grid-row: 3; background: var(--ink); color: #fff; }
.say.accent { grid-column: 10 / 13; grid-row: 3; background: var(--acc); color: var(--acc-ink); }

/* shutter on the first picture */
.shutter img { clip-path: inset(0 0 0 100%); transform: scale(1.12); }
.ready .shutter img { clip-path: inset(0 0 0 0); transform: none; transition: clip-path 1.1s cubic-bezier(.7,0,.2,1), transform 1.4s cubic-bezier(.2,.8,.2,1); }

/* ---------- features mosaic ---------- */
.feats { grid-template-rows: repeat(10, 104px); grid-template-areas:
  "h h h h h h s s s s s s" "h h h h h h s s s s s s"
  "g g g t t t s s s s s s" "g g g t t t s s s s s s"
  "g g g o o o f f f f f f" "g g g o o o f f f f f f"
  "m m m m m m q q q a a a" "m m m m m m q q q a a a"
  "l l l r r r q q q c c c" "l l l r r r q q q c c c"; padding-top: 0; }
.h { grid-area: h; background: #fff; padding: 24px; }
.h h2 { margin: 0; font-size: clamp(36px, 4vw, 60px); font-weight: 600; letter-spacing: -.03em; line-height: 1; max-width: 13ch; }
.f-s { grid-area: s; background: var(--ink); color: #fff; }
.f-g { grid-area: g; } .f-t { grid-area: t; background: var(--tile-2); } .f-o { grid-area: o; background: var(--acc); color: #fff; }
.f-f { grid-area: f; background: #fff; } .f-m { grid-area: m; background: var(--tile-2); } .f-q { grid-area: q; background: #fff; }
.f-a { grid-area: a; background: var(--acc-3); color: #fff; } .f-l { grid-area: l; } .f-r { grid-area: r; background: #fff; } .f-c { grid-area: c; background: var(--ink); color: #fff; }
.cap { position: absolute; left: 20px; bottom: 18px; right: 20px; margin: 0; font-size: 15px; line-height: 1.35; z-index: 1; }
.cap b { display: block; font-size: 18px; font-weight: 600; margin-bottom: 2px; }
.f-s .cap, .f-o .cap, .f-a .cap, .f-c .cap { color: #fff; }
.ui { position: absolute; }
.big { left: 24px; top: 20px; font-size: 18px; }
.big small { display: block; opacity: .75; font-size: 16px; }
.big b { display: block; font-size: clamp(64px, 8vw, 128px); font-weight: 600; letter-spacing: -.04em; line-height: 1; margin: 8px 0; white-space: nowrap; }
.slots { left: 20px; top: 20px; right: -60px; display: grid; gap: 14px; font-size: 15px; }
.sl { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }
.sl span { width: 100%; font-weight: 600; }
.sl i { width: 18px; height: 18px; border-radius: 3px; background: #c9d2cf; }
.sl i.on { background: var(--acc); }
.status { right: -30px; top: 24px; font-size: 40px; }
.blk { display: inline-block; padding: .2em .5em; border-radius: 6px; font-weight: 600; }
.blk.amber { background: #f2c94c; color: #3d2a00; }
.blk.ok { background: #1e7b4f; color: #fff; }
.fig { right: 20px; top: 6px; font-size: 96px; font-weight: 600; letter-spacing: -.05em; line-height: 1; }
.fig small { font-size: .45em; }
.lots { left: 24px; top: 20px; margin: 0; padding: 0; list-style: none; display: flex; gap: 10px; font-size: 20px; right: -120px; }
.lots li { padding: 12px 16px; border-radius: 8px; background: var(--tile); display: grid; }
.lots li.first { background: var(--acc); color: #fff; }
.lots em { font-style: normal; font-size: 15px; opacity: .8; }
.steps { left: 24px; top: 24px; display: flex; gap: 8px; font-size: 22px; right: -80px; }
.steps span { padding: 10px 16px; border-radius: 8px; background: #fff; }
.steps .done { background: var(--ink); color: #fff; }
.steps .now { background: var(--acc); color: #fff; }
.label { left: 24px; top: 24px; display: grid; gap: 12px; font-size: 15px; line-height: 1.35; }
.discs { right: 20px; top: 20px; display: flex; }
.discs i { width: 72px; height: 72px; border-radius: 50%; display: grid; place-items: center; font-style: normal; font-weight: 600; font-size: 24px; background: #fff; color: var(--ink); margin-left: -16px; border: 4px solid var(--acc-3); }
.bars { left: 24px; top: 20px; right: 24px; height: 70px; display: flex; align-items: flex-end; gap: 8px; }
.bars i { flex: 1; background: var(--acc); border-radius: 3px 3px 0 0; }
.po { left: 24px; top: 22px; display: grid; gap: 10px; justify-items: start; font-size: 20px; }
.scan { left: 20px; right: -40px; top: 24px; display: flex; align-items: center; justify-content: space-between; padding: 14px 18px; border-radius: 8px; background: #fff; color: #6b7173; font-size: 22px; }
.scan i { width: 34px; height: 4px; background: #c4242a; border-radius: 2px; animation: scan 1.6s ease-in-out infinite; }
@keyframes scan { 50% { transform: translateX(-60px); opacity: .5; } }

/* ---------- live board ---------- */
.papan { background: var(--ink); color: #fff; padding: 64px 12px 0; margin: 0 var(--g); border-radius: var(--r); position: relative; padding-bottom: 12px; }
.papan h2 { margin: 0 0 28px 12px; font-size: 24px; font-weight: 500; color: #c9d2cf; }
.dep { display: grid; gap: 4px; }
.row { all: unset; box-sizing: border-box; cursor: pointer; display: grid; grid-template-columns: 5fr 2fr 2fr 2fr 1.4fr; align-items: center; gap: 16px; min-height: 72px; padding: 0 20px; background: #22252a; border-radius: 4px; font-size: 26px; transition: background-color .2s; }
.row:hover { background: #2b2f35; }
.row:focus-visible { outline: 2px solid #f2c94c; }
.row .nm { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.row .num { font-variant-numeric: tabular-nums; text-align: right; }
.row .st { justify-self: end; font-size: 16px; font-weight: 600; padding: 8px 12px; border-radius: 4px; }
.st.ok { background: #1e7b4f; } .st.out { background: #c4242a; } .st.move { background: #f2c94c; color: #3d2a00; } .st.adj { background: #6b7173; }
.row.open { background: var(--acc); min-height: 216px; align-content: start; padding-top: 22px; grid-template-rows: auto 1fr; }
.row.open .nm { font-size: 40px; font-weight: 600; letter-spacing: -.02em; }
.det { grid-column: 1 / -1; align-self: end; padding-bottom: 22px; font-size: 17px; line-height: 1.5; opacity: .92; }

/* ---------- how it works ---------- */
.alur { padding: 140px calc(var(--g) + 16px) 120px; }
.alur h2 { margin: 0 0 64px; font-size: clamp(48px, 6.4vw, 104px); font-weight: 600; letter-spacing: -.04em; line-height: .95; max-width: 14ch; }
.lotbar { display: flex; gap: 6px; height: 22vh; min-height: 150px; }
.seg { min-width: 12%; border-radius: var(--r); padding: 20px; color: #fff; }
.seg b { font-size: clamp(20px, 2vw, 30px); font-weight: 600; }
.s1 { background: var(--ink); } .s2 { background: var(--acc); } .s3 { background: #c4242a; } .s4 { background: var(--acc-3); }
.legend { display: flex; gap: 6px; margin-top: 16px; }
.legend p { min-width: 12%; margin: 0; font-size: 17px; line-height: 1.45; max-width: 26ch; flex-basis: 0; }

/* ---------- MVP deck ---------- */
.mvp { padding: 40px 0 140px; }
.mvp h2 { margin: 0 24px 40px; font-size: clamp(48px, 4.2vw, 64px); font-weight: 600; letter-spacing: -.03em; }
.deck { display: grid; grid-template-columns: repeat(12, 1fr); gap: 8px; padding: 0 var(--g); }
.deck > :nth-child(-n+3) { grid-column: span 4; }
.deck > :nth-child(4) { grid-column: span 4; }
.deck > :nth-child(5) { grid-column: span 8; }
.mc { height: 340px; border-radius: var(--r); padding: 32px; display: flex; flex-direction: column; scroll-snap-align: start; margin: 0; }
.mc h3 { margin: 0; font-size: 30px; line-height: 1.1; font-weight: 600; }
.mc p { margin: 16px 0 0; font-size: 17px; line-height: 1.55; max-width: 46ch; }
.mc .foot { margin-top: auto; display: flex; justify-content: space-between; font-size: 16px; }
.mc .tl { font-weight: 600; text-decoration: none; }
.mc .tl:hover { text-decoration: underline; text-underline-offset: 4px; }
.c1 { background: #dbe8ec; } .c2 { background: #c8dde3; } .c3 { background: #b4d1d9; }
.mc.shot { padding: 0; overflow: hidden; background: var(--ink); }
.mc.shot img { width: 100%; height: 100%; object-fit: cover; object-position: left top; }

/* ---------- CTA ---------- */
.cta { display: grid; grid-template-columns: repeat(12, 1fr); gap: 12px; height: 360px; margin: 0 -40px; }
.cta .side { border-radius: var(--r); margin: 0; overflow: hidden; }
.cta .pic { grid-column: 1 / 3; }
.cta .flat { grid-column: 11 / 13; background: var(--ink); }
.cta .quick { grid-column: 8 / 11; display: grid; gap: 12px; }
.quick a { border-radius: var(--r); padding: 24px; display: flex; flex-direction: column; justify-content: flex-end; text-decoration: none; transition: transform .2s; }
.quick a:hover { transform: translateY(-3px); }
.quick b { font-size: 24px; font-weight: 600; } .quick span { font-size: 15px; opacity: .85; }
.q1 { background: var(--ink); color: #fff; } .q2 { background: #f2c94c; color: #3d2a00; }
.cta .mid { grid-column: 3 / 8; background: var(--acc); color: #fff; border-radius: var(--r); padding: 40px; display: flex; flex-direction: column; justify-content: center; align-items: flex-start; }
.cta h2 { margin: 0; font-size: 40px; font-weight: 600; letter-spacing: -.02em; line-height: 1.1; }
.cta p { margin: 14px 0 0; font-size: 17px; max-width: 52ch; }
.btn-c { margin-top: 26px; display: inline-flex; gap: 10px; align-items: center; height: 50px; padding: 0 22px; background: #fff; color: var(--ink); border-radius: 6px; font-weight: 600; text-decoration: none; transition: transform .2s; }
.btn-c:hover { transform: translateY(-2px); }

/* ---------- footer ---------- */
.foot-b { padding: 120px 32px 28px; }
.blocks { display: flex; gap: 4px; align-items: flex-end; height: 34svh; min-height: 200px; }
.blocks i { flex: 1; border-radius: 4px; font-style: normal; color: var(--paper); font-weight: 700; font-size: clamp(28px, 6vw, 96px); display: flex; align-items: flex-end; justify-content: center; padding-bottom: .1em; line-height: 1; }
.b0 { background: var(--ink); } .b1 { background: var(--acc); } .b2 { background: var(--acc-3); }
.cols { display: grid; grid-template-columns: 1fr 1fr 2fr; gap: 32px; margin-top: 56px; font-size: 15px; }
.cols ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; align-content: start; }
.cols a { text-decoration: none; } .cols a:hover { text-decoration: underline; text-underline-offset: 4px; }
.credits { margin: 0; color: var(--muted); line-height: 1.55; }
.credits a { color: var(--ink); text-decoration: underline; }
.last { display: flex; justify-content: space-between; align-items: center; margin-top: 48px; font-size: 15px; color: var(--muted); }
.btn-s { background: var(--ink); color: #fff; text-decoration: none; padding: 10px 16px; border-radius: 6px; font-weight: 600; }

/* entrances */
.rise { opacity: 0; transform: translateY(18px); }
.rise.in { opacity: 1; transform: none; transition: opacity .8s cubic-bezier(.2,.8,.2,1), transform .8s cubic-bezier(.2,.8,.2,1); }
@media (prefers-reduced-motion: reduce) {
  .rise, .shutter img { opacity: 1; transform: none; clip-path: none; }
  .scan i { animation: none; }
}

@media (max-width: 1100px) {
  .status { font-size: 26px; right: 12px; } .fig { font-size: 64px; } .big b { font-size: 64px; }
  .lots { font-size: 16px; } .steps { font-size: 17px; }
}
/* ---------- phone ---------- */
@media (max-width: 760px) {
  .land { --g: 6px; }
  .hero { grid-template-columns: 1fr 1fr; grid-template-rows: 56px 30svh auto auto auto; height: auto; }
  .logo { grid-column: 1; } .links { display: none; } .act { grid-column: 2; padding: 0 16px; }
  .name { grid-column: 1 / 3; grid-row: 2; padding: 18px; }
  .name h1 { font-size: 22vw; }
  .hero .pic { grid-column: 1 / 3; grid-row: 3; aspect-ratio: 4 / 3; }
  .say { font-size: 18px; padding: 18px; }
  .say.dark { grid-column: 1; grid-row: 4; } .say.accent { grid-column: 2; grid-row: 4; }
  .hero .pic2 { grid-column: 1 / 3; grid-row: 5; aspect-ratio: 4 / 3; }
  .feats { grid-template-columns: 1fr 1fr; grid-template-rows: none; grid-auto-rows: 28vw; grid-template-areas: "h h" "h h" "s s" "s s" "s s" "g t" "g t" "o f" "o f" "m m" "m m" "q a" "q a" "l r" "l r" "c c" "c c"; }
  .h h2 { font-size: 9vw; }
  .cap { left: 14px; right: 14px; bottom: 12px; font-size: 14px; } .cap b { font-size: 16px; }
  .ui { font-size: .8em; }
  .fig { font-size: 52px; } .status { font-size: 20px; top: 14px; right: 10px; } .lots { font-size: 15px; } .steps { font-size: 16px; }
  .discs i { width: 48px; height: 48px; font-size: 16px; }
  .label :deep(img) { width: 84px; height: 84px; }
  .label span { display: none; }
  .slots { gap: 8px; font-size: 13px; top: 14px; left: 14px; }
  .sl:nth-child(3) { display: none; }
  .sl i { width: 11px; height: 11px; }
  .papan { padding: 40px 8px 8px; }
  .papan h2 { font-size: 20px; margin-left: 8px; }
  .row { grid-template-columns: 1fr auto; min-height: 64px; font-size: 18px; padding: 0 14px; }
  .row .c6, .row .c8, .row .c10 { display: none; }
  .row.open { min-height: 200px; }
  .row.open .nm { font-size: 26px; white-space: normal; }
  .alur { padding: 96px 20px 80px; }
  .alur h2 { font-size: 11vw; }
  .lotbar { flex-direction: column; height: 70svh; }
  .seg { min-width: 0; min-height: 72px; }
  .legend { flex-direction: column; gap: 10px; }
  .legend p { max-width: none; font-size: 16px; }
  .mvp h2 { margin: 0 20px 28px; font-size: 10vw; }
  .deck { grid-template-columns: 1fr; padding: 0 var(--g); }
  .deck > * { grid-column: auto !important; }
  .mc { flex: none; height: auto; min-height: 260px; padding: 24px; }
  .mc h3 { font-size: 24px; }
  .mc.shot { min-height: 0; aspect-ratio: 16 / 10; }
  .cta { grid-template-columns: 1fr 1fr; grid-template-rows: auto auto 120px; height: auto; margin: 0 var(--g); }
  .cta .mid { grid-column: 1 / 3; grid-row: 1; padding: 28px 22px; }
  .cta .quick { grid-column: 1 / 3; grid-row: 2; grid-template-columns: 1fr 1fr; }
  .quick a { min-height: 120px; padding: 16px; } .quick b { font-size: 18px; }
  .cta h2 { font-size: 28px; }
  .cta .btn-c { width: 100%; justify-content: center; }
  .cta .pic { grid-column: 1; grid-row: 3; } .cta .flat { grid-column: 2; grid-row: 3; }
  .foot-b { padding: 80px 16px 24px; }
  .blocks { height: 22svh; min-height: 130px; }
  .blocks i { font-size: 7vw; }
  .cols { grid-template-columns: 1fr 1fr; }
  .credits { grid-column: 1 / 3; }
}
</style>
