<template>
  <!-- tombol tetap: kembali ke portofolio pembuat -->
  <a class="home" href="https://aditioj.com" aria-label="Kembali ke aditioj.com">
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
    <span>aditioj.com</span>
  </a>
</template>

<style scoped>
.home {
  position: fixed; left: 16px; bottom: 16px; z-index: 40;
  display: inline-flex; align-items: center; gap: 6px; height: 42px; padding: 0 16px 0 12px;
  background: #131416; color: #fff; border-radius: 999px; text-decoration: none;
  font: 600 14px/1 'IBM Plex Sans', system-ui, sans-serif;
  box-shadow: 0 6px 18px rgba(0, 0, 0, .22); /* taste-skill-ignore: floating control over content */
  transition: transform .2s, background-color .2s;
}
.home:hover { background: #1b6c80; transform: translateY(-2px); }
.home:focus-visible { outline: 2px solid #1b6c80; outline-offset: 3px; }
@media (prefers-reduced-motion: reduce) { .home, .home:hover { transition: none; transform: none; } }
@media print { .home { display: none; } }
</style>
