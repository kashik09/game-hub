<script setup lang="ts">
import { ref, computed } from 'vue'
import { RouterLink } from 'vue-router'
import UnoCard from './UnoCard.vue'
import { useUnoGame } from './useUnoGame'
import { COLORS, COLOR_CLASSES } from './types'
import type { CardColor, Card } from './types'

const {
  state,
  gameSettings,
  currentPlayer,
  topCard,
  humanPlayer,
  isHumanTurn,
  updateSettings,
  initGame,
  startNextRound,
  canPlayCard,
  humanPlayCard,
  humanDrawCard,
  chooseColor,
  chooseSwapTarget,
  callUno,
} = useUnoGame()

function getPlayerScore(playerId: number): number {
  return state.value.scores.find(s => s.playerId === playerId)?.wins || 0
}

const showRules = ref(false)

// Get last few cards in discard pile for messy stack effect
const recentDiscards = computed(() => {
  const pile = state.value.discardPile
  const count = Math.min(5, pile.length)
  return pile.slice(-count)
})

// Generate consistent random rotation/offset for each card based on its ID
function getCardTransform(card: Card, index: number): string {
  // Use card ID to generate pseudo-random but consistent values
  const hash = card.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
  const rotation = ((hash % 30) - 15) // -15 to +15 degrees
  const offsetX = ((hash * 7) % 20) - 10 // -10 to +10 pixels
  const offsetY = ((hash * 13) % 16) - 8 // -8 to +8 pixels
  return `rotate(${rotation}deg) translate(${offsetX}px, ${offsetY}px)`
}

