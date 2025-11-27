export interface Point {
  x: number;
  y: number;
}

export interface Vector {
  x: number;
  y: number;
}

export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER',
  LOADING = 'LOADING',
  PERMISSION_DENIED = 'PERMISSION_DENIED'
}

export interface FruitEntity {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  rotationSpeed: number;
  radius: number;
  type: FruitType;
  color: string;
  sliced: boolean;
  emoji: string;
}

export interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

export type FruitType = 'APPLE' | 'BANANA' | 'ORANGE' | 'WATERMELON' | 'PINEAPPLE' | 'BOMB';

export const FRUIT_TYPES: Record<string, { color: string; emoji: string; radius: number; score: number }> = {
  APPLE: { color: '#ef4444', emoji: '🍎', radius: 30, score: 10 },
  BANANA: { color: '#eab308', emoji: '🍌', radius: 35, score: 15 },
  ORANGE: { color: '#f97316', emoji: '🍊', radius: 30, score: 10 },
  WATERMELON: { color: '#10b981', emoji: '🍉', radius: 40, score: 25 },
  PINEAPPLE: { color: '#f59e0b', emoji: '🍍', radius: 35, score: 20 },
  BOMB: { color: '#000000', emoji: '💣', radius: 25, score: -50 },
};