export type CardColor = 'red' | 'blue' | 'green' | 'yellow' | 'wild'

export type CardValue =
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9'
  | 'skip' | 'reverse' | 'draw2'
  | 'wild' | 'wild4' | 'wildswap' | 'wildshuffle'

export interface Card {
  id: string
  color: CardColor
  value: CardValue
}

export interface Player {
  id: number
  name: string
  hand: Card[]
  isAI: boolean
  calledUno: boolean
  team?: 'red' | 'blue'  // For team mode
}

export type GameDirection = 1 | -1
export type GameSpeed = 'slow' | 'normal' | 'fast'
export type GameMode = 'ffa' | 'teams'  // Free-for-all or 2v2 teams

export interface GameSettings {
  includeSwapHands: boolean
  includeShuffleHands: boolean
  speed: GameSpeed
  startingCards: number
  gamesToWin: number  // Best of X format (first to win this many games)
  gameMode: GameMode
  playerCount: number  // 2-6 players in FFA mode (ignored in teams mode)
}

export interface TeamScore {
  team: 'red' | 'blue'
  wins: number
}

export interface PlayerScore {
  playerId: number
  wins: number
}

export interface GameState {
  players: Player[]
  drawPile: Card[]
  discardPile: Card[]
  currentPlayerIndex: number
  direction: GameDirection
  currentColor: CardColor
  gamePhase: 'waiting' | 'playing' | 'choosing-color' | 'choosing-swap' | 'round-finished' | 'match-finished'
  winner: Player | null
  winningTeam: 'red' | 'blue' | null  // For team mode
  message: string
  settings: GameSettings
  scores: PlayerScore[]
  teamScores: TeamScore[]  // For team mode
  currentRound: number
  pendingDraws: { playerId: number; count: number } | null  // Shows +2/+4 debt animation
}

export const COLORS: CardColor[] = ['red', 'blue', 'green', 'yellow']

export const COLOR_CLASSES: Record<CardColor, string> = {
  red: 'bg-red-500 border-red-700',
  blue: 'bg-blue-500 border-blue-700',
  green: 'bg-green-500 border-green-700',
  yellow: 'bg-yellow-400 border-yellow-600 text-black',
  wild: 'bg-gradient-to-br from-red-500 via-blue-500 to-green-500 border-purple-700',
}

export const VALUE_DISPLAY: Record<CardValue, string> = {
  '0': '0', '1': '1', '2': '2', '3': '3', '4': '4',
  '5': '5', '6': '6', '7': '7', '8': '8', '9': '9',
  'skip': '⊘',
  'reverse': '⇄',
  'draw2': '+2',
  'wild': '★',
  'wild4': '+4',
  'wildswap': '⇆',
  'wildshuffle': '🔀',
}

export const SPEED_DELAYS: Record<GameSpeed, number> = {
  slow: 3000,
  normal: 1500,
  fast: 600,
}
