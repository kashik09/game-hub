<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-900 flex items-center justify-center p-8">
    <RouterLink
      to="/uno"
      class="group bg-gradient-to-br from-red-500 via-yellow-500 to-green-500 rounded-3xl p-12 hover:scale-105 transition-transform duration-300 cursor-pointer max-w-lg shadow-2xl"
    >
      <div class="text-8xl mb-6 text-center group-hover:animate-bounce">🃏</div>
      <h1 class="text-5xl font-black text-white mb-4 text-center drop-shadow-lg">UNO</h1>
      <p class="text-white/90 text-center text-xl mb-6">Classic card game against AI opponents</p>
      <ul class="text-white/90 text-lg space-y-2">
        <li>✓ 108 card deck with authentic design</li>
        <li>✓ Special cards (Skip, Reverse, Draw Two)</li>
        <li>✓ Wild cards & optional variants</li>
        <li>✓ Smart AI with different strategies</li>
        <li>✓ Multi-round matches</li>
        <li>✓ Customizable game settings</li>
      </ul>
      <div class="mt-8 text-center">
        <span class="bg-white text-red-600 px-8 py-3 rounded-full font-bold text-xl inline-block group-hover:bg-yellow-300 transition-colors">
          Play Now
        </span>
      </div>
    </RouterLink>
  </div>
</template>
