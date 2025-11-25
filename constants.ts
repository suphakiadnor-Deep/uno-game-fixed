import { Card, Color, CardType } from './types';

export const COLORS: Color[] = ['red', 'blue', 'green', 'yellow'];

export const AVATARS = [
  'https://picsum.photos/seed/p1/150/150', // User
  'https://picsum.photos/seed/p2/150/150', // Left
  'https://picsum.photos/seed/p3/150/150', // Top
  'https://picsum.photos/seed/p4/150/150', // Right
];

export const BOT_NAMES = ['Chad', 'Wade', 'Ben', 'Gwen'];

// Helper to generate a unique ID
const uid = () => Math.random().toString(36).substr(2, 9);

export const generateDeck = (): Card[] => {
  const deck: Card[] = [];

  COLORS.forEach(color => {
    // 1 zero
    deck.push({ id: uid(), color, value: '0', type: 'number', score: 0 });

    // 2 of each 1-9
    for (let i = 1; i <= 9; i++) {
      deck.push({ id: uid(), color, value: String(i), type: 'number', score: i });
      deck.push({ id: uid(), color, value: String(i), type: 'number', score: i });
    }

    // 2 of each action
    ['skip', 'reverse', 'draw2'].forEach(action => {
      deck.push({ id: uid(), color, value: action, type: action as CardType, score: 20 });
      deck.push({ id: uid(), color, value: action, type: action as CardType, score: 20 });
    });
  });

  // Wilds
  for (let i = 0; i < 4; i++) {
    deck.push({ id: uid(), color: 'black', value: 'wild', type: 'wild', score: 50 });
    deck.push({ id: uid(), color: 'black', value: 'wild4', type: 'wild4', score: 50 });
  }

  return shuffleDeck(deck);
};

export const shuffleDeck = (deck: Card[]): Card[] => {
  const newDeck = [...deck];
  for (let i = newDeck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newDeck[i], newDeck[j]] = [newDeck[j], newDeck[i]];
  }
  return newDeck;
};