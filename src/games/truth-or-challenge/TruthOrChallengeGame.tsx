import { PromptGame, type PromptItem } from '@/games/_shared/PromptGame';
import type { Band, GameContext } from '@/games/_shared/GameModule';
import data from '@content/truth-or-challenge.json';

const items = data.items as (PromptItem & { kind: string })[];
const pools = { soft: items } as Record<Band, PromptItem[]>;

export function TruthOrChallengeGame({ ctx }: { ctx: GameContext }) {
  return (
    <PromptGame
      ctx={ctx}
      config={{
        gameId: 'truth-or-challenge',
        icon: 'ic-truth',
        title: { en: 'Truth or Challenge', hi: 'सच या चुनौती' },
        pools,
        banded: false,
        turnHint: { en: 'takes this one', hi: 'ये इनके लिए' },
        actions: {
          secondary: { en: 'Pass', hi: 'पास' },
          primary: { en: 'Done', hi: 'हो गया' },
        },
      }}
    />
  );
}

export default {
  id: 'truth-or-challenge',
  name: { en: 'Truth or Challenge', hi: 'सच या चुनौती' },
  icon: 'ic-truth',
  supportedModes: ['together', 'long-distance'] as const,
  minPlayers: 2 as const, maxPlayers: 2 as const,
  View: TruthOrChallengeGame,
};
