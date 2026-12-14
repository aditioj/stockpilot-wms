<script setup>
// Bingkai PDA industri: bodi tebal + bumper, jendela scanner & senter di atas, tombol scan samping, tombol fisik bawah.
defineProps({ bare: Boolean })
</script>
<template>
  <slot v-if="bare" />
  <div v-else class="pda">
    <span class="trig l" /><span class="trig r" />
    <span class="bump tl" /><span class="bump tr" /><span class="bump bl" /><span class="bump br" />
    <div class="head">
      <span class="scanwin" />
      <div class="top">
        <span class="torch" title="Senter" />
        <span class="spk" />
        <span class="cam" />
      </div>
    </div>
    <div class="glass"><slot /></div>
    <div class="keys">
      <span class="k" /><span class="k scan" /><span class="k" />
    </div>
  </div>
</template>
<style scoped>
.pda { position: relative; background: #2e3236; border: 5px solid #1d2023; border-radius: 34px 34px 40px 40px; padding: 0 16px; }
.head { position: relative; height: 62px; }
/* jendela laser scanner di tepi atas */
.scanwin { position: absolute; top: -12px; left: 50%; transform: translateX(-50%); width: 42%; height: 13px; background: #1d2023; border-radius: 8px 8px 2px 2px; }
.scanwin::after { content: ''; position: absolute; left: 12%; right: 12%; top: 4px; height: 5px; border-radius: 3px; background: #5b1d22; }
.top { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 16px; }
.torch { width: 13px; height: 13px; border-radius: 50%; background: #e9edef; border: 3px solid #4a5056; }
.spk { width: 54px; height: 6px; border-radius: 3px; background: #1a1c1f; }
.cam { width: 11px; height: 11px; border-radius: 50%; background: #121416; border: 2px solid #474c52; }
.glass { background: #0e1012; border: 4px solid #0e1012; border-radius: 8px; overflow: hidden; }
.keys { height: 66px; display: flex; align-items: center; justify-content: center; gap: 26px; }
.k { width: 34px; height: 10px; border-radius: 5px; background: #454a50; }
.k.scan { width: 58px; height: 30px; border-radius: 15px; background: #d9a21b; border: 3px solid #1d2023; }
/* tombol scan kuning di kedua sisi */
.trig { position: absolute; top: 28%; width: 8px; height: 64px; background: #d9a21b; border: 2px solid #1d2023; }
.trig.l { left: -13px; border-radius: 5px 0 0 5px; border-right: 0; }
.trig.r { right: -13px; border-radius: 0 5px 5px 0; border-left: 0; }
/* bumper karet di sudut */
.bump { position: absolute; width: 30px; height: 30px; border: 5px solid #16181a; }
.bump.tl { top: -5px; left: -5px; border-right: 0; border-bottom: 0; border-radius: 34px 0 0 0; }
.bump.tr { top: -5px; right: -5px; border-left: 0; border-bottom: 0; border-radius: 0 34px 0 0; }
.bump.bl { bottom: -5px; left: -5px; border-right: 0; border-top: 0; border-radius: 0 0 0 40px; }
.bump.br { bottom: -5px; right: -5px; border-left: 0; border-top: 0; border-radius: 0 0 40px 0; }
</style>
