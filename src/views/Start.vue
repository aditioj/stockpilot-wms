<script setup>
// Landing StockPilot-WMS (gaya halaman produk B2B): mockup produk, kartu fitur -> dialog detail, peran, keunggulan,
// perangkat, implementasi, FAQ, ajakan coba. Tombol "Coba demo" -> /coba (pilih WMS web atau PDA).
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import Wordmark from '../components/Wordmark.vue'
import PdaFrame from '../components/PdaFrame.vue'
import Icon from '../components/Icon.vue'
import Check from '../components/Check.vue'
import BackHome from '../components/BackHome.vue'
import { NAV } from '../nav.js'

const base = import.meta.env.BASE_URL
const img = (n) => `${base}img/layar/${n}.webp`
const ic = Object.fromEntries(NAV.flatMap((g) => g.items).map((i) => [i.path, i.icon]))
const menuOpen = ref(false)

const feats = [
  { id: 'stok', path: '/inventory', t: 'Visibilitas stok real-time', s: 'Stok per item, rak, dan lot saat itu juga.', shot: 'inventory',
    p: ['Stok per item, per lokasi rak, dan per lot', 'On hand, sudah dialokasikan, dan dalam perjalanan dipisah', 'Kartu stok: setiap mutasi lengkap dengan user dan waktunya'] },
  { id: 'gr', path: '/receiving', t: 'Penerimaan barang (GR)', s: 'Terima dari PO, beri lot, langsung label.', shot: 'receiving',
    p: ['Terima dari PO outstanding, penuh atau sebagian', 'Isi nomor lot, tanggal kedaluwarsa, dan lokasi simpan', 'Cetak label QR langsung setelah barang diterima'] },
  { id: 'gi', path: '/issuing', t: 'Pengeluaran barang FIFO', s: 'Lot paling lama keluar lebih dulu.', shot: 'issuing',
    p: ['Alokasi lot otomatis: yang paling lama masuk keluar dulu', 'Untuk produksi, sample, atau keperluan lain', 'Stok tidak bisa minus; sistem menolak sebelum terjadi'] },
  { id: 'trf', path: '/transfer', t: 'Transfer stok', s: 'Antar rak dan antar gudang dengan status.', shot: 'transfer',
    p: ['Pindah antar rak dalam satu gudang langsung', 'Antar gudang lewat status dalam perjalanan', 'Gudang tujuan menerima dan mengonfirmasi qty'] },
  { id: 'opn', path: '/opname', t: 'Stock opname', s: 'Hitung, lihat akurasi, posting selisih.', shot: 'opname',
    p: ['Sesi per gudang atau zona dengan snapshot stok', 'Hitung lewat PDA, lihat akurasi dan nilai selisih', 'Selisih diposting sebagai adjustment yang tercatat'] },
  { id: 'wh', path: '/warehouse', t: 'Gudang dan lokasi rak', s: 'Denah rak dan isi tiap slot palet.', shot: 'warehouse',
    p: ['Banyak gudang, zona, dan lokasi rak', 'Denah rak dengan isi tiap slot palet', 'Tambah lokasi baru tanpa mengubah data lama'] },
  { id: 'lbl', path: '/labels', t: 'Label barcode dan QR', s: 'Label item per lot dan label rak.', shot: 'labels',
    p: ['Label item per lot dan label lokasi rak', 'Format QR atau Code128, siap cetak', 'Isi label langsung terbaca oleh PDA'] },
  { id: 'mr', path: '/mr', t: 'Material request', s: 'Produksi minta, atasan setuju, gudang keluarkan.', shot: 'mr',
    p: ['Dibuat produksi dengan tanggal butuh', 'Disetujui atau ditolak atasan, alasannya tercatat', 'Dikeluarkan gudang dengan aturan FIFO yang sama'] },
  { id: 'rpt', path: '/reports', t: 'Laporan dan dashboard', s: 'Posisi stok, mutasi, aging, slow moving.', shot: 'reports',
    p: ['Posisi stok, mutasi, aging, dan slow moving', 'Akurasi opname dan audit transaksi', 'Ekspor CSV dan cetak'] },
  { id: 'usr', path: '/users', t: 'User dan hak akses', s: 'Role, izin, dan akses per gudang.', shot: 'users', as: 1,
    p: ['Role dengan matriks izin yang bisa diubah', 'Akses per gudang untuk setiap user', 'Audit log untuk setiap perubahan'] },
  { id: 'pda', path: '/pda', t: 'PDA scanner', s: 'Terima, ambil, pindah, opname dengan scan.', shot: 'pda-menu', tall: true, as: 3,
    p: ['Menu besar untuk dipakai sambil berdiri di gudang', 'Ambil material FIFO; lot lain wajib alasan', 'Hasil scan langsung terlihat di WMS web'] },
  { id: 'dash', path: '/', t: 'Dashboard kepala gudang', s: 'Pekerjaan hari ini dalam satu layar.', shot: 'dashboard',
    p: ['Antrian kerja: PO jatuh tempo, MR menunggu, transfer masuk', 'Stok di bawah minimum dan lot mendekati kedaluwarsa', 'Isi lokasi rak per gudang dan pergerakan terakhir'] },
]

// dialog fitur
const dlg = ref(null)
const cur = ref(-1)
const f = computed(() => feats[cur.value])
let lastBtn = null
function openFeat(i, e) {
  lastBtn = e?.currentTarget || null
  cur.value = i
  nextTick(() => { if (!dlg.value.open) dlg.value.showModal() })
}
function closeFeat() { dlg.value?.close() }
function onClose() { cur.value = -1; lastBtn?.focus() }
const step = (d) => { cur.value = (cur.value + d + feats.length) % feats.length }
const tryLink = computed(() => f.value ? `${f.value.path}?as=${f.value.as || 2}` : '/coba')
watch(cur, (v) => { document.documentElement.style.overflow = v >= 0 ? 'hidden' : '' })
// muncul saat di-scroll
let io
onMounted(() => {
  io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -6% 0px' })
  document.querySelectorAll('.lp .rv, .lp .fcards > li, .lp .steps > li, .lp .head').forEach((el) => { el.classList.add('rv'); io.observe(el) })
  requestAnimationFrame(() => document.querySelector('.lp .hero')?.classList.add('ready'))
})
onBeforeUnmount(() => { document.documentElement.style.overflow = ''; io?.disconnect() })

const roles = [
  { id: 'kagud', t: 'Kepala gudang', shot: 'dashboard', h: 'Pekerjaan hari ini dalam satu layar',
    p: ['Antrian kerja: PO jatuh tempo, MR menunggu, transfer yang harus diterima', 'Stok di bawah minimum dan lot mendekati kedaluwarsa', 'Isi lokasi rak per gudang dan pergerakan terakhir'] },
  { id: 'staf', t: 'Staf gudang', shot: 'pda-menu', tall: true, h: 'Scan, bukan ketik',
    p: ['Terima barang dari PO, beri lot, cetak label', 'Ambil material dengan urutan FIFO', 'Pindah lokasi, hitung opname, dan cek stok dengan scan'] },
  { id: 'prod', t: 'Produksi', shot: 'mr', h: 'Minta material tanpa kertas',
    p: ['Buat material request per departemen dan tanggal butuh', 'Lihat status: menunggu, disetujui, dikeluarkan', 'Barang keluar sesuai FIFO, tercatat per lot'] },
  { id: 'mgmt', t: 'Manajemen', shot: 'reports', h: 'Angka yang bisa ditelusuri',
    p: ['Laporan posisi stok, mutasi, aging, slow moving', 'Akurasi opname dan nilai selisih', 'Setiap angka bisa dibuka sampai ke transaksinya'] },
]
const role = ref('kagud')
const curRole = computed(() => roles.find((r) => r.id === role.value))

const whys = [
  { t: 'Berbasis web', p: 'Dibuka dari browser di PC, tablet, atau PDA Android. Tidak perlu instal aplikasi di tiap komputer.', icon: ic['/'] },
  { t: 'Satu data, dua tampilan', p: 'WMS web untuk kantor dan tampilan PDA untuk lantai gudang memakai data yang sama, saat itu juga.', icon: ic['/pda'] },
  { t: 'Lot dan FIFO sejak awal', p: 'Setiap barang masuk punya lot. Barang keluar mengikuti urutan masuk, kecuali ada alasan yang dicatat.', icon: ic['/issuing'] },
  { t: 'Stok tidak berubah diam-diam', p: 'Saldo hanya berubah lewat transaksi, dan semuanya tercatat di kartu stok beserta user dan waktunya.', icon: ic['/movements'] },
  { t: 'Hak akses per peran', p: 'Kepala gudang, staf, produksi, dan manajemen hanya melihat menu dan gudang yang menjadi bagiannya.', icon: ic['/users'] },
  { t: 'Bisa disesuaikan', p: 'Dibangun untuk alur gudang manufaktur, jadi istilah, laporan, dan alurnya bisa mengikuti cara kerja Anda.', icon: ic['/warehouse'] },
]

