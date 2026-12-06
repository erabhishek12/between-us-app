import { useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { useLang } from '@/services/i18n';
import { sound } from '@/services/sound';
import { PromptGame, type PromptItem } from '@/games/_shared/PromptGame';
import type { Band, GameContext } from '@/games/_shared/GameModule';
import data from '@content/truth-or-tease.json';
import shared from '@/games/_shared/shared.module.css';

const all = data.bands as Record<Band, (PromptItem & { kind: string })[]>;

/** The player picks their poison first, so the pool is filtered by kind. */
export function TruthOrTeaseGame({ ctx }: { ctx: GameContext }) {
  const lang = useLang((s) => s.lang);
  const [kind, setKind] = useState<'truth' | 'tease' | null>(null);

  if (!kind) {
    return (
      <div className={shared.centered}>
        <Icon name="ic-kiss" size={60} alt="" />
        <h2>{lang === 'en' ? 'Truth or Tease' : 'सच या छेड़'}</h2>
        <p className={shared.muted}>
          {lang === 'en' ? 'Pick one for your partner.' : 'अपने पार्टनर के लिए एक चुनो।'}
        </p>
        <Button full onClick={() => { sound.unlock(); sound.play('ui-tap'); setKind('truth'); }}>
          {lang === 'en' ? 'Truth' : 'सच'}
        </Button>
        <Button full variant="secondary" onClick={() => { sound.unlock(); sound.play('ui-tap'); setKind('tease'); }}>
          {lang === 'en' ? 'Tease' : 'छेड़'}
        </Button>
      </div>
    );
  }

  const pools = Object.fromEntries(
    (Object.keys(all) as Band[]).map((b) => [b, (all[b] ?? []).filter((i) => i.kind === kind)]),
  ) as Record<Band, PromptItem[]>;

  return (
    <PromptGame
      ctx={ctx}
      config={{
        gameId: `truth-or-tease-${kind}`,
        icon: 'ic-kiss',
        title: { en: 'Truth or Tease', hi: 'सच या छेड़' },
        pools,
        banded: true,
        turnHint: kind === 'truth'
          ? { en: 'answer honestly', hi: 'सच बोलो' }
          : { en: 'perform it', hi: 'करके दिखाओ' },
        actions: {
          secondary: { en: 'Refuse', hi: 'मना' },
          primary: { en: 'Done', hi: 'हो गया' },
        },
      }}
    />
  );
}

export default {
  id: 'truth-or-tease',
  name: { en: 'Truth or Tease', hi: 'सच या छेड़' },
  icon: 'ic-kiss',
  supportedModes: ['together', 'long-distance'] as const,
  bands: ['soft', 'sensual', 'wild'] as const,
  minPlayers: 2 as const, maxPlayers: 2 as const,
  View: TruthOrTeaseGame,
};
