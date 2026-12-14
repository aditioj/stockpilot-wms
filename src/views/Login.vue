<script setup>
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { state } from '../store'
import Wordmark from '../components/Wordmark.vue'
const router = useRouter(), route = useRoute()
const uid = ref(1)
function go(id) {
  state.currentUserId = id ?? uid.value
  const u = state.users.find((x) => x.id === state.currentUserId)
  router.push(route.query.next || (u.role === 'staff' ? '/' : '/'))
}
</script>
<template>
  <div class="wrap">
    <div class="panel">
      <div class="brand"><Wordmark :size="28" full /></div>
      <h1>Masuk</h1>
      <p class="muted">Mode demo: pilih user, menu yang tampil mengikuti hak aksesnya.</p>
      <div class="field"><label>User</label>
        <select v-model="uid"><option v-for="u in state.users.filter((x) => x.active)" :key="u.id" :value="u.id">{{ u.name }}, {{ state.roles.find((r) => r.id === u.role).name }}</option></select>
      </div>
      <div class="field"><label>Password</label><input type="password" value="demo-only" disabled /></div>
      <button class="btn primary full" @click="go()">Masuk</button>
      <button class="btn back" @click="router.push('/start')">← Pilih tampilan lain</button>
      <div class="sep">atau buka langsung</div>
      <div class="quick">
        <button class="btn" @click="go(2)">Dashboard Kepala Gudang</button>
        <button class="btn" @click="() => { state.currentUserId = 3; router.push('/pda') }">PDA Staff Gudang</button>
      </div>
    </div>
    <div class="art">
      <div class="art-in">
        <h2>Stok per rak dan lot, saat ini juga.</h2>
        <ul>
          <li>Penerimaan & pengeluaran berbasis scan</li>
          <li>FIFO otomatis per lot</li>
          <li>Transfer antar gudang dengan status in-transit</li>
          <li>Stock opname dengan posting selisih</li>
          <li>Hak akses per role & per gudang</li>
        </ul>
      </div>
    </div>
  </div>
</template>
<style scoped>
.wrap { min-height: 100vh; display: grid; grid-template-columns: 460px 1fr; }
.panel { padding: 56px 48px; display: flex; flex-direction: column; gap: 14px; background: var(--surface); justify-content: center; }
.brand { display: flex; align-items: center; gap: 10px; font-weight: 600; font-size: 17px; margin-bottom: 24px; }

h1 { font-size: 24px; }
.back { align-self: flex-start; border: 0; padding: 0; height: auto; color: var(--muted); font-weight: 500; } .back:hover { background: none; color: var(--text); } p { margin: 0 0 8px; }
.full { width: 100%; justify-content: center; height: 40px; margin-top: 6px; }
.sep { text-align: center; color: var(--muted); font-size: 12px; margin: 8px 0 0; }
.quick { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.quick .btn { justify-content: center; font-size: 12.5px; }
.art { background: var(--brand); color: #d9ecf0; display: grid; place-items: center; padding: 40px; }
.art-in { max-width: 460px; }
.art h2 { font-size: 32px; color: #fff; line-height: 1.15; font-weight: 600; letter-spacing: -.02em; margin: 0; }
.art ul { list-style: none; padding: 0; margin: 28px 0 0; font-size: 15px; } .art li { padding: 10px 0; border-top: 1px solid rgba(255,255,255,.18); }
@media (max-width: 900px) { .wrap { grid-template-columns: 1fr; } .art { display: none; } .panel { padding: 32px 20px; } }
</style>