const faqs = [
  { q: 'Apakah demo ini memakai data sungguhan?', a: 'Tidak. Demo memakai data contoh di browser Anda. Transaksi benar-benar mengubah stok dan kartu stok, lalu kembali ke awal saat halaman dimuat ulang.' },
  { q: 'Perangkat apa yang dibutuhkan untuk PDA?', a: 'Tampilan PDA berjalan di browser HP atau PDA Android. Scanner bawaan PDA bekerja seperti keyboard, jadi hasil scan langsung masuk ke kolom isian.' },
  { q: 'Bisa dipasang di server sendiri atau di cloud?', a: 'Keduanya bisa direncanakan. Versi produksi memakai backend dan database sendiri, ditempatkan di server kantor atau di cloud sesuai kebijakan perusahaan.' },
  { q: 'Apakah bisa terhubung ke ERP atau software akuntansi?', a: 'Integrasi direncanakan lewat API atau impor/ekspor data, menyesuaikan sistem yang sudah dipakai. Cakupannya dibahas saat analisis kebutuhan.' },
  { q: 'Bagaimana dengan data stok yang sudah ada?', a: 'Saldo awal per item, lokasi, dan lot diimpor dari Excel sebelum mulai dipakai, lalu dicocokkan dengan stock opname pertama.' },
  { q: 'Berapa lama implementasinya?', a: 'Tergantung jumlah gudang, modul, dan integrasi yang dibutuhkan. Jadwal dibuat setelah analisis kebutuhan.' },
]
const faqOpen = ref(0)

const steps = [
  ['Analisis kebutuhan', 'Memetakan alur gudang, dokumen, dan laporan yang dipakai sekarang.'],
  ['Konfigurasi', 'Gudang, lokasi rak, item, role, dan istilah disesuaikan.'],
  ['Migrasi data', 'Saldo awal per lot diimpor dan dicocokkan.'],
  ['Pelatihan', 'Kepala gudang, staf PDA, dan admin dilatih sesuai peran.'],
  ['Go-live', 'Dipakai penuh, dengan pendampingan di minggu-minggu awal.'],
]
</script>

