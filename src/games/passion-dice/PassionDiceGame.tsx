import { PassionDiceGame } from '@/games/love-dice/DiceGame';
import type { GameContext } from '@/games/_shared/GameModule';

export { PassionDiceGame };

export default {
  id: 'passion-dice',
  name: { en: 'Passion Dice', hi: 'पैशन डाइस' },
  icon: 'ic-dice',
  supportedModes: ['together', 'long-distance'] as const,
  bands: ['soft', 'sensual', 'wild'] as const,
  minPlayers: 2 as const, maxPlayers: 2 as const,
  View: (p: { ctx: GameContext }) => PassionDiceGame(p),
};
