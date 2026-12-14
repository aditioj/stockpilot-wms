import { createApp } from 'vue'
import { createRouter, createWebHashHistory } from 'vue-router'
import App from './App.vue'
import { state } from './store'
import { NAV, v } from './nav.js'
import './style.css'

const routes = [
  { path: '/start', component: v('Start'), meta: { bare: true } },
  { path: '/coba', component: v('Coba'), meta: { bare: true } },
  { path: '/login', component: v('Login'), meta: { bare: true } },
  ...NAV.flatMap((g) => g.items.map((i) => ({ path: i.path, component: i.c, meta: { perm: i.perm, title: i.name, bare: i.path === '/pda' } }))),
]
const router = createRouter({ history: createWebHashHistory(), routes })
router.beforeEach((to) => {
  if (to.query.as) state.currentUserId = +to.query.as
  if (to.query.embed) document.documentElement.classList.add('embed')
  if (!['/login', '/start', '/coba'].includes(to.path) && !state.currentUserId) return to.path === '/' ? { path: '/start' } : { path: '/login', query: { next: to.path } }
})
createApp(App).use(router).mount('#app')