<template>
  <div class="lp">
    <header class="nav">
      <div class="wrap navin">
        <router-link to="/start" class="brand" aria-label="StockPilot-WMS"><Wordmark :size="26" full /></router-link>
        <nav :class="{ open: menuOpen }" aria-label="Menu" @click="menuOpen = false">
          <a href="#fitur">Fitur</a><a href="#solusi">Solusi</a><a href="#keunggulan">Keunggulan</a><a href="#perangkat">Perangkat</a><a href="#faq">FAQ</a>
        </nav>
        <div class="navact">
          <router-link to="/coba" class="b primary">Coba demo</router-link>
          <button class="burger" type="button" :aria-expanded="menuOpen" aria-label="Buka menu" @click="menuOpen = !menuOpen"><span></span><span></span></button>
        </div>
      </div>
    </header>

    <!-- hero: copy + mockup produk -->
    <section class="hero">
      <div class="wrap heroin">
        <div class="copy">
          <h1><span>Warehouse</span> <span>Management System</span></h1>
          <p class="lead">Solusi Warehouse Management: kelola stok per lot secara real-time, dari barang datang, disimpan di rak, sampai keluar ke produksi. WMS web untuk kantor, PDA scanner untuk lantai gudang.</p>
          <ul class="ticks">
            <li><Check /> Barang keluar otomatis FIFO per lot</li>
            <li><Check /> Label barcode dan QR untuk item dan rak</li>
            <li><Check /> Stock opname dengan akurasi dan selisih</li>
          </ul>
          <div class="ctas">
            <router-link to="/coba" class="b light">Coba demo gratis</router-link>
            <a href="#fitur" class="b ghost">Lihat fitur</a>
          </div>
          <p class="note">Langsung di browser, tanpa daftar dan tanpa instalasi.</p>
        </div>
        <div class="visual">
          <div class="lap" aria-hidden="true"><div class="scr"><img :src="img('dashboard')" width="1440" height="900" alt=""></div><div class="lapbase"></div></div>
          <PdaFrame class="pda" aria-hidden="true"><img :src="img('pda-menu')" width="760" height="1400" alt=""></PdaFrame>
        </div>
      </div>
    </section>

    <section class="facts" aria-label="Ringkasan">
      <div class="wrap factsin">
        <div><b>10+</b><span>modul gudang dalam satu sistem</span></div>
        <div><b>2</b><span>tampilan: WMS web dan PDA</span></div>
        <div><b>Per lot</b><span>stok, FIFO, dan kedaluwarsa</span></div>
        <div><b>Web</b><span>tanpa instalasi di tiap komputer</span></div>
      </div>
    </section>

    <!-- fitur: kartu -> dialog -->
    <section id="fitur" class="sec alt">
      <div class="wrap">
        <div class="head"><h2>Fitur lengkap, dari barang masuk sampai keluar</h2><p>Pilih fitur untuk melihat layarnya dan apa saja yang bisa dilakukan.</p></div>
        <ul class="fcards">
          <li v-for="(x, i) in feats" :key="x.id">
            <button type="button" class="fcard" aria-haspopup="dialog" @click="openFeat(i, $event)">
              <span class="thumb" :class="{ tall: x.tall }"><img :src="img(x.shot)" alt="" loading="lazy"></span>
              <span class="fh"><Icon :d="ic[x.path]" :size="20" /><b>{{ x.t }}</b></span>
              <span class="fs">{{ x.s }}</span>
              <span class="more">Lihat detail <span aria-hidden="true">→</span></span>
            </button>
          </li>
        </ul>
      </div>
    </section>

    <dialog ref="dlg" class="fd" :aria-labelledby="f ? 'fd-h' : undefined" @close="onClose" @click.self="closeFeat">
      <div v-if="f" class="fdin">
        <div class="fdshot" :class="{ tall: f.tall }"><img :src="img(f.shot)" :alt="'Layar ' + f.t"></div>
        <div class="fdtext">
          <div class="fdtop"><Icon :d="ic[f.path]" :size="22" /><span>{{ cur + 1 }} dari {{ feats.length }}</span>
            <button type="button" class="x" aria-label="Tutup" @click="closeFeat">×</button></div>
          <h3 id="fd-h">{{ f.t }}</h3>
          <p class="fds">{{ f.s }}</p>
          <ul class="ticks dark"><li v-for="x in f.p" :key="x"><Check /> {{ x }}</li></ul>
          <div class="fdact">
            <router-link :to="tryLink" class="b primary">Coba fitur ini</router-link>
            <div class="nav2"><button type="button" class="b soft" @click="step(-1)" aria-label="Fitur sebelumnya">←</button><button type="button" class="b soft" @click="step(1)" aria-label="Fitur berikutnya">→</button></div>
          </div>
        </div>
      </div>
    </dialog>

    <!-- peran -->
    <section id="solusi" class="sec">
      <div class="wrap">
        <div class="head"><h2>Satu sistem untuk setiap peran di gudang</h2><p>Tiap orang melihat pekerjaan yang menjadi bagiannya, dari data yang sama.</p></div>
        <div class="tabs-r" role="tablist">
          <button v-for="r in roles" :key="r.id" type="button" role="tab" :aria-selected="role === r.id" :class="{ on: role === r.id }" @click="role = r.id">{{ r.t }}</button>
        </div>
        <div class="rolebox">
          <div class="rtext">
            <h3>{{ curRole.h }}</h3>
            <ul class="ticks dark"><li v-for="x in curRole.p" :key="x"><Check /> {{ x }}</li></ul>
            <router-link to="/coba" class="tl">Coba sebagai {{ curRole.t.toLowerCase() }} →</router-link>
          </div>
          <div class="rshot" :class="{ tall: curRole.tall }"><img :key="curRole.shot" :src="img(curRole.shot)" :alt="'Layar untuk ' + curRole.t" loading="lazy"></div>
        </div>
      </div>
    </section>

    <section id="keunggulan" class="sec alt">
      <div class="wrap">
        <div class="head"><h2>Mengapa StockPilot</h2><p>Dibangun untuk gudang manufaktur yang bekerja dengan lot, rak, dan permintaan produksi.</p></div>
        <div class="why">
          <article v-for="w in whys" :key="w.t" class="rv"><h3>{{ w.t }}</h3><p>{{ w.p }}</p></article>
        </div>
      </div>
    </section>

    <section id="perangkat" class="sec dark">
      <div class="wrap devin">
        <div>
          <h2>Bekerja dengan perangkat yang umum di gudang</h2>
          <p class="lead">Tidak perlu perangkat khusus untuk mulai. Yang dibutuhkan browser dan jaringan kantor.</p>
          <ul class="dev">
            <li><b>PC dan laptop</b><span>WMS web untuk kepala gudang, admin, dan manajemen</span></li>
            <li><b>PDA Android dengan scanner</b><span>hasil scan masuk langsung ke kolom isian</span></li>
            <li><b>HP atau tablet</b><span>tampilan PDA juga berjalan di browser biasa</span></li>
            <li><b>Printer label</b><span>label QR dan Code128 untuk item per lot dan lokasi rak</span></li>
          </ul>
        </div>
        <div class="devshot"><img :src="img('labels')" width="1440" height="900" alt="Layar label barcode dan QR" loading="lazy"></div>
      </div>
    </section>

    <section class="sec">
      <div class="wrap">
        <div class="head"><h2>Langkah implementasi</h2><p>Dari analisis sampai dipakai penuh, bertahap.</p></div>
        <ol class="steps">
          <li v-for="(s, i) in steps" :key="s[0]"><span class="n">{{ i + 1 }}</span><h3>{{ s[0] }}</h3><p>{{ s[1] }}</p></li>
        </ol>
      </div>
    </section>

    <section id="faq" class="sec alt">
      <div class="wrap faqin">
        <div class="head left"><h2>Pertanyaan yang sering diajukan</h2><p>Belum terjawab? Coba demonya dulu, lalu diskusikan kebutuhan gudang Anda.</p></div>
        <div class="faq">
          <div v-for="(q, i) in faqs" :key="q.q" class="qa">
            <button type="button" :aria-expanded="faqOpen === i" @click="faqOpen = faqOpen === i ? -1 : i"><span>{{ q.q }}</span><i aria-hidden="true">{{ faqOpen === i ? '−' : '+' }}</i></button>
            <p v-if="faqOpen === i">{{ q.a }}</p>
          </div>
        </div>
      </div>
    </section>

    <section class="cta">
      <div class="wrap ctain">
        <div><h2>Lihat sendiri cara kerjanya</h2><p>Pilih WMS web atau PDA scanner. Scan di PDA, lalu lihat stoknya berubah di web.</p></div>
        <div class="ctas"><router-link to="/coba" class="b light">Coba demo gratis</router-link><router-link to="/pda?as=3" class="b ghost">Buka tampilan PDA</router-link></div>
      </div>
    </section>

    <footer class="foot">
      <div class="wrap footin">
        <div><Wordmark :size="22" full /><p>WMS web dan PDA scanner untuk gudang manufaktur.</p></div>
        <div><h4>Produk</h4><a href="#fitur">Fitur</a><a href="#solusi">Solusi per peran</a><a href="#perangkat">Perangkat</a></div>
        <div><h4>Demo</h4><router-link to="/coba">Pilih tampilan</router-link><router-link to="/login">WMS web</router-link><router-link to="/pda?as=3">PDA scanner</router-link></div>
        <div><h4>Bantuan</h4><a href="#faq">FAQ</a><a href="#keunggulan">Keunggulan</a></div>
      </div>
      <div class="wrap copy2">© 2026 StockPilot-WMS · prototipe demo</div>
    </footer>
    <BackHome />
  </div>
