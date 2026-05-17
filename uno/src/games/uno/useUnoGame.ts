import { ref, computed } from 'vue'
import type { Card, CardColor, CardValue, Player, GameState, GameDirection, GameSettings, GameSpeed, PlayerScore, TeamScore } from './types'
import { COLORS, SPEED_DELAYS } from './types'

let cardIdCounter = 0

function createCard(color: CardColor, value: CardValue): Card {
  return { id: `card-${cardIdCounter++}`, color, value }
}

function createDeck(settings: GameSettings): Card[] {
  const deck: Card[] = []

  for (const color of COLORS) {
    deck.push(createCard(color, '0'))

    const values: CardValue[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'reverse', 'draw2']
    for (const value of values) {
      deck.push(createCard(color, value))
      deck.push(createCard(color, value))
    }
  }

  for (let i = 0; i < 4; i++) {
    deck.push(createCard('wild', 'wild'))
    deck.push(createCard('wild', 'wild4'))
  }

  if (settings.includeSwapHands) {
    deck.push(createCard('wild', 'wildswap'))
  }
  if (settings.includeShuffleHands) {
    deck.push(createCard('wild', 'wildshuffle'))
  }

  return deck
}

function shuffle<T>(array: T[]): T[] {
  const shuffled = [...array]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const temp = shuffled[i]
    shuffled[i] = shuffled[j]!
    shuffled[j] = temp!
  }
  return shuffled
}

const defaultSettings: GameSettings = {
  includeSwapHands: false,
  includeShuffleHands: false,
  speed: 'normal',
  startingCards: 7,
  gamesToWin: 1,
  gameMode: 'ffa',
  playerCount: 4,
}

