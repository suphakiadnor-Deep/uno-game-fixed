export type Color = 'red' | 'blue' | 'green' | 'yellow' | 'black';
export type CardType = 'number' | 'skip' | 'reverse' | 'draw2' | 'wild' | 'wild4';

export interface Card {
  id: string;
  color: Color;
  value: string; // '0'-'9' or action name
  type: CardType;
  score: number;
}

export interface Player {
  id: number;
  name: string;
  isBot: boolean;
  hand: Card[];
  avatar: string;
  level: number;
}

export enum GameStatus {
  LOBBY,
  PLAYING,
  GAME_OVER
}

export interface GameState {
  deck: Card[];
  discardPile: Card[];
  players: Player[];
  currentPlayerIndex: number;
  direction: 1 | -1; // 1 for clockwise, -1 for counter-clockwise
  currentColor: Color; // The active color (important for wild cards)
  status: GameStatus;
  winner: Player | null;
  drawCount: number; // For stacking draw cards logic (simplified to just tracking pending draws if needed, or 0)
}