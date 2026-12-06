import { PromptGame, type PromptItem } from '@/games/_shared/PromptGame';
import type { Band, GameContext } from '@/games/_shared/GameModule';
import data from '@content/dare-me.json';

const pools = data.bands as Record<Band, PromptItem[]>;

export function DareMeGame({ ctx }: { ctx: GameContext }) {
  return (
    <PromptGame
      ctx={ctx}
      config={{
        gameId: 'dare-me',
        icon: 'ic-dare',
        title: { en: 'Dare Me', hi: 'डेयर मी' },
        pools,
        banded: true,
        turnHint: { en: 'flips — partner performs', hi: 'पलटे — दूसरा करे' },
        actions: {
          secondary: { en: 'Pass', hi: 'पास' },
          primary: { en: 'Done', hi: 'हो गया' },
        },
      }}
    />
  );
}

export default {
  id: 'dare-me',
  name: { en: 'Dare Me', hi: 'डेयर मी' },
  icon: 'ic-dare',
  supportedModes: ['together', 'long-distance'] as const,
  bands: ['soft', 'sensual', 'wild'] as const,
  minPlayers: 2 as const, maxPlayers: 2 as const,
  View: DareMeGame,
};
