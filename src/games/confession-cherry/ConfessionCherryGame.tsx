import { PromptGame, type PromptItem } from '@/games/_shared/PromptGame';
import type { Band, GameContext } from '@/games/_shared/GameModule';
import data from '@content/confession-cherry.json';

const pools = data.bands as Record<Band, PromptItem[]>;

export function ConfessionCherryGame({ ctx }: { ctx: GameContext }) {
  return (
    <PromptGame
      ctx={ctx}
      config={{
        gameId: 'confession-cherry',
        icon: 'ic-never',
        title: { en: 'Confession Cherry', hi: 'कन्फ़ेशन चेरी' },
        pools,
        banded: true,
        turnHint: { en: 'reads it out — both answer', hi: 'पढ़े — दोनों जवाब दें' },
        actions: {
          secondary: { en: 'Never', hi: 'कभी नहीं' },
          primary: { en: 'Done it', hi: 'किया है' },
        },
      }}
    />
  );
}

export default {
  id: 'confession-cherry',
  name: { en: 'Confession Cherry', hi: 'कन्फ़ेशन चेरी' },
  icon: 'ic-never',
  supportedModes: ['together', 'long-distance'] as const,
  bands: ['soft', 'sensual', 'wild'] as const,
  minPlayers: 2 as const, maxPlayers: 2 as const,
  View: ConfessionCherryGame,
};
