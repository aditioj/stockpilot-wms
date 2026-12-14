<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { NAV } from './nav.js'
import { state, currentUser, currentRole, can } from './store'
import Icon from './components/Icon.vue'
import Wordmark from './components/Wordmark.vue'

const route = useRoute()
const router = useRouter()
const allowed = (p) => (Array.isArray(p) ? p.some(can) : can(p))
const nav = computed(() => NAV.map((g) => ({ ...g, items: g.items.filter((i) => allowed(i.perm)) })).filter((g) => g.items.length))
const permitted = computed(() => !route.meta.perm || allowed(route.meta.perm))
// hitungan hanya pada antrian yang butuh tindakan
const counts = computed(() => ({
  '/mr': state.mrs.filter((m) => (m.status === 'Menunggu Approval' && can('mr.approve')) || (m.status === 'Disetujui' && can('gi'))).length,
  '/transfer': state.transfers.filter((t) => t.status === 'In Transit').length,
  '/receiving': state.pos.filter((p) => p.status !== 'Selesai').length,
}))
const menu = ref(false)
watch(() => route.path, () => (menu.value = false))
const initials = (n) => n.split(' ').map((x) => x[0]).slice(0, 2).join('')
function switchUser(e) { state.currentUserId = +e.target.value }
function logout() { state.currentUserId = null; router.push('/login') }
</script>

<template>
  <router-view v-if="route.meta.bare" />
  <div v-else class="shell">
    <div v-if="menu" class="scrim" @click="menu = false" />
    <aside class="side" :class="{ open: menu }">
      <div class="logo"><Wordmark /></div>
      <div class="scope">PT Demo Manufaktur</div>
      <nav>
        <div v-for="g in nav" :key="g.group" class="grp">
          <div class="gl">{{ g.group }}</div>
          <router-link v-for="i in g.items" :key="i.path" :to="i.path" :target="i.external ? '_blank' : null" class="nl" :class="{ on: route.path === i.path }">
            <Icon :d="i.icon" :size="16" /> <span>{{ i.name }}</span>
            <small v-if="counts[i.path]" class="cnt">{{ counts[i.path] }}</small>
          </router-link>
        </div>
      </nav>
      <div class="me" v-if="currentUser">
        <span class="av">{{ initials(currentUser.name) }}</span>
        <div><b>{{ currentUser.name }}</b><small>{{ currentRole?.name }}</small></div>
        <button class="out" title="Keluar" aria-label="Keluar" @click="logout"><Icon d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3" :size="16" /></button>
      </div>
    </aside>
    <div class="main">
      <header class="top">
        <button class="burger" aria-label="Buka menu" @click="menu = true"><Icon d="M4 6h16M4 12h16M4 18h16" /></button>
        <b class="ptitle">{{ route.meta.title }}</b>
        <label class="demo">Demo sebagai
          <select :value="state.currentUserId" @change="switchUser">
            <option v-for="u in state.users.filter((x) => x.active)" :key="u.id" :value="u.id">{{ u.name }} · {{ state.roles.find((r) => r.id === u.role).name }}</option>
          </select>
        </label>
      </header>
      <main class="sheet">
        <div class="content">
          <router-view v-if="permitted" :key="route.path + state.currentUserId" />
          <div v-else class="lock"><h1>Akses ditolak</h1><p class="muted">Role {{ currentRole?.name }} tidak punya izin ke modul ini.</p></div>
        </div>
      </main>
    </div>
    <transition name="fade"><div v-if="state.toast" class="toast" :class="state.toast.kind" role="status">{{ state.toast.msg }}</div></transition>
  </div>
</template>

<style scoped>
.shell { display: flex; min-height: 100vh; background: var(--bg); }
.side { width: 228px; display: flex; flex-direction: column; position: sticky; top: 0; height: 100vh; flex-shrink: 0; }
.logo { display: flex; align-items: center; gap: 9px; padding: 14px 18px 2px; font-size: 16px; height: 48px; }
.scope { padding: 0 18px 0 51px; color: var(--muted); font-size: 12.5px; }
nav { flex: 1; overflow: auto; padding: 8px 10px; }
.gl { font-size: 12px; color: var(--muted); padding: 18px 10px 6px; }
.nl { display: flex; align-items: center; gap: 10px; height: 32px; padding: 0 10px; margin-bottom: 2px; border-radius: 6px; color: #3d4042; font-size: 14px; }
.nl span { flex: 1; }
.nl:hover { background: var(--surface-2); }
.nl.on { background: var(--active); color: var(--text); font-weight: 500; }
.cnt { font-size: 12px; color: var(--muted); }
.me { display: flex; gap: 10px; align-items: center; padding: 12px 14px 16px; }
.me > div { flex: 1; min-width: 0; }
.me b { display: block; font-weight: 500; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.me small { font-size: 12px; color: var(--muted); }
.av { width: 30px; height: 30px; border-radius: 50%; background: #dbe7e9; color: #134b59; display: grid; place-items: center; font-size: 12px; font-weight: 600; flex-shrink: 0; }
.out { border: 0; background: none; color: var(--muted); cursor: pointer; padding: 4px; border-radius: 6px; }
.out:hover { background: var(--active); color: var(--text); }
.main { flex: 1; min-width: 0; display: flex; flex-direction: column; padding: 0 8px 8px 0; }
.top { height: 48px; display: flex; align-items: center; justify-content: flex-end; gap: 12px; padding: 0 16px; flex-shrink: 0; }
.demo { display: flex; align-items: center; gap: 8px; color: var(--muted); font-size: 12.5px; }
.demo select { height: 30px; background: var(--surface); }
.sheet { flex: 1; background: var(--surface); border: 1px solid var(--border); border-radius: 16px; min-width: 0; }
.content { padding: 24px; }
.lock { padding: 48px 0; }
.toast { position: fixed; bottom: 24px; right: 24px; background: #131416; color: #fff; padding: 12px 16px; border-radius: 8px; z-index: 100; max-width: 420px; box-shadow: 0 8px 24px rgba(0,0,0,.18); }
.toast.err { background: var(--red); }
.fade-enter-active, .fade-leave-active { transition: opacity .2s, transform .2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; transform: translateY(6px); }
@media (prefers-reduced-motion: reduce) { .fade-enter-active, .fade-leave-active { transition: none; } }
.burger, .ptitle, .scrim { display: none; }
@media (max-width: 860px) {
  .side { display: flex; position: fixed; left: 0; top: 0; z-index: 60; background: var(--bg); transform: translateX(-100%); transition: transform .2s; border-right: 1px solid var(--border); }
  .side.open { transform: none; }
  .scrim { display: block; position: fixed; inset: 0; background: rgba(19,20,22,.3); z-index: 55; }
  .burger { display: grid; place-items: center; border: 0; background: none; padding: 6px; margin-left: -6px; cursor: pointer; color: var(--text); }
  .ptitle { display: block; flex: 1; font-weight: 600; }
  .demo { font-size: 0; } .demo select { max-width: 150px; font-size: 13px; }
  .main { padding: 0; } .sheet { border-radius: 0; border: 0; } .content { padding: 16px; }
}
</style>