</template>

<style scoped>
.lp {
  --navy: #0f2a33; --teal: #1b6c80; --teal-2: #155667; --teal-soft: #e3eff2; --ink: #131416; --muted: #5d5f60;
  --line: #e3e7e6; --paper: #ffffff; --alt: #f4f7f6;
  background: var(--paper); color: var(--ink); font-family: 'IBM Plex Sans', system-ui, sans-serif; overflow-x: clip;
}
.wrap { width: min(1200px, 100% - 48px); margin: 0 auto; }
a { color: inherit; }
h1, h2, h3, h4, p, ul, ol { margin: 0; }
ul, ol { padding: 0; list-style: none; }

.b { display: inline-flex; align-items: center; justify-content: center; height: 46px; padding: 0 22px; border: 0; border-radius: 8px; font: 600 15px/1 inherit; font-family: inherit; text-decoration: none; cursor: pointer; transition: background-color .2s, transform .2s, border-color .2s; }
.b:hover { transform: translateY(-1px); }
.b.primary { background: var(--teal); color: #fff; } .b.primary:hover { background: var(--teal-2); }
.b.light { background: #fff; color: var(--navy); } .b.light:hover { background: var(--teal-soft); }
.b.ghost { background: transparent; color: #fff; border: 1.5px solid rgba(255,255,255,.55); } .b.ghost:hover { border-color: #fff; }
.b.soft { background: var(--alt); color: var(--ink); width: 46px; padding: 0; font-size: 18px; } .b.soft:hover { background: var(--teal-soft); }
.tl { display: inline-block; margin-top: 22px; font-weight: 600; color: var(--teal); text-decoration: none; }
.tl:hover { text-decoration: underline; text-underline-offset: 4px; }

/* nav */
.nav { position: sticky; top: 0; z-index: 20; background: #fff; }
.navin { height: 68px; display: flex; align-items: center; gap: 32px; }
.brand { text-decoration: none; color: var(--ink); }
.nav nav { display: flex; gap: 26px; margin-left: auto; font-size: 15px; }
.nav nav a { text-decoration: none; color: var(--muted); } .nav nav a:hover { color: var(--ink); }
.navact { display: flex; align-items: center; gap: 10px; }
.burger { display: none; width: 42px; height: 42px; border: 0; background: var(--alt); border-radius: 8px; cursor: pointer; flex-direction: column; gap: 6px; align-items: center; justify-content: center; }
.burger span { width: 18px; height: 2px; background: var(--ink); }

/* hero */
.hero { background: var(--navy); color: #fff; padding: 72px 0 88px; overflow: hidden; }
.heroin { display: grid; grid-template-columns: 1fr 1.05fr; gap: 48px; align-items: center; }
.hero h1 { font-size: clamp(40px, 4.6vw, 68px); line-height: 1.02; letter-spacing: -.03em; font-weight: 600; }
.hero h1 span { display: block; white-space: nowrap; }
.lead { margin-top: 20px; font-size: 18px; line-height: 1.6; color: rgba(255,255,255,.84); max-width: 52ch; }
.ticks { margin-top: 24px; display: grid; gap: 10px; font-size: 16px; line-height: 1.45; }
.ticks li { display: flex; gap: 10px; align-items: flex-start; }
.ticks :deep(svg) { flex: 0 0 auto; margin-top: 3px; color: #7fd1c2; }
.ticks.dark :deep(svg) { color: var(--teal); }
.ctas { margin-top: 30px; display: flex; gap: 12px; flex-wrap: wrap; }
.note { margin-top: 14px; font-size: 14px; color: rgba(255,255,255,.7); }
.visual { position: relative; padding-bottom: 40px; }
.lap { margin-right: 70px; }
.scr { background: #1c1e20; border-radius: 12px 12px 0 0; padding: 10px; }
.scr img { display: block; width: 100%; height: auto; border-radius: 3px; }
.lapbase { height: 14px; margin: 0 -5%; background: #c9cdd0; border-radius: 0 0 12px 12px; }
.pda { position: absolute; right: 0; bottom: 0; width: 220px; scale: .73; transform-origin: right bottom; transform-box: border-box; }
.pda img { display: block; width: 100%; height: auto; }

/* facts */
.facts { background: #fff; }
.factsin { display: grid; grid-template-columns: repeat(4, 1fr); }
.factsin > div { padding: 28px 24px; display: grid; gap: 4px; }

.factsin b { font-size: 30px; font-weight: 600; color: var(--teal); letter-spacing: -.02em; }
.factsin span { font-size: 15px; color: var(--muted); }

/* sections */
.sec { padding: 96px 0; }
.sec.alt { background: var(--alt); }
.head { text-align: center; max-width: 720px; margin: 0 auto 44px; }
.head.left { text-align: left; margin: 0; }
.head h2, .devin h2, .ctain h2 { font-size: clamp(28px, 2.8vw, 40px); line-height: 1.15; letter-spacing: -.02em; font-weight: 600; }
.head p { margin-top: 14px; font-size: 17px; line-height: 1.6; color: var(--muted); }

/* feature cards */
.fcards { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
.fcard { all: unset; box-sizing: border-box; cursor: pointer; display: flex; flex-direction: column; height: 100%; background: #fff; border-radius: 14px; overflow: hidden; transition: transform .2s; }
.fcard:hover { transform: translateY(-3px); }
.fcard:focus-visible { outline: 2px solid var(--teal); outline-offset: 3px; }
.thumb { display: block; aspect-ratio: 16 / 10; overflow: hidden; background: #e9eeec; }
.thumb img { width: 100%; height: 100%; object-fit: cover; object-position: right top; display: block; transform: scale(1.3); transform-origin: 92% 6%; transition: transform .4s; }
.thumb.tall img { object-position: center 30%; transform: none; }
.fcard:hover .thumb img { transform: scale(1.36); }
.fcard:hover .thumb.tall img { transform: scale(1.05); }
.fh { display: flex; gap: 10px; align-items: center; padding: 18px 18px 0; }
.fh :deep(svg) { flex: 0 0 auto; color: var(--teal); }
.fh b { font-size: 16.5px; font-weight: 600; line-height: 1.3; }
.fs { padding: 8px 18px 0; font-size: 15px; line-height: 1.5; color: var(--muted); }
.more { margin-top: auto; padding: 14px 18px 18px; font-size: 14.5px; font-weight: 600; color: var(--teal); }

/* dialog */
.fd { border: 0; padding: 0; border-radius: 16px; width: min(1080px, calc(100vw - 32px)); max-height: calc(100svh - 32px); color: var(--ink); background: #fff; overflow: auto; }
.fd::backdrop { background: rgba(10, 24, 30, .6); }
.fd[open] { animation: pop .22s ease-out; }
@keyframes pop { from { opacity: 0; transform: translateY(12px) scale(.98); } }
.fdin { display: grid; grid-template-columns: 1.45fr 1fr; }
.fdshot { background: #e9eeec; padding: 24px; display: flex; align-items: center; justify-content: center; }
.fdshot img { display: block; width: 100%; height: auto; border-radius: 8px; }
.fdshot.tall img { width: auto; max-width: 260px; max-height: 70svh; }
.fdtext { padding: 26px 28px 28px; display: flex; flex-direction: column; }
.fdtop { display: flex; align-items: center; gap: 10px; color: var(--muted); font-size: 14px; }
.fdtop :deep(svg) { color: var(--teal); }
.x { margin-left: auto; width: 40px; height: 40px; border: 0; border-radius: 8px; background: var(--alt); font-size: 22px; line-height: 1; cursor: pointer; color: var(--ink); }
.x:hover { background: var(--teal-soft); }
.fdtext h3 { margin-top: 18px; font-size: 26px; line-height: 1.2; font-weight: 600; letter-spacing: -.01em; }
.fds { margin-top: 8px; font-size: 16px; color: var(--muted); }
.fdtext .ticks { margin-top: 20px; }
.fdact { margin-top: auto; padding-top: 28px; display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.nav2 { display: flex; gap: 8px; }

/* roles */
.tabs-r { display: flex; justify-content: center; gap: 8px; flex-wrap: wrap; margin-bottom: 32px; }
.tabs-r button { border: 0; background: var(--alt); color: var(--ink); font: 500 15px/1 inherit; font-family: inherit; padding: 12px 18px; border-radius: 999px; cursor: pointer; transition: background-color .2s; }
.tabs-r button:hover { background: var(--teal-soft); }
.tabs-r button.on { background: var(--teal); color: #fff; }
.rolebox { display: grid; grid-template-columns: .85fr 1.15fr; gap: 48px; align-items: center; background: var(--alt); border-radius: 16px; padding: 44px; }
.rtext h3 { font-size: 26px; line-height: 1.25; font-weight: 600; letter-spacing: -.01em; }
.rshot img, .devshot img { display: block; width: 100%; height: auto; border-radius: 10px; background: #fff; }
.rshot.tall { display: flex; justify-content: center; }
.rshot.tall img { width: 240px; }

/* why */
.why { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
.why article { padding: 4px 0 0; }
.why :deep(svg) { color: var(--teal); }
.why h3 { font-size: 19px; font-weight: 600; padding-top: 14px; border-top: 3px solid var(--teal); display: inline-block; }
.why p { margin-top: 8px; font-size: 15.5px; line-height: 1.6; color: var(--muted); }

/* devices */
.sec.dark { background: var(--navy); color: #fff; }
.devin { display: grid; grid-template-columns: 1fr 1.1fr; gap: 56px; align-items: center; }
.dev { margin-top: 28px; display: grid; gap: 18px; }
.dev li { display: grid; gap: 2px; padding-left: 16px; border-left: 3px solid #7fd1c2; }
.dev b { font-size: 17px; font-weight: 600; } .dev span { font-size: 15px; color: rgba(255,255,255,.75); }

/* steps */
.steps { display: grid; grid-template-columns: repeat(5, 1fr); gap: 16px; }
.steps li { padding: 24px 20px; border-radius: 14px; background: var(--alt); }
.steps .n { display: inline-grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: var(--teal); color: #fff; font-weight: 600; font-size: 15px; }
.steps h3 { margin-top: 16px; font-size: 17px; font-weight: 600; }
.steps p { margin-top: 6px; font-size: 15px; line-height: 1.55; color: var(--muted); }

/* faq */
.faqin { display: grid; grid-template-columns: .8fr 1.2fr; gap: 56px; align-items: start; }
.faq { display: grid; gap: 10px; }
.qa { background: #fff; border-radius: 12px; }
.qa button { all: unset; box-sizing: border-box; width: 100%; display: flex; justify-content: space-between; gap: 16px; padding: 20px 22px; cursor: pointer; font-weight: 600; font-size: 16px; }
.qa button:focus-visible { outline: 2px solid var(--teal); border-radius: 12px; }
.qa i { font-style: normal; color: var(--teal); font-size: 22px; line-height: 1; }
.qa p { padding: 0 22px 20px; font-size: 15.5px; line-height: 1.65; color: var(--muted); }

/* cta */
.cta { background: var(--teal); color: #fff; padding: 64px 0; }
.ctain { display: flex; justify-content: space-between; align-items: center; gap: 32px; flex-wrap: wrap; }
.ctain p { margin-top: 10px; font-size: 17px; color: rgba(255,255,255,.88); max-width: 56ch; }
.ctain .ctas { margin-top: 0; }

/* footer */
.foot { background: var(--navy); color: rgba(255,255,255,.8); padding: 56px 0 28px; font-size: 15px; }
.footin { display: grid; grid-template-columns: 2fr 1fr 1fr 1fr; gap: 32px; }
.footin :deep(.wm) { color: #fff; }
.footin p { margin-top: 12px; max-width: 34ch; line-height: 1.55; }
.footin h4 { color: #fff; font-size: 15px; font-weight: 600; margin-bottom: 12px; }
.footin a { display: block; text-decoration: none; padding: 4px 0; } .footin a:hover { color: #fff; }
.copy2 { margin-top: 40px; padding-top: 20px;  font-size: 14px; color: rgba(255,255,255,.6); }

/* gerak */
.rv { opacity: 0; transform: translateY(16px); }
.rv.in { opacity: 1; transform: none; transition: opacity .7s cubic-bezier(.2,.8,.2,1), transform .7s cubic-bezier(.2,.8,.2,1); }
.fcards > li:nth-child(4n+2).in { transition-delay: .06s; } .fcards > li:nth-child(4n+3).in { transition-delay: .12s; } .fcards > li:nth-child(4n+4).in { transition-delay: .18s; }
.hero .copy > *, .hero .lap, .hero .pda { opacity: 0; transform: translateY(18px); }
.hero.ready .copy > *, .hero.ready .lap, .hero.ready .pda { opacity: 1; transform: none; transition: opacity .8s cubic-bezier(.2,.8,.2,1), transform .8s cubic-bezier(.2,.8,.2,1); }
.hero.ready .copy > :nth-child(2) { transition-delay: .08s; } .hero.ready .copy > :nth-child(n+3) { transition-delay: .16s; }
.hero.ready .lap { transition-delay: .2s; } .hero.ready .pda { transition-delay: .4s; }
@media (prefers-reduced-motion: reduce) {
  .b, .fcard, .thumb img { transition: none; } .fd[open] { animation: none; }
  .rv, .hero .copy > *, .hero .lap, .hero .pda { opacity: 1; transform: none; }
}

@media (max-width: 1000px) {
  .heroin { grid-template-columns: 1fr; }
  .visual { max-width: 640px; }
  .fcards { grid-template-columns: repeat(3, 1fr); }
  .fdin { grid-template-columns: 1fr; }
  .why { grid-template-columns: 1fr 1fr; }
  .steps { grid-template-columns: 1fr 1fr; }
  .devin, .faqin { grid-template-columns: 1fr; gap: 36px; }
  .footin { grid-template-columns: 1fr 1fr; }
}
@media (max-width: 760px) {
  .wrap { width: calc(100% - 32px); }
  .nav nav { display: none; position: absolute; top: 68px; left: 0; right: 0; background: #fff; flex-direction: column; gap: 0; padding: 8px 16px 16px; }
  .nav nav.open { display: flex; }
  .nav nav a { padding: 12px 0; font-size: 16px; color: var(--ink); }
  .burger { display: flex; }
  .navact .b { height: 42px; padding: 0 14px; }
  .hero { padding: 48px 0 56px; }
  .hero h1 { font-size: 9.4vw; }
  .ctas .b { flex: 1 1 100%; }
  .lap { margin-right: 48px; }
  .pda { scale: .5; }
  .factsin { grid-template-columns: 1fr 1fr; }
  .factsin > div { padding: 20px 8px; }

  .factsin b { font-size: 24px; }
  .sec { padding: 64px 0; }
  .head { margin-bottom: 28px; text-align: left; }
  .fcards { grid-template-columns: 1fr 1fr; gap: 10px; }
  .fh { padding: 12px 12px 0; } .fh b { font-size: 15px; } .fh :deep(svg) { display: none; }
  .fs { display: none; }
  .more { padding: 10px 12px 14px; font-size: 14px; }
  .fd { width: calc(100vw - 16px); max-height: calc(100svh - 16px); }
  .fdshot { padding: 12px; }
  .fdshot.tall img { max-height: 46svh; }
  .fdtext { padding: 18px; }
  .fdtext h3 { font-size: 22px; margin-top: 12px; }
  .fdact .b.primary { flex: 1; }
  .tabs-r { justify-content: flex-start; overflow-x: auto; flex-wrap: nowrap; scrollbar-width: none; }
  .tabs-r button { flex: 0 0 auto; }
  .rolebox { grid-template-columns: 1fr; padding: 24px; gap: 24px; }
  .rtext h3 { font-size: 22px; }
  .why, .steps { grid-template-columns: 1fr; }
  .footin > div:first-child { grid-column: 1 / -1; }
}
</style>