function getColorButtonClass(color: CardColor) {
  const base = 'w-20 h-20 rounded-full border-4 transition-transform hover:scale-110'
  const colorMap: Record<string, string> = {
    red: 'bg-red-500 border-red-700',
    blue: 'bg-blue-500 border-blue-700',
    green: 'bg-green-500 border-green-700',
    yellow: 'bg-yellow-400 border-yellow-600',
  }
  return `${base} ${colorMap[color]}`
}
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-900 p-6">
    <!-- Header -->
    <header class="flex items-center justify-between mb-6">
      <RouterLink
        to="/"
        class="text-white/70 hover:text-white transition-colors text-lg"
      >
        ← Back
      </RouterLink>
      <h1 class="text-4xl font-bold text-white">UNO</h1>
      <div class="flex gap-3">
        <button
          @click="showRules = true"
          class="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-white transition-colors"
        >
          📖 Rules
        </button>
        <button
          v-if="state.gamePhase !== 'waiting'"
          @click="initGame"
          class="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-white transition-colors"
        >
          Restart
        </button>
      </div>
    </header>

    <!-- Game Status -->
    <div class="text-center mb-6">
      <p class="text-2xl text-white">{{ state.message }}</p>
    </div>

    <!-- Start Screen -->
    <div v-if="state.gamePhase === 'waiting'" class="flex flex-col items-center justify-center">
      <div class="text-8xl mb-8">🃏</div>

      <!-- Game Settings -->
      <div class="bg-white/10 rounded-xl p-6 mb-6 max-w-md w-full">
        <h3 class="text-white text-xl font-bold mb-4 text-center">Game Options</h3>

        <div class="space-y-4">
          <!-- Game Mode -->
          <div class="flex items-center gap-3">
            <div class="flex-1">
              <span class="text-white font-medium">Game Mode</span>
              <p class="text-white/60 text-sm">Play solo or with a teammate</p>
            </div>
            <div class="flex gap-2">
              <button
                @click="updateSettings({ gameMode: 'ffa' })"
                :class="[
                  'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                  gameSettings.gameMode === 'ffa'
                    ? 'bg-yellow-500 text-black'
                    : 'bg-white/10 text-white hover:bg-white/20'
                ]"
              >
                Free-for-All
              </button>
              <button
                @click="updateSettings({ gameMode: 'teams' })"
                :class="[
                  'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                  gameSettings.gameMode === 'teams'
                    ? 'bg-yellow-500 text-black'
                    : 'bg-white/10 text-white hover:bg-white/20'
                ]"
              >
                2v2 Teams
              </button>
            </div>
          </div>

          <!-- Player Count (FFA only) -->
          <div v-if="gameSettings.gameMode === 'ffa'" class="flex items-center gap-3">
            <div class="flex-1">
              <span class="text-white font-medium">Players</span>
              <p class="text-white/60 text-sm">Number of opponents + you</p>
            </div>
            <div class="flex items-center gap-2">
              <button
                @click="updateSettings({ playerCount: Math.max(2, gameSettings.playerCount - 1) })"
                class="w-8 h-8 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors"
              >
                -
              </button>
              <span class="text-white font-bold w-8 text-center">{{ gameSettings.playerCount }}</span>
              <button
                @click="updateSettings({ playerCount: Math.min(6, gameSettings.playerCount + 1) })"
                class="w-8 h-8 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors"
              >
                +
              </button>
            </div>
          </div>

          <!-- Team Info (Teams mode only) -->
          <div v-if="gameSettings.gameMode === 'teams'" class="bg-white/5 rounded-lg p-3">
            <p class="text-white/80 text-sm text-center">
              You + AI Partner <span class="text-red-400 font-bold">vs</span> 2 AI Opponents
            </p>
          </div>

          <hr class="border-white/20" />

          <!-- Game Speed -->
          <div class="flex items-center gap-3">
            <div class="flex-1">
              <span class="text-white font-medium">Game Speed</span>
              <p class="text-white/60 text-sm">How fast AI players move</p>
            </div>
            <div class="flex gap-2">
              <button
                v-for="speed in ['slow', 'normal', 'fast'] as const"
                :key="speed"
                @click="updateSettings({ speed })"
                :class="[
                  'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors capitalize',
                  gameSettings.speed === speed
                    ? 'bg-yellow-500 text-black'
                    : 'bg-white/10 text-white hover:bg-white/20'
                ]"
              >
                {{ speed }}
              </button>
            </div>
          </div>

          <!-- Starting Cards -->
          <div class="flex items-center gap-3">
            <div class="flex-1">
              <span class="text-white font-medium">Starting Cards</span>
              <p class="text-white/60 text-sm">Cards dealt to each player</p>
            </div>
            <div class="flex items-center gap-2">
              <button
                @click="updateSettings({ startingCards: Math.max(3, gameSettings.startingCards - 1) })"
                class="w-8 h-8 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors"
              >
                -
              </button>
              <span class="text-white font-bold w-8 text-center">{{ gameSettings.startingCards }}</span>
              <button
                @click="updateSettings({ startingCards: Math.min(15, gameSettings.startingCards + 1) })"
                class="w-8 h-8 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors"
              >
                +
              </button>
            </div>
          </div>

          <!-- Games to Win (Best of X) -->
          <div class="flex items-center gap-3">
            <div class="flex-1">
              <span class="text-white font-medium">First to Win</span>
              <p class="text-white/60 text-sm">Number of games to win the match</p>
            </div>
            <div class="flex items-center gap-2">
              <button
                @click="updateSettings({ gamesToWin: Math.max(1, gameSettings.gamesToWin - 1) })"
                class="w-8 h-8 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors"
              >
                -
              </button>
              <span class="text-white font-bold w-8 text-center">{{ gameSettings.gamesToWin }}</span>
              <button
                @click="updateSettings({ gamesToWin: Math.min(10, gameSettings.gamesToWin + 1) })"
                class="w-8 h-8 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors"
              >
                +
              </button>
            </div>
          </div>

          <hr class="border-white/20" />

          <!-- Optional Wild Cards -->
          <label class="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              :checked="gameSettings.includeSwapHands"
              @change="updateSettings({ includeSwapHands: !gameSettings.includeSwapHands })"
              class="w-5 h-5 rounded accent-yellow-500"
            />
            <div>
              <span class="text-white font-medium">Swap Hands Card</span>
              <p class="text-white/60 text-sm">Swap your hand with another player</p>
            </div>
            <span class="ml-auto text-2xl">⇆</span>
          </label>

          <label class="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              :checked="gameSettings.includeShuffleHands"
              @change="updateSettings({ includeShuffleHands: !gameSettings.includeShuffleHands })"
              class="w-5 h-5 rounded accent-yellow-500"
            />
            <div>
              <span class="text-white font-medium">Shuffle Hands Card</span>
              <p class="text-white/60 text-sm">Shuffle and redistribute all hands</p>
            </div>
            <span class="ml-auto text-2xl">🔀</span>
          </label>
        </div>
      </div>

      <button
        @click="initGame"
        class="px-10 py-5 bg-gradient-to-r from-red-500 to-yellow-500 rounded-xl text-white text-3xl font-bold hover:scale-105 transition-transform mb-4"
      >
        Start Game
      </button>
      <button
        @click="showRules = true"
        class="text-white/70 hover:text-white transition-colors underline"
      >
        How to play?
      </button>
    </div>

    <!-- Game Board -->
    <div v-else class="max-w-7xl mx-auto">
      <!-- AI Players (top) -->
      <div class="flex justify-center gap-10 mb-10 flex-wrap">
        <div
          v-for="player in state.players.filter(p => p.isAI)"
          :key="player.id"
          :class="[
            'flex flex-col items-center p-5 rounded-xl transition-all min-w-[180px]',
            currentPlayer?.id === player.id ? 'bg-white/20 ring-2 ring-yellow-400' : 'bg-white/10',
            state.settings.gameMode === 'teams' && player.team === 'red' ? 'border-2 border-red-500' : '',
            state.settings.gameMode === 'teams' && player.team === 'blue' ? 'border-2 border-blue-500' : ''
          ]"
        >
          <div class="flex items-center gap-2 mb-3">
            <span class="text-white font-semibold text-lg">
              {{ player.name }}
            </span>
            <!-- Team indicator -->
            <span
              v-if="state.settings.gameMode === 'teams'"
              :class="[
                'text-xs px-2 py-0.5 rounded font-medium',
                player.team === 'red' ? 'bg-red-500/30 text-red-300' : 'bg-blue-500/30 text-blue-300'
              ]"
            >
              {{ player.team === 'red' ? 'Partner' : 'Opponent' }}
            </span>
            <span v-else class="text-xs text-white/50 bg-white/10 px-2 py-0.5 rounded">(AI)</span>
            <span v-if="state.settings.gamesToWin > 1 && state.settings.gameMode === 'ffa'" class="text-xs text-yellow-400 bg-yellow-400/20 px-2 py-0.5 rounded">
              {{ getPlayerScore(player.id) }} wins
            </span>
            <span v-if="player.calledUno" class="text-yellow-400 font-bold">UNO!</span>
          </div>
          <!-- Pending draws indicator -->
          <div
            v-if="state.pendingDraws?.playerId === player.id"
            class="bg-red-500 text-white font-bold px-4 py-2 rounded-lg mb-2 animate-pulse text-xl"
          >
            +{{ state.pendingDraws.count }} Cards!
          </div>
          <div class="flex -space-x-6">
            <UnoCard
              v-for="(_, index) in player.hand"
              :key="index"
              :card="{ id: '', color: 'wild', value: 'wild' }"
              :faceDown="true"
              :small="true"
            />
          </div>
          <span class="text-white/70 text-base mt-3">{{ player.hand.length }} cards</span>
        </div>
      </div>

      <!-- Center Area -->
      <div class="flex justify-center items-center gap-12 mb-10">
        <!-- Draw Pile -->
        <div class="flex flex-col items-center">
          <div
            @click="humanDrawCard"
            :class="[
              'cursor-pointer transition-transform',
              isHumanTurn && state.gamePhase === 'playing' ? 'hover:scale-105' : 'opacity-50'
            ]"
          >
            <UnoCard
              :card="{ id: '', color: 'wild', value: 'wild' }"
              :faceDown="true"
            />
          </div>
          <span class="text-white/70 text-base mt-3">Draw ({{ state.drawPile.length }})</span>
        </div>

        <!-- Discard Pile - Messy Stack -->
        <div class="flex flex-col items-center">
          <div class="relative w-28 h-40">
            <!-- Show recent cards in messy pile -->
            <TransitionGroup name="card-play">
              <div
                v-for="(card, index) in recentDiscards"
                :key="card.id"
                class="absolute inset-0 transition-all duration-300"
                :style="{
                  transform: getCardTransform(card, index),
                  zIndex: index,
                }"
              >
                <UnoCard :card="card" />
              </div>
            </TransitionGroup>
            <!-- Color indicator for wild cards -->
            <div
              v-if="topCard?.color === 'wild'"
              :class="[
                'absolute -bottom-2 -right-2 w-10 h-10 rounded-full border-2 border-white z-50',
                COLOR_CLASSES[state.currentColor]
              ]"
            ></div>
          </div>
          <span class="text-white/70 text-base mt-3">Discard ({{ state.discardPile.length }})</span>
        </div>

        <!-- Direction indicator -->
        <div class="text-5xl text-white/50">
          {{ state.direction === 1 ? '↻' : '↺' }}
        </div>
      </div>

      <!-- Color Chooser Modal -->
      <div
        v-if="state.gamePhase === 'choosing-color'"
        class="fixed inset-0 bg-black/70 flex items-center justify-center z-50"
      >
        <div class="bg-slate-800 p-10 rounded-2xl">
          <h2 class="text-white text-3xl font-bold mb-8 text-center">Choose a Color</h2>
          <div class="flex gap-6">
            <button
              v-for="color in COLORS"
              :key="color"
              @click="chooseColor(color)"
              :class="getColorButtonClass(color)"
            ></button>
          </div>
        </div>
      </div>

      <!-- Swap Player Chooser Modal -->
      <div
        v-if="state.gamePhase === 'choosing-swap'"
        class="fixed inset-0 bg-black/70 flex items-center justify-center z-50"
      >
        <div class="bg-slate-800 p-10 rounded-2xl">
          <h2 class="text-white text-3xl font-bold mb-8 text-center">Choose Player to Swap With</h2>
          <div class="flex gap-4 flex-wrap justify-center">
            <button
              v-for="player in state.players.filter(p => p.isAI)"
              :key="player.id"
              @click="chooseSwapTarget(player.id)"
              class="flex flex-col items-center gap-2 p-4 bg-white/10 hover:bg-white/20 rounded-xl transition-colors"
            >
              <span class="text-2xl">🤖</span>
              <span class="text-white font-semibold">{{ player.name }}</span>
              <span class="text-white/70 text-sm">{{ player.hand.length }} cards</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Human Player Hand -->
      <div
        v-if="humanPlayer"
        :class="[
          'flex flex-col items-center p-6 rounded-xl transition-all',
          isHumanTurn ? 'bg-white/20 ring-2 ring-yellow-400' : 'bg-white/10'
        ]"
      >
        <div class="flex items-center gap-4 mb-5">
          <span class="text-white font-semibold text-2xl">Your Hand</span>
          <span v-if="state.settings.gamesToWin > 1" class="text-sm text-yellow-400 bg-yellow-400/20 px-3 py-1 rounded">
            {{ getPlayerScore(humanPlayer.id) }} wins
          </span>
          <!-- Pending draws indicator for human -->
          <div
            v-if="state.pendingDraws?.playerId === humanPlayer.id"
            class="bg-red-500 text-white font-bold px-4 py-2 rounded-lg animate-pulse text-xl"
          >
            +{{ state.pendingDraws.count }} Cards!
          </div>
          <button
            v-if="humanPlayer.hand.length === 2 && isHumanTurn"
            @click="callUno"
            :class="[
              'px-5 py-2.5 rounded-lg font-bold transition-all text-lg',
              humanPlayer.calledUno
                ? 'bg-yellow-500 text-black'
                : 'bg-red-500 hover:bg-red-400 text-white animate-pulse'
            ]"
          >
            {{ humanPlayer.calledUno ? 'UNO!' : 'Call UNO!' }}
          </button>
        </div>
        <div class="flex flex-wrap justify-center gap-3">
          <UnoCard
            v-for="card in humanPlayer.hand"
            :key="card.id"
            :card="card"
            :playable="isHumanTurn && canPlayCard(card) && state.gamePhase === 'playing'"
            @click="humanPlayCard(card)"
          />
        </div>
      </div>

      <!-- Round Finished Modal -->
      <div
        v-if="state.gamePhase === 'round-finished'"
        class="fixed inset-0 bg-black/70 flex items-center justify-center z-50"
      >
        <div class="bg-gradient-to-br from-blue-500 to-purple-600 p-10 rounded-2xl text-center min-w-[350px]">
          <h2 class="text-4xl font-bold text-white mb-2">
            Round {{ state.currentRound }} Complete!
          </h2>
          <p class="text-2xl text-white mb-6">
            <template v-if="state.settings.gameMode === 'teams'">
              {{ state.winningTeam === 'red' ? 'Your Team' : 'Opponents' }} won this round!
            </template>
            <template v-else>
              {{ state.winner?.isAI ? `${state.winner.name}` : 'You' }} won this round
            </template>
          </p>

          <!-- Scoreboard -->
          <div class="bg-white/10 rounded-xl p-4 mb-6">
            <h3 class="text-white/70 text-sm mb-3">Scoreboard (First to {{ state.settings.gamesToWin }})</h3>

            <!-- Team Scores -->
            <div v-if="state.settings.gameMode === 'teams'" class="space-y-2">
              <div
                v-for="team in state.teamScores"
                :key="team.team"
                :class="[
                  'flex justify-between items-center px-3 py-2 rounded-lg',
                  state.winningTeam === team.team ? 'bg-yellow-500/30' : 'bg-white/5'
                ]"
              >
                <span :class="team.team === 'red' ? 'text-red-300' : 'text-blue-300'">
                  {{ team.team === 'red' ? 'Your Team' : 'Opponents' }}
                </span>
                <span class="text-yellow-400 font-bold">{{ team.wins }} wins</span>
              </div>
            </div>

            <!-- Individual Scores (FFA) -->
            <div v-else class="space-y-2">
              <div
                v-for="player in state.players"
                :key="player.id"
                :class="[
                  'flex justify-between items-center px-3 py-2 rounded-lg',
                  state.winner?.id === player.id ? 'bg-yellow-500/30' : 'bg-white/5'
                ]"
              >
                <span class="text-white">{{ player.isAI ? player.name : 'You' }}</span>
                <span class="text-yellow-400 font-bold">{{ getPlayerScore(player.id) }} wins</span>
              </div>
            </div>
          </div>

          <button
            @click="startNextRound"
            class="px-8 py-4 bg-white text-purple-600 rounded-xl font-bold text-xl hover:scale-105 transition-transform"
          >
            Next Round
          </button>
        </div>
      </div>

      <!-- Match Finished Modal -->
      <div
        v-if="state.gamePhase === 'match-finished'"
        class="fixed inset-0 bg-black/70 flex items-center justify-center z-50"
      >
        <div class="bg-gradient-to-br from-yellow-500 to-orange-500 p-10 rounded-2xl text-center min-w-[350px]">
          <h2 class="text-5xl font-bold text-white mb-4">
            <template v-if="state.settings.gameMode === 'teams'">
              {{ state.winningTeam === 'red' ? '🎉' : '😔' }}
            </template>
            <template v-else>
              {{ state.winner?.isAI ? '😔' : '🎉' }}
            </template>
          </h2>
          <p class="text-3xl text-white font-bold mb-2">
            <template v-if="state.settings.gameMode === 'teams'">
              {{ state.winningTeam === 'red' ? 'Your Team' : 'Opponents' }} won the match!
            </template>
            <template v-else>
              {{ state.winner?.isAI ? `${state.winner.name}` : 'You' }} won the match!
            </template>
          </p>
          <p class="text-xl text-white/80 mb-6">
            {{ state.settings.gamesToWin }} games won
          </p>

          <!-- Final Scoreboard -->
          <div class="bg-white/10 rounded-xl p-4 mb-6">
            <!-- Team Scores -->
            <div v-if="state.settings.gameMode === 'teams'" class="space-y-2">
              <div
                v-for="team in state.teamScores"
                :key="team.team"
                :class="[
                  'flex justify-between items-center px-3 py-2 rounded-lg',
                  state.winningTeam === team.team ? 'bg-yellow-500/30' : 'bg-white/5'
                ]"
              >
                <span :class="team.team === 'red' ? 'text-red-300' : 'text-blue-300'">
                  {{ team.team === 'red' ? 'Your Team' : 'Opponents' }}
                </span>
                <span class="text-yellow-400 font-bold">{{ team.wins }} wins</span>
              </div>
            </div>

            <!-- Individual Scores (FFA) -->
            <div v-else class="space-y-2">
              <div
                v-for="player in state.players"
                :key="player.id"
                :class="[
                  'flex justify-between items-center px-3 py-2 rounded-lg',
                  state.winner?.id === player.id ? 'bg-yellow-500/30' : 'bg-white/5'
                ]"
              >
                <span class="text-white">{{ player.isAI ? player.name : 'You' }}</span>
                <span class="text-yellow-400 font-bold">{{ getPlayerScore(player.id) }} wins</span>
              </div>
            </div>
          </div>

          <button
            @click="initGame"
            class="px-8 py-4 bg-white text-orange-600 rounded-xl font-bold text-xl hover:scale-105 transition-transform"
          >
            Play Again
          </button>
        </div>
      </div>
    </div>

    <!-- Rules Modal -->
    <div
      v-if="showRules"
      class="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
      @click.self="showRules = false"
    >
      <div class="bg-slate-800 rounded-2xl max-w-2xl max-h-[90vh] overflow-y-auto">
        <div class="sticky top-0 bg-slate-800 p-6 border-b border-slate-700 flex items-center justify-between">
          <h2 class="text-3xl font-bold text-white">UNO Rules</h2>
          <button
            @click="showRules = false"
            class="text-white/70 hover:text-white text-2xl"
          >
            ✕
          </button>
        </div>

        <div class="p-6 space-y-6 text-white/90">
          <section>
            <h3 class="text-xl font-bold text-yellow-400 mb-2">🎯 Objective</h3>
            <p>Be the first player to get rid of all your cards!</p>
          </section>

          <section>
            <h3 class="text-xl font-bold text-yellow-400 mb-2">🃏 How to Play</h3>
            <ul class="list-disc list-inside space-y-2">
              <li>Each player starts with 7 cards</li>
              <li>Match the top card by <strong>color</strong> or <strong>number/symbol</strong></li>
              <li>If you can't play, draw a card from the pile</li>
              <li>If the drawn card can be played, you may play it immediately</li>
            </ul>
          </section>

          <section>
            <h3 class="text-xl font-bold text-yellow-400 mb-2">🎴 Special Cards</h3>
            <div class="space-y-3">
              <div class="flex items-center gap-3 bg-slate-700/50 p-3 rounded-lg">
                <span class="text-2xl">⊘</span>
                <div>
                  <strong class="text-red-400">Skip</strong>
                  <p class="text-sm text-white/70">Next player loses their turn</p>
                </div>
              </div>
              <div class="flex items-center gap-3 bg-slate-700/50 p-3 rounded-lg">
                <span class="text-2xl">⇄</span>
                <div>
                  <strong class="text-blue-400">Reverse</strong>
                  <p class="text-sm text-white/70">Changes the direction of play</p>
                </div>
              </div>
              <div class="flex items-center gap-3 bg-slate-700/50 p-3 rounded-lg">
                <span class="text-2xl">+2</span>
                <div>
                  <strong class="text-green-400">Draw Two</strong>
                  <p class="text-sm text-white/70">Next player draws 2 cards and loses their turn</p>
                </div>
              </div>
              <div class="flex items-center gap-3 bg-slate-700/50 p-3 rounded-lg">
                <span class="text-2xl">★</span>
                <div>
                  <strong class="text-purple-400">Wild</strong>
                  <p class="text-sm text-white/70">Play anytime! Choose the next color</p>
                </div>
              </div>
              <div class="flex items-center gap-3 bg-slate-700/50 p-3 rounded-lg">
                <span class="text-2xl">+4</span>
                <div>
                  <strong class="text-orange-400">Wild Draw Four</strong>
                  <p class="text-sm text-white/70">Choose color + next player draws 4 cards</p>
                </div>
              </div>
              <div class="flex items-center gap-3 bg-slate-700/50 p-3 rounded-lg">
                <span class="text-2xl">⇆</span>
                <div>
                  <strong class="text-pink-400">Wild Swap Hands</strong>
                  <p class="text-sm text-white/70">Swap your entire hand with another player (optional card)</p>
                </div>
              </div>
              <div class="flex items-center gap-3 bg-slate-700/50 p-3 rounded-lg">
                <span class="text-2xl">🔀</span>
                <div>
                  <strong class="text-cyan-400">Wild Shuffle Hands</strong>
                  <p class="text-sm text-white/70">All players' hands are shuffled and redistributed (optional card)</p>
                </div>
              </div>
            </div>
          </section>

          <section>
            <h3 class="text-xl font-bold text-yellow-400 mb-2">📢 UNO!</h3>
            <p>When you have <strong>2 cards left</strong>, you must click <strong>"Call UNO!"</strong> before playing your second-to-last card.</p>
            <p class="text-red-400 mt-2">Forget to call UNO? You'll draw 2 penalty cards!</p>
          </section>

          <section>
            <h3 class="text-xl font-bold text-yellow-400 mb-2">💡 Tips</h3>
            <ul class="list-disc list-inside space-y-1 text-white/80">
              <li>Save your Wild cards for emergencies</li>
              <li>Watch what colors your opponents are low on</li>
              <li>Use Draw Two and Skip to slow down players close to winning</li>
              <li>Swap Hands is great when you have many cards!</li>
              <li>Don't forget to call UNO!</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Card play animation */
.card-play-enter-active {
  transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.card-play-leave-active {
  transition: all 0.3s ease-out;
}
.card-play-enter-from {
  opacity: 0;
  transform: scale(0.5) translateY(-100px) rotate(180deg) !important;
}
.card-play-leave-to {
  opacity: 0;
  transform: scale(0.8) translateY(50px) !important;
}
.card-play-move {
  transition: transform 0.3s ease;
}
</style>
