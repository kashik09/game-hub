<script setup lang="ts">
import type { Card, CardColor } from './types'

defineProps<{
  card: Card
  playable?: boolean
  faceDown?: boolean
  small?: boolean
}>()

const emit = defineEmits<{
  click: []
}>()

const cardColors: Record<CardColor, string> = {
  red: '#ED1C24',
  blue: '#0066B3',
  green: '#00A651',
  yellow: '#FFED00',
  wild: '#1A1A1A',
}

const textColors: Record<CardColor, string> = {
  red: '#ED1C24',
  blue: '#0066B3',
  green: '#00A651',
  yellow: '#F7941D',
  wild: '#1A1A1A',
}
</script>

<template>
  <div
    :class="[
      'relative rounded-xl flex items-center justify-center cursor-pointer transition-all duration-200 select-none overflow-hidden bg-white shadow-xl',
      small ? 'w-14 h-20 rounded-lg' : 'w-28 h-40',
      playable && !faceDown ? 'hover:scale-110 hover:-translate-y-3 ring-2 ring-yellow-400' : '',
      !playable && !faceDown ? 'opacity-50 cursor-not-allowed' : '',
    ]"
    @click="emit('click')"
  >
    <!-- Face Down Card - Red with UNO logo -->
    <template v-if="faceDown">
      <div class="absolute inset-1 rounded-lg flex items-center justify-center" style="background: #ED1C24;">
        <!-- Black oval with UNO text -->
        <div
          :class="small ? 'w-9 h-12' : 'w-18 h-28'"
          class="bg-black flex items-center justify-center"
          style="border-radius: 50%; transform: rotate(-20deg);"
        >
          <svg
            :width="small ? 28 : 56"
            :height="small ? 14 : 28"
            viewBox="0 0 60 30"
            style="transform: rotate(20deg);"
          >
            <text
              x="30" y="24"
              text-anchor="middle"
              font-family="Arial Black, sans-serif"
              font-weight="900"
              font-style="italic"
              :font-size="small ? 18 : 24"
            >
              <tspan fill="#ED1C24">U</tspan>
              <tspan fill="#FFED00">N</tspan>
              <tspan fill="#00A651">O</tspan>
            </text>
          </svg>
        </div>
      </div>
    </template>

    <!-- Face Up Card -->
    <template v-else>
      <!-- Colored background -->
      <div
        class="absolute inset-1 rounded-lg flex items-center justify-center"
        :style="{ background: cardColors[card.color] }"
      >
        <!-- White oval in center -->
        <div
          :class="small ? 'w-10 h-14' : 'w-20 h-32'"
          class="bg-white flex items-center justify-center"
          style="border-radius: 50%; transform: rotate(-20deg);"
        >
          <!-- Card content inside oval -->
          <div style="transform: rotate(20deg);" class="flex items-center justify-center">
            <!-- Number cards -->
            <template v-if="'0123456789'.includes(card.value)">
              <span
                :class="small ? 'text-2xl' : 'text-6xl'"
                class="font-black"
                :style="{ color: textColors[card.color] }"
              >
                {{ card.value }}
              </span>
            </template>

            <!-- Skip card -->
            <template v-else-if="card.value === 'skip'">
              <svg :width="small ? 28 : 56" :height="small ? 28 : 56" viewBox="0 0 50 50">
                <circle cx="25" cy="25" r="20" fill="none" :stroke="textColors[card.color]" stroke-width="5"/>
                <line x1="10" y1="40" x2="40" y2="10" :stroke="textColors[card.color]" stroke-width="5" stroke-linecap="round"/>
              </svg>
            </template>

            <!-- Reverse card - two curved arrows in a circle -->
            <template v-else-if="card.value === 'reverse'">
              <svg :width="small ? 28 : 56" :height="small ? 28 : 56" viewBox="0 0 50 50">
                <!-- Top arrow curving right -->
                <path
                  d="M25 8 C35 8 42 15 42 25 L47 25 L40 35 L33 25 L38 25 C38 17 32 12 25 12 L25 8 Z"
                  :fill="textColors[card.color]"
                />
                <!-- Bottom arrow curving left -->
                <path
                  d="M25 42 C15 42 8 35 8 25 L3 25 L10 15 L17 25 L12 25 C12 33 18 38 25 38 L25 42 Z"
                  :fill="textColors[card.color]"
                />
              </svg>
            </template>

            <!-- Draw 2 card -->
            <template v-else-if="card.value === 'draw2'">
              <span
                :class="small ? 'text-lg' : 'text-3xl'"
                class="font-black"
                :style="{ color: textColors[card.color] }"
              >
                +2
              </span>
            </template>

            <!-- Wild card - 4 color circle -->
            <template v-else-if="card.value === 'wild'">
              <svg :width="small ? 32 : 50" :height="small ? 32 : 50" viewBox="0 0 50 50">
                <ellipse cx="25" cy="25" rx="22" ry="22" fill="none" stroke="#333" stroke-width="2"/>
                <path d="M25 3 A22 22 0 0 1 47 25 L25 25 Z" fill="#ED1C24"/>
                <path d="M47 25 A22 22 0 0 1 25 47 L25 25 Z" fill="#0066B3"/>
                <path d="M25 47 A22 22 0 0 1 3 25 L25 25 Z" fill="#FFED00"/>
                <path d="M3 25 A22 22 0 0 1 25 3 L25 25 Z" fill="#00A651"/>
              </svg>
            </template>

            <!-- Wild Draw 4 card -->
            <template v-else-if="card.value === 'wild4'">
              <div class="flex flex-col items-center">
                <svg :width="small ? 24 : 36" :height="small ? 24 : 36" viewBox="0 0 50 50">
                  <path d="M25 3 A22 22 0 0 1 47 25 L25 25 Z" fill="#ED1C24"/>
                  <path d="M47 25 A22 22 0 0 1 25 47 L25 25 Z" fill="#0066B3"/>
                  <path d="M25 47 A22 22 0 0 1 3 25 L25 25 Z" fill="#FFED00"/>
                  <path d="M3 25 A22 22 0 0 1 25 3 L25 25 Z" fill="#00A651"/>
                </svg>
                <span :class="small ? 'text-xs' : 'text-lg'" class="font-black text-black -mt-1">+4</span>
              </div>
            </template>

            <!-- Wild Swap Hands -->
            <template v-else-if="card.value === 'wildswap'">
              <svg :width="small ? 28 : 48" :height="small ? 28 : 48" viewBox="0 0 50 50">
                <path d="M5 20 L18 20 L18 12 L28 22 L18 32 L18 24 L5 24 Z" fill="#333"/>
                <path d="M45 30 L32 30 L32 22 L22 32 L32 42 L32 34 L45 34 Z" fill="#333"/>
              </svg>
            </template>

            <!-- Wild Shuffle Hands -->
            <template v-else-if="card.value === 'wildshuffle'">
              <svg :width="small ? 28 : 48" :height="small ? 28 : 48" viewBox="0 0 50 50">
                <path d="M5 15 L20 15 L25 20 L30 15 L45 15 L45 20 L35 20 L25 30 L15 20 L5 20 Z" fill="#333"/>
                <path d="M5 35 L20 35 L25 30 L30 35 L45 35 L45 40 L35 40 L25 30 L15 40 L5 40 Z" fill="#333" transform="rotate(180, 25, 35)"/>
              </svg>
            </template>
          </div>
        </div>
      </div>

      <!-- Corner numbers/symbols (top-left) -->
      <div
        :class="[
          'absolute font-black',
          small ? 'top-0 left-0.5 text-[8px]' : 'top-1 left-2 text-sm'
        ]"
        :style="{ color: card.color === 'wild' ? 'white' : 'white' }"
      >
        <template v-if="'0123456789'.includes(card.value)">{{ card.value }}</template>
        <template v-else-if="card.value === 'skip'">⊘</template>
        <template v-else-if="card.value === 'reverse'">⇄</template>
        <template v-else-if="card.value === 'draw2'">+2</template>
        <template v-else-if="card.value === 'wild4'">+4</template>
      </div>

      <!-- Corner numbers/symbols (bottom-right, rotated) -->
      <div
        :class="[
          'absolute font-black rotate-180',
          small ? 'bottom-0 right-0.5 text-[8px]' : 'bottom-1 right-2 text-sm'
        ]"
        :style="{ color: card.color === 'wild' ? 'white' : 'white' }"
      >
        <template v-if="'0123456789'.includes(card.value)">{{ card.value }}</template>
        <template v-else-if="card.value === 'skip'">⊘</template>
        <template v-else-if="card.value === 'reverse'">⇄</template>
        <template v-else-if="card.value === 'draw2'">+2</template>
        <template v-else-if="card.value === 'wild4'">+4</template>
      </div>
    </template>
  </div>
</template>
