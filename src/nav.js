export const v = (n) => () => import(`./views/${n}.vue`)
export const NAV = [
  { group: 'Monitoring', items: [
    { path: '/', name: 'Dashboard', perm: 'dashboard', icon: 'M3 13h8V3H3zm10 8h8V11h-8zM3 21h8v-6H3zm10-18v6h8V3z', c: v('Dashboard') },
    { path: '/inventory', name: 'Inventory', perm: 'inventory', icon: 'M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8', c: v('Inventory') },
    { path: '/movements', name: 'Stock In / Out', perm: 'inventory', icon: 'M7 4v16m0 0l-4-4m4 4l4-4M17 20V4m0 0l-4 4m4-4l4 4', c: v('Movements') },
  ]},
  { group: 'Operasional', items: [
    { path: '/receiving', name: 'Goods Receiving', perm: 'gr', icon: 'M12 3v12m0 0l-4-4m4 4l4-4M4 17v3h16v-3', c: v('Receiving') },
    { path: '/issuing', name: 'Goods Issue', perm: 'gi', icon: 'M12 15V3m0 0L8 7m4-4l4 4M4 17v3h16v-3', c: v('Issuing') },
    { path: '/transfer', name: 'Stock Transfer', perm: 'transfer', icon: 'M4 7h13l-3-3m3 13H4l3 3', c: v('Transfer') },
    { path: '/mr', name: 'Material Request', perm: ['mr.create', 'mr.approve', 'gi'], icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 012-2h2a2 2 0 012 2v0a2 2 0 01-2 2h-2a2 2 0 01-2-2zm0 7h6m-6 4h4', c: v('MaterialRequest') },
    { path: '/opname', name: 'Stock Opname', perm: 'opname', icon: 'M9 11l3 3 8-8M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V5a2 2 0 012-2h9', c: v('Opname') },
  ]},
  { group: 'Gudang & Barcode', items: [
    { path: '/warehouse', name: 'Warehouse', perm: 'inventory', icon: 'M3 21V9l9-6 9 6v12M7 21v-8h10v8M7 17h10', c: v('Warehouse') },
    { path: '/labels', name: 'Label Barcode/QR', perm: 'label', icon: 'M4 5v14M8 5v14M11 5v14M15 5v14M17 5v14M20 5v14', c: v('Labels') },
    { path: '/pda', name: 'PDA Scanner', perm: 'pda', icon: 'M7 2h10a2 2 0 012 2v16a2 2 0 01-2 2H7a2 2 0 01-2-2V4a2 2 0 012-2zm4 17h2', c: v('Pda') },
  ]},
  { group: 'Laporan & Admin', items: [
    { path: '/reports', name: 'Laporan', perm: 'report', icon: 'M9 17v-6m4 6V7m4 10v-3M5 21h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2z', c: v('Reports') },
    { path: '/users', name: 'User & Akses', perm: 'user', icon: 'M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zm13 10v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75', c: v('Users') },
  ]},
]