export function useUnoGame() {
  const gameSettings = ref<GameSettings>({ ...defaultSettings })

  const state = ref<GameState>({
    players: [],
    drawPile: [],
    discardPile: [],
    currentPlayerIndex: 0,
    direction: 1,
    currentColor: 'red',
    gamePhase: 'waiting',
    winner: null,
    winningTeam: null,
    message: 'Click "Start Game" to begin!',
    settings: { ...defaultSettings },
    scores: [],
    teamScores: [],
    currentRound: 1,
    pendingDraws: null,
  })

  const currentPlayer = computed(() => state.value.players[state.value.currentPlayerIndex])
  const topCard = computed(() => state.value.discardPile[state.value.discardPile.length - 1])
  const humanPlayer = computed(() => state.value.players.find(p => !p.isAI))
  const isHumanTurn = computed(() => currentPlayer.value && !currentPlayer.value.isAI)

  function getDelay(): number {
    return SPEED_DELAYS[state.value.settings.speed]
  }

  function updateSettings(settings: Partial<GameSettings>) {
    gameSettings.value = { ...gameSettings.value, ...settings }
  }

  // Pool of AI names - shuffled each game
  const AI_NAMES = [
    'Alex', 'Sam', 'Jordan', 'Riley', 'Casey', 'Morgan',
    'Taylor', 'Quinn', 'Skyler', 'Dakota', 'Avery', 'Parker',
    'Charlie', 'Frankie', 'Jamie', 'Drew', 'Kai', 'Reese'
  ]

  function createPlayers(): Player[] {
    const shuffledNames = shuffle([...AI_NAMES])
    const { gameMode, playerCount } = gameSettings.value

    if (gameMode === 'teams') {
      // 2v2 mode: You + AI partner vs 2 AI opponents
      // Seating: You (0), Opponent1 (1), Partner (2), Opponent2 (3)
      // This way teammates are across from each other
      return [
        { id: 0, name: 'You', hand: [], isAI: false, calledUno: false, team: 'red' },
        { id: 1, name: shuffledNames[0] || 'Bot 1', hand: [], isAI: true, calledUno: false, team: 'blue' },
        { id: 2, name: shuffledNames[1] || 'Partner', hand: [], isAI: true, calledUno: false, team: 'red' },
        { id: 3, name: shuffledNames[2] || 'Bot 2', hand: [], isAI: true, calledUno: false, team: 'blue' },
      ]
    } else {
      // FFA mode: variable player count (2-6)
      const count = Math.min(6, Math.max(2, playerCount))
      const players: Player[] = [
        { id: 0, name: 'You', hand: [], isAI: false, calledUno: false },
      ]
      for (let i = 1; i < count; i++) {
        players.push({
          id: i,
          name: shuffledNames[i - 1] || `Bot ${i}`,
          hand: [],
          isAI: true,
          calledUno: false,
        })
      }
      return players
    }
  }

  function initGame() {
    cardIdCounter = 0
    const deck = shuffle(createDeck(gameSettings.value))
    const players = createPlayers()

    const scores: PlayerScore[] = players.map(p => ({ playerId: p.id, wins: 0 }))
    const teamScores: TeamScore[] = gameSettings.value.gameMode === 'teams'
      ? [{ team: 'red', wins: 0 }, { team: 'blue', wins: 0 }]
      : []

    const startingCards = gameSettings.value.startingCards
    for (let i = 0; i < startingCards; i++) {
      for (const player of players) {
        const card = deck.pop()
        if (card) player.hand.push(card)
      }
    }

    let firstCard = deck.pop()
    while (firstCard && firstCard.color === 'wild') {
      deck.unshift(firstCard)
      firstCard = deck.pop()
    }

    if (!firstCard) return

    const isTeamMode = gameSettings.value.gameMode === 'teams'
    state.value = {
      players,
      drawPile: deck,
      discardPile: [firstCard],
      currentPlayerIndex: 0,
      direction: 1,
      currentColor: firstCard.color as CardColor,
      gamePhase: 'playing',
      winner: null,
      winningTeam: null,
      message: isTeamMode ? 'Your turn! You and your partner vs opponents.' : 'Your turn! Play a card or draw.',
      settings: { ...gameSettings.value },
      scores,
      teamScores,
      currentRound: 1,
      pendingDraws: null,
    }
  }

  function startNextRound() {
    cardIdCounter = 0
    const deck = shuffle(createDeck(state.value.settings))

    // Reset player hands but keep same players
    for (const player of state.value.players) {
      player.hand = []
      player.calledUno = false
    }

    const startingCards = state.value.settings.startingCards
    for (let i = 0; i < startingCards; i++) {
      for (const player of state.value.players) {
        const card = deck.pop()
        if (card) player.hand.push(card)
      }
    }

    let firstCard = deck.pop()
    while (firstCard && firstCard.color === 'wild') {
      deck.unshift(firstCard)
      firstCard = deck.pop()
    }

    if (!firstCard) return

    state.value.drawPile = deck
    state.value.discardPile = [firstCard]
    state.value.currentPlayerIndex = 0
    state.value.direction = 1
    state.value.currentColor = firstCard.color as CardColor
    state.value.gamePhase = 'playing'
    state.value.winner = null
    state.value.winningTeam = null
    state.value.currentRound++
    state.value.message = `Round ${state.value.currentRound}! Your turn.`
  }

  function canPlayCard(card: Card): boolean {
    const top = topCard.value
    if (!top) return true
    if (card.color === 'wild') return true
    return card.color === state.value.currentColor || card.value === top.value
  }

  function getPlayableCards(hand: Card[]): Card[] {
    return hand.filter(canPlayCard)
  }

  function drawCard(count: number = 1): Card[] {
    const drawn: Card[] = []
    for (let i = 0; i < count; i++) {
      if (state.value.drawPile.length === 0) {
        const top = state.value.discardPile.pop()
        if (top) {
          state.value.drawPile = shuffle(state.value.discardPile)
          state.value.discardPile = [top]
        }
      }
      if (state.value.drawPile.length > 0) {
        const card = state.value.drawPile.pop()
        if (card) drawn.push(card)
      }
    }
    return drawn
  }

  function nextPlayer() {
    const numPlayers = state.value.players.length
    state.value.currentPlayerIndex = (state.value.currentPlayerIndex + state.value.direction + numPlayers) % numPlayers

    state.value.players.forEach(p => { p.calledUno = false })

    if (state.value.gamePhase === 'playing') {
      const player = currentPlayer.value
      if (player && player.isAI) {
        state.value.message = `${player.name}'s turn...`
        setTimeout(playAITurn, getDelay())
      } else if (player) {
        state.value.message = 'Your turn! Play a card or draw.'
      }
    }
  }

  function shuffleAllHands() {
    const allCards: Card[] = []
    for (const player of state.value.players) {
      allCards.push(...player.hand)
      player.hand = []
    }

    const shuffledCards = shuffle(allCards)
    const cardsPerPlayer = Math.floor(shuffledCards.length / state.value.players.length)
    let cardIndex = 0

    for (const player of state.value.players) {
      for (let i = 0; i < cardsPerPlayer; i++) {
        const card = shuffledCards[cardIndex]
        if (card) {
          player.hand.push(card)
          cardIndex++
        }
      }
    }

    while (cardIndex < shuffledCards.length) {
      const card = shuffledCards[cardIndex]
      const playerIndex = cardIndex % state.value.players.length
      const player = state.value.players[playerIndex]
      if (card && player) {
        player.hand.push(card)
      }
      cardIndex++
    }

    state.value.message = 'All hands have been shuffled and redistributed!'
  }

  function swapHands(targetPlayerId: number) {
    const player = currentPlayer.value
    const targetPlayer = state.value.players.find(p => p.id === targetPlayerId)

    if (!player || !targetPlayer) return

    const tempHand = player.hand
    player.hand = targetPlayer.hand
    targetPlayer.hand = tempHand

    state.value.message = `${player.isAI ? player.name : 'You'} swapped hands with ${targetPlayer.isAI ? targetPlayer.name : 'you'}!`
    state.value.gamePhase = 'playing'
  }

  function applyCardEffect(card: Card, swapTargetId?: number) {
    switch (card.value) {
      case 'skip':
        nextPlayer()
        break
      case 'reverse':
        state.value.direction = (state.value.direction * -1) as GameDirection
        if (state.value.players.length === 2) {
          nextPlayer()
        }
        break
      case 'draw2': {
        nextPlayer()
        const nextP = currentPlayer.value
        if (nextP) {
          // Show pending draws indicator
          state.value.pendingDraws = { playerId: nextP.id, count: 2 }
          state.value.message = `${nextP.name} must draw 2 cards!`
          // Actually draw after a delay for visual effect
          setTimeout(() => {
            nextP.hand.push(...drawCard(2))
            state.value.pendingDraws = null
            state.value.message = `${nextP.name} drew 2 cards!`
          }, getDelay() / 2)
        }
        break
      }
      case 'wild4': {
        nextPlayer()
        const victim = currentPlayer.value
        if (victim) {
          // Show pending draws indicator
          state.value.pendingDraws = { playerId: victim.id, count: 4 }
          state.value.message = `${victim.name} must draw 4 cards!`
          // Actually draw after a delay for visual effect
          setTimeout(() => {
            victim.hand.push(...drawCard(4))
            state.value.pendingDraws = null
            state.value.message = `${victim.name} drew 4 cards!`
          }, getDelay() / 2)
        }
        break
      }
      case 'wildshuffle': {
        shuffleAllHands()
        break
      }
      case 'wildswap': {
        if (swapTargetId !== undefined) {
          swapHands(swapTargetId)
        }
        break
      }
    }
  }

  function playCard(card: Card, chosenColor?: CardColor, swapTargetId?: number) {
    const player = currentPlayer.value
    if (!player) return

    const cardIndex = player.hand.findIndex(c => c.id === card.id)
    if (cardIndex === -1) return

    player.hand.splice(cardIndex, 1)
    state.value.discardPile.push(card)

    if (card.color === 'wild' && chosenColor) {
      state.value.currentColor = chosenColor
    } else if (card.color !== 'wild') {
      state.value.currentColor = card.color
    }

    if (player.hand.length === 0) {
      const isTeamMode = state.value.settings.gameMode === 'teams'
      const gamesToWin = state.value.settings.gamesToWin

      if (isTeamMode && player.team) {
        // Team mode: team wins the round
        const teamScore = state.value.teamScores.find(t => t.team === player.team)
        if (teamScore) {
          teamScore.wins++
        }

        state.value.winner = player
        state.value.winningTeam = player.team

        const teamName = player.team === 'red' ? 'Your Team' : 'Opponents'
        const wins = teamScore?.wins || 0

        if (wins >= gamesToWin) {
          state.value.gamePhase = 'match-finished'
          state.value.message = player.team === 'red'
            ? 'Your team wins the match!'
            : 'Opponents win the match!'
        } else {
          state.value.gamePhase = 'round-finished'
          state.value.message = `${teamName} won round ${state.value.currentRound}! ${wins}/${gamesToWin} wins`
        }
      } else {
        // FFA mode: individual wins
        const playerScore = state.value.scores.find(s => s.playerId === player.id)
        if (playerScore) {
          playerScore.wins++
        }

        state.value.winner = player
        state.value.winningTeam = null

        if (playerScore && playerScore.wins >= gamesToWin) {
          state.value.gamePhase = 'match-finished'
          state.value.message = player.isAI
            ? `${player.name} wins the match!`
            : 'You win the match!'
        } else {
          state.value.gamePhase = 'round-finished'
          const winnerName = player.isAI ? player.name : 'You'
          state.value.message = `${winnerName} won round ${state.value.currentRound}! ${playerScore?.wins || 0}/${gamesToWin} wins`
        }
      }
      return
    }

    if (player.hand.length === 1 && !player.calledUno) {
      player.hand.push(...drawCard(2))
      state.value.message = `${player.name} forgot to call UNO! Draws 2 cards.`
    }

    applyCardEffect(card, swapTargetId)
    nextPlayer()
  }

  function humanPlayCard(card: Card) {
    if (!isHumanTurn.value || state.value.gamePhase !== 'playing') return
    if (!canPlayCard(card)) {
      state.value.message = "You can't play that card!"
      return
    }

    if (card.color === 'wild') {
      if (card.value === 'wildswap') {
        state.value.gamePhase = 'choosing-swap'
        ;(state.value as Record<string, unknown>).pendingWildCard = card
        state.value.message = 'Choose a player to swap hands with!'
      } else {
        state.value.gamePhase = 'choosing-color'
        ;(state.value as Record<string, unknown>).pendingWildCard = card
        state.value.message = 'Choose a color!'
      }
    } else {
      playCard(card)
    }
  }

  function chooseSwapTarget(playerId: number) {
    const pendingCard = (state.value as Record<string, unknown>).pendingWildCard as Card | undefined
    if (pendingCard) {
      state.value.gamePhase = 'choosing-color'
      ;(state.value as Record<string, unknown>).swapTargetId = playerId
      state.value.message = 'Now choose a color!'
    }
  }

  function chooseColorAfterSwap(color: CardColor) {
    const pendingCard = (state.value as Record<string, unknown>).pendingWildCard as Card | undefined
    const swapTargetId = (state.value as Record<string, unknown>).swapTargetId as number | undefined
    if (pendingCard && swapTargetId !== undefined) {
      state.value.gamePhase = 'playing'
      playCard(pendingCard, color, swapTargetId)
      delete (state.value as Record<string, unknown>).pendingWildCard
      delete (state.value as Record<string, unknown>).swapTargetId
    } else if (pendingCard) {
      state.value.gamePhase = 'playing'
      playCard(pendingCard, color)
      delete (state.value as Record<string, unknown>).pendingWildCard
    }
  }

  function humanDrawCard() {
    if (!isHumanTurn.value || state.value.gamePhase !== 'playing') return

    const player = currentPlayer.value
    if (!player) return

    const drawn = drawCard(1)
    player.hand.push(...drawn)

    const drawnCard = drawn[0]
    if (drawnCard && canPlayCard(drawnCard)) {
      state.value.message = `You drew a ${drawnCard.value}. You can play it!`
    } else {
      state.value.message = 'No playable card. Turn passes.'
      setTimeout(nextPlayer, getDelay() / 2)
    }
  }

  function callUno() {
    if (!isHumanTurn.value) return
    const player = currentPlayer.value
    if (player && player.hand.length === 2) {
      player.calledUno = true
      state.value.message = 'UNO called!'
    }
  }

  // Smarter AI - picks cards strategically
  function scoreCard(card: Card, hand: Card[]): number {
    let score = 0

    // Prefer action cards to slow down opponents
    if (card.value === 'skip' || card.value === 'reverse' || card.value === 'draw2') {
      score += 15
    }

    // Prefer matching color cards we have more of
    const colorCount = hand.filter(c => c.color === card.color).length
    score += colorCount * 3

    // Prefer higher numbers (harder to match)
    const numValue = parseInt(card.value)
    if (!isNaN(numValue)) {
      score += numValue
    }

    // Save wild cards (lower priority unless needed)
    if (card.color === 'wild') {
      score -= 20
    }

    // Wild +4 is powerful when opponent has few cards
    if (card.value === 'wild4') {
      const nextPlayerIndex = (state.value.currentPlayerIndex + state.value.direction + 4) % 4
      const nextPlayer = state.value.players[nextPlayerIndex]
      if (nextPlayer && nextPlayer.hand.length <= 3) {
        score += 30 // Use it to stop them!
      }
    }

    return score
  }

  function getBestColor(hand: Card[]): CardColor {
    const colorCounts: Record<string, number> = { red: 0, blue: 0, green: 0, yellow: 0 }
    for (const card of hand) {
      if (card.color !== 'wild') {
        const count = colorCounts[card.color]
        if (count !== undefined) {
          colorCounts[card.color] = count + 1
        }
      }
    }
    const sortedColors = Object.entries(colorCounts).sort((a, b) => b[1] - a[1])
    return (sortedColors[0]?.[0] || 'red') as CardColor
  }

  function playAITurn() {
    if (state.value.gamePhase !== 'playing') return

    const player = currentPlayer.value
    if (!player || !player.isAI) return

    const playable = getPlayableCards(player.hand)

    if (playable.length > 0) {
      // Score all playable cards and pick the best
      const scoredCards = playable.map(card => ({
        card,
        score: scoreCard(card, player.hand)
      }))
      scoredCards.sort((a, b) => b.score - a.score)

      const cardToPlay = scoredCards[0]?.card
      if (!cardToPlay) return

      if (player.hand.length === 2) {
        player.calledUno = true
      }

      // AI picks best color strategically
      const chosenColor = cardToPlay.color === 'wild'
        ? getBestColor(player.hand.filter(c => c.id !== cardToPlay.id))
        : undefined

      // For swap, AI picks player with fewest cards
      let swapTargetId: number | undefined
      if (cardToPlay.value === 'wildswap') {
        const otherPlayers = state.value.players.filter(p => p.id !== player.id)
        const playerWithFewestCards = otherPlayers.reduce((min, p) =>
          p.hand.length < min.hand.length ? p : min
        )
        swapTargetId = playerWithFewestCards.id
        state.value.message = `${player.name} swaps hands with ${playerWithFewestCards.name}!`
      } else if (cardToPlay.value === 'wildshuffle') {
        state.value.message = `${player.name} plays Shuffle Hands!`
      } else {
        state.value.message = `${player.name} plays ${cardToPlay.value}${chosenColor ? ` and chooses ${chosenColor}` : ''}`
      }

      playCard(cardToPlay, chosenColor, swapTargetId)
    } else {
      const drawn = drawCard(1)
      player.hand.push(...drawn)
      state.value.message = `${player.name} draws a card.`

      const drawnCard = drawn[0]
      if (drawnCard && canPlayCard(drawnCard)) {
        setTimeout(() => {
          if (player.hand.length === 2) player.calledUno = true
          const color = drawnCard.color === 'wild'
            ? getBestColor(player.hand)
            : undefined
          playCard(drawnCard, color)
        }, getDelay() / 2)
      } else {
        nextPlayer()
      }
    }
  }

  return {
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
    chooseColor: chooseColorAfterSwap,
    chooseSwapTarget,
    callUno,
  }
}
