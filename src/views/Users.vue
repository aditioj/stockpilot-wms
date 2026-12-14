<script setup>
import { ref, computed } from 'vue'
import { state, PERMS, fmtTime, toast, currentUser } from '../store'
import Modal from '../components/Modal.vue'
import Status from '../components/Status.vue'
const tab = ref('users'), edit = ref(null)
const groups = computed(() => [...new Set(PERMS.map((p) => p.group))])
const roleName = (id) => state.roles.find((r) => r.id === id)?.name
function toggle(role, key) {
  if (role.id === 'admin' && key === 'user') return toast('Hak kelola user Administrator tidak bisa dicabut', 'err')
  const i = role.perms.indexOf(key); i >= 0 ? role.perms.splice(i, 1) : role.perms.push(key)
}
function open(u) { edit.value = u ? { ...u, wh: [...u.wh] } : { id: 0, name: '', username: '', role: 'staff', wh: [], active: true, last: null } }
function save() {
  const e = edit.value
  if (!e.name || !e.username) return toast('Nama & username wajib', 'err')
  if (e.id) Object.assign(state.users.find((u) => u.id === e.id), e)
  else state.users.push({ ...e, id: Math.max(...state.users.map((u) => u.id)) + 1 })
  state.audit.unshift({ ts: new Date().toISOString(), user: currentUser.value.name, action: (e.id ? 'Ubah' : 'Tambah') + ' user ' + e.username, ref: e.username })
  edit.value = null; toast('User disimpan')
}
</script>
<template>
  <div class="page-head">
    <div><h1>User & Hak Akses</h1><p>Akses per role (modul) dan per gudang.</p></div>
    <button v-if="tab === 'users'" class="btn primary" @click="open(null)">+ User</button>
  </div>
  <div class="tabs"><button :class="{ on: tab === 'users' }" @click="tab = 'users'">User</button><button :class="{ on: tab === 'roles' }" @click="tab = 'roles'">Role & izin</button><button :class="{ on: tab === 'audit' }" @click="tab = 'audit'">Audit log</button></div>

  <div v-if="tab === 'users'" class="card">
    <table class="t"><thead><tr><th>Nama</th><th>Username</th><th>Role</th><th>Akses gudang</th><th>Login terakhir</th><th>Status</th><th></th></tr></thead>
      <tbody><tr v-for="u in state.users" :key="u.id">
        <td><b>{{ u.name }}</b></td><td class="mono">{{ u.username }}</td><td>{{ roleName(u.role) }}</td>
        <td><span v-for="w in u.wh" :key="w" class="badge b-gray mono" style="margin-right:4px">{{ w }}</span><span v-if="!u.wh.length" class="muted">–</span></td>
        <td class="muted">{{ u.last ? fmtTime(u.last) : '–' }}</td><td><Status :s="u.active ? 'Aktif' : 'Nonaktif'" /></td>
        <td class="num"><button class="btn sm" @click="open(u)">Ubah</button></td>
      </tr></tbody></table>
  </div>

  <div v-else-if="tab === 'roles'" class="card scroll">
    <table class="t matrix"><thead><tr><th>Izin</th><th v-for="r in state.roles" :key="r.id" class="c">{{ r.name }}</th></tr></thead>
      <tbody><template v-for="g in groups" :key="g"><tr class="gh"><td :colspan="state.roles.length + 1">{{ g }}</td></tr>
        <tr v-for="p in PERMS.filter((x) => x.group === g)" :key="p.key"><td>{{ p.label }}</td>
          <td v-for="r in state.roles" :key="r.id" class="c"><input type="checkbox" :checked="r.perms.includes(p.key)" @change="toggle(r, p.key)" /></td></tr></template></tbody></table>
  </div>

  <div v-else class="card scroll">
    <table class="t"><thead><tr><th>Waktu</th><th>User</th><th>Aktivitas</th><th>Referensi</th></tr></thead>
      <tbody><tr v-for="(a, i) in state.audit" :key="i"><td class="muted">{{ fmtTime(a.ts) }}</td><td>{{ a.user }}</td><td>{{ a.action }}</td><td class="mono">{{ a.ref }}</td></tr></tbody></table>
  </div>

  <Modal v-if="edit" :title="edit.id ? 'Ubah user' : 'User baru'" @close="edit = null">
    <div class="grid g2">
      <div class="field"><label>Nama</label><input v-model="edit.name" /></div>
      <div class="field"><label>Username</label><input v-model="edit.username" /></div>
      <div class="field"><label>Role</label><select v-model="edit.role"><option v-for="r in state.roles" :key="r.id" :value="r.id">{{ r.name }}</option></select></div>
      <div class="field"><label>Status</label><select v-model="edit.active"><option :value="true">Aktif</option><option :value="false">Nonaktif</option></select></div>
    </div>
    <div class="field" style="margin-top:12px"><label>Akses gudang</label>
      <div class="row"><label v-for="w in state.warehouses" :key="w.code" class="row"><input type="checkbox" :value="w.code" v-model="edit.wh" style="height:auto" />{{ w.name }}</label></div></div>
    <template #foot><button class="btn" @click="edit = null">Batal</button><button class="btn primary" @click="save">Simpan</button></template>
  </Modal>
</template>
<style scoped>
.matrix .c { text-align: center; } .matrix input { height: auto; width: 16px; height: 16px; accent-color: var(--brand); }
.gh td { background: var(--surface-2); font-size: 12px; font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: .04em; }
</style>
