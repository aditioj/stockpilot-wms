<script setup>
// Halaman pilih demo (setelah landing /start): pilih coba WMS web (laptop) atau PDA (HP). Layar di dalam mockup = aplikasi asli, diperkecil.
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { state } from '../store'
import Wordmark from '../components/Wordmark.vue'
import PdaFrame from '../components/PdaFrame.vue'
import BackHome from '../components/BackHome.vue'

const router = useRouter()
const lap = ref(null), pda = ref(null)
const lapScale = ref(0.4), pdaScale = ref(0.5)
let ro
onMounted(() => {
  ro = new ResizeObserver(() => {
    if (lap.value) lapScale.value = lap.value.clientWidth / 1440
    if (pda.value) pdaScale.value = pda.value.clientWidth / 380
  })
  lap.value && ro.observe(lap.value)
  pda.value && ro.observe(pda.value)
})
onBeforeUnmount(() => ro?.disconnect())

function goWeb() { router.push('/login') }
function goPda() { state.currentUserId = 3; router.push('/pda') }
</script>

<template>
  <div class="start">
    <header class="top">
      <router-link class="brand" to="/start" aria-label="Kembali ke halaman StockPilot"><Wordmark :size="28" full /></router-link>
    </header>

    <main class="wrap">
      <div class="intro">
        <h1>Coba dari layar mana?</h1>
        <p>Dua tampilan, satu data. Transaksi dari PDA langsung terlihat di WMS web.</p>
      </div>

      <div class="choices">
        <section class="choice web">
          <button class="device-btn" aria-label="Coba WMS web" @click="goWeb">
            <div class="laptop">
              <div class="lid"><div ref="lap" class="screen">
                <iframe src="#/?as=2&embed=1" tabindex="-1" aria-hidden="true" title="Pratinjau WMS web" :style="{ transform: `scale(${lapScale})` }" />
              </div></div>
              <div class="base" />
            </div>
          </button>
          <div class="cap">
            <div><h2>WMS web</h2><p>Untuk kepala gudang, admin, dan manajemen: stok real-time, GR, GI, transfer, opname, material request, label, laporan, hak akses.</p></div>
            <button class="btn primary" @click="goWeb">Coba WMS web</button>
          </div>
        </section>

        <section class="choice hand">
          <button class="device-btn" aria-label="Coba PDA scanner" @click="goPda">
            <PdaFrame class="phone"><div ref="pda" class="pscreen">
              <iframe src="#/pda?as=3&embed=1" tabindex="-1" aria-hidden="true" title="Pratinjau PDA" :style="{ transform: `scale(${pdaScale})` }" />
            </div></PdaFrame>
          </button>
          <div class="cap">
            <div><h2>PDA scanner</h2><p>Untuk staff gudang: terima, ambil, pindah, opname, cek stok dengan scan barcode/QR.</p></div>
            <button class="btn primary" @click="goPda">Coba PDA</button>
          </div>
        </section>
      </div>
    </main>
    <BackHome />
  </div>
</template>

<style scoped>
.start { min-height: 100vh; background: var(--bg); display: flex; flex-direction: column; }
.top { height: 56px; display: flex; align-items: center; padding: 0 32px; }
.brand { display: flex; align-items: center; gap: 10px; font-weight: 600; font-size: 16px; color: inherit; text-decoration: none; }
.wrap { flex: 1; width: 100%; max-width: 1184px; margin: 0 auto; padding: 16px 32px 40px; display: flex; flex-direction: column; gap: 32px; }
.intro h1 { font-size: 32px; letter-spacing: -.02em; }
.intro p { margin: 8px 0 0; font-size: 16px; color: var(--muted); }

.choices { display: grid; grid-template-columns: minmax(0, 2.5fr) minmax(0, 1fr); grid-template-rows: auto auto; column-gap: 56px; row-gap: 24px; max-width: 1120px; }
.choice { display: grid; grid-row: span 2; grid-template-rows: subgrid; align-items: end; }
.choice .cap { align-self: start; }
.device-btn { border: 0; background: none; padding: 0; cursor: pointer; display: block; width: 100%; transition: transform .2s; }
.device-btn:hover { transform: translateY(-4px); }
.device-btn:focus-visible { outline: 2px solid var(--brand); outline-offset: 8px; border-radius: 12px; }

/* laptop */
.laptop { width: 100%; }
.lid { background: #1c1e20; border-radius: 14px 14px 0 0; padding: 14px 14px 18px; }
.screen { position: relative; aspect-ratio: 1440 / 900; overflow: hidden; background: #fff; border-radius: 3px; }
.base { height: 16px; margin: 0 -5%; background: #c9cdd0; border-radius: 0 0 14px 14px; position: relative; }
.base::after { content: ''; position: absolute; left: 50%; top: 0; width: 16%; height: 6px; transform: translateX(-50%); background: #b3b8bc; border-radius: 0 0 8px 8px; }

/* PDA */
.phone { width: 100%; max-width: 250px; margin: 12px auto 0; }
.pscreen { position: relative; aspect-ratio: 380 / 660; overflow: hidden; background: #f3f4f6; }

iframe { position: absolute; top: 0; left: 0; border: 0; transform-origin: 0 0; pointer-events: none; }
.screen iframe { width: 1440px; height: 900px; }
.pscreen iframe { width: 380px; height: 660px; }

.cap { display: flex; justify-content: space-between; align-items: flex-end; gap: 20px; }
.cap h2 { font-size: 18px; }
.cap p { margin: 6px 0 0; color: var(--muted); max-width: 520px; line-height: 1.5; }
.cap .btn { height: 40px; padding: 0 18px; font-size: 14px; flex-shrink: 0; }
.hand .cap { flex-direction: column; align-items: stretch; }
.hand .cap .btn { justify-content: center; }

@media (max-width: 900px) {
  .choices { grid-template-columns: 1fr; row-gap: 20px; }
  .choice { grid-row: auto; display: flex; flex-direction: column; gap: 20px; margin-bottom: 36px; }
  .phone { max-width: 260px; }
  .cap { flex-direction: column; align-items: stretch; } .cap .btn { justify-content: center; }
  .intro h1 { font-size: 26px; }
  .wrap { padding: 16px 16px 40px; } .top { padding: 0 16px; }
}
@media (prefers-reduced-motion: reduce) { .device-btn { transition: none; } .device-btn:hover { transform: none; } }
</style>
