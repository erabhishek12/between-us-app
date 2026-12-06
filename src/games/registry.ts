/**
 * registry.ts — the catalogue of all 21 games.
 *
 * Metadata is eager (the library screen needs it immediately).
 * The game code itself is lazy — the initial bundle must contain no game logic.
 * Between Us alone carries 180 images and a large content file.
 */

import type { Band, Bilingual, PlayMode } from './_shared/GameModule';

export interface GameMeta {
  id: string;
  name: Bilingual;
  tagline: Bilingual;
  icon: string;
  supportedModes: readonly PlayMode[];
  bands?: readonly Band[];
  minutes: string;
  /** Content is authored and validated. Games without it are not listed yet. */
  ready: boolean;
}

const BOTH: readonly PlayMode[] = ['together', 'long-distance'];
const LD_ONLY: readonly PlayMode[] = ['long-distance'];
const ALL_BANDS: readonly Band[] = ['soft', 'sensual', 'wild'];

export const GAMES: readonly GameMeta[] = [
  {
    id: 'tic-tac-toe',
    name: { en: 'Tic-Tac-Toe', hi: 'टिक-टैक-टो' },
    tagline: { en: 'Best of five, quick and sharp', hi: 'पाँच में से, झटपट' },
    icon: 'ic-xo', supportedModes: BOTH, minutes: '1-3', ready: true,
  },
  {
    id: 'connect-four',
    name: { en: 'Connect Four', hi: 'कनेक्ट फ़ोर' },
    tagline: { en: 'Four in a row, drop by drop', hi: 'चार एक लाइन में' },
    icon: 'ic-connect4', supportedModes: BOTH, minutes: '3-6', ready: true,
  },
  {
    id: 'what-was-there',
    name: { en: 'What Was There?', hi: 'क्या-क्या था?' },
    tagline: { en: 'Look, remember, then name them', hi: 'देखो, याद रखो, फिर बताओ' },
    icon: 'ic-tray', supportedModes: BOTH, minutes: '3-6', ready: true,
  },
  {
    id: 'catch-the-feels',
    name: { en: 'Catch the Feels', hi: 'कैच द फ़ील्स' },
    tagline: { en: 'Tap what falls, dodge the bombs', hi: 'गिरती चीज़ें पकड़ो, बम से बचो' },
    icon: 'ic-catch', supportedModes: BOTH, minutes: '2-5', ready: true,
  },
  {
    id: 'dots-boxes',
    name: { en: 'Dots and Boxes', hi: 'डॉट्स एंड बॉक्सेस' },
    tagline: { en: 'Close a box, claim it, go again', hi: 'डिब्बा बंद करो, वो तुम्हारा' },
    icon: 'ic-dots', supportedModes: BOTH, minutes: '5-10', ready: true,
  },
  {
    id: 'between-us',
    name: { en: 'Between Us', hi: 'बिटवीन अस' },
    tagline: { en: 'The card deck, three levels deep', hi: 'कार्ड डेक, तीन लेवल' },
    icon: 'ic-cards', supportedModes: BOTH, bands: ALL_BANDS, minutes: '10-30', ready: true,
  },
  {
    id: 'heart-match',
    name: { en: 'Heart Match', hi: 'हार्ट मैच' },
    tagline: { en: 'Memory pairs, no failure states', hi: 'याददाश्त की जोड़ी' },
    icon: 'ic-hearts', supportedModes: BOTH, minutes: '3-6', ready: true,
  },
  {
    id: 'know-me',
    name: { en: 'How Well Do You Know Me?', hi: 'मुझे कितना जानते हो?' },
    tagline: { en: 'Answer, guess, then swap', hi: 'जवाब दो, अंदाज़ा लगाओ, बदलो' },
    icon: 'ic-quiz', supportedModes: BOTH, minutes: '5-10', ready: true,
  },
  {
    id: 'would-you-rather',
    name: { en: 'Would You Rather', hi: 'क्या चुनोगे' },
    tagline: { en: 'Two options, one reveal', hi: 'दो रास्ते, एक जवाब' },
    icon: 'ic-fork', supportedModes: BOTH, bands: ALL_BANDS, minutes: '3-8', ready: true,
  },
  {
    id: 'truth-or-challenge',
    name: { en: 'Truth or Challenge', hi: 'सच या चुनौती' },
    tagline: { en: 'The light-hearted one', hi: 'हल्का-फुल्का वाला' },
    icon: 'ic-truth', supportedModes: BOTH, minutes: '5-15', ready: true,
  },
  {
    id: 'love-dice',
    name: { en: 'Love Dice', hi: 'लव डाइस' },
    tagline: { en: 'Action and place, rolled', hi: 'काम और जगह, पासे से' },
    icon: 'ic-dice', supportedModes: BOTH, bands: ALL_BANDS, minutes: '2-5', ready: true,
  },
  {
    id: 'brain-battle',
    name: { en: 'Brain Battle', hi: 'ब्रेन बैटल' },
    tagline: { en: 'Fast maths, never repeats', hi: 'तेज़ हिसाब, कभी न दोहराए' },
    icon: 'ic-brain', supportedModes: BOTH, minutes: '2-5', ready: true,
  },
  {
    id: 'couple-puzzle',
    name: { en: 'Couple Puzzle', hi: 'कपल पज़ल' },
    tagline: { en: 'Your own photo, in pieces', hi: 'तुम्हारी फ़ोटो, टुकड़ों में' },
    icon: 'ic-puzzle', supportedModes: BOTH, minutes: '4-10', ready: true,
  },
  {
    id: 'draw-together',
    name: { en: 'Draw Together', hi: 'साथ में बनाओ' },
    tagline: { en: 'One draws, one guesses', hi: 'एक बनाए, एक बूझे' },
    icon: 'ic-draw', supportedModes: LD_ONLY, minutes: '3-10', ready: true,
  },
  {
    id: 'confession-cherry',
    name: { en: 'Confession Cherry', hi: 'कन्फ़ेशन चेरी' },
    tagline: { en: 'I have never... own up', hi: 'मैंने कभी नहीं... सच बोलो' },
    icon: 'ic-never', supportedModes: BOTH, bands: ALL_BANDS, minutes: '5-15', ready: true,
  },
  {
    id: 'dare-me',
    name: { en: 'Dare Me', hi: 'डेयर मी' },
    tagline: { en: 'Pure dares, no way out but pass', hi: 'सिर्फ़ डेयर, बस पास कर सकते हो' },
    icon: 'ic-dare', supportedModes: BOTH, bands: ALL_BANDS, minutes: '5-15', ready: true,
  },
  {
    id: 'spin-the-heart',
    name: { en: 'Spin the Heart', hi: 'स्पिन द हार्ट' },
    tagline: { en: 'Who, what, where', hi: 'कौन, क्या, कहाँ' },
    icon: 'ic-roulette', supportedModes: BOTH, bands: ALL_BANDS, minutes: '5-15', ready: true,
  },
  {
    id: 'scene-setter',
    name: { en: 'Scene Setter', hi: 'सीन सेटर' },
    tagline: { en: 'Two roles, one scene', hi: 'दो किरदार, एक सीन' },
    icon: 'ic-truthdare', supportedModes: BOTH, bands: ALL_BANDS, minutes: '10-20', ready: true,
  },
  {
    id: 'truth-or-tease',
    name: { en: 'Truth or Tease', hi: 'सच या छेड़' },
    tagline: { en: 'Pick your poison', hi: 'अपना ज़हर चुनो' },
    icon: 'ic-kiss', supportedModes: BOTH, bands: ALL_BANDS, minutes: '5-15', ready: true,
  },
  {
    id: 'passion-dice',
    name: { en: 'Passion Dice', hi: 'पैशन डाइस' },
    tagline: { en: 'Roll and obey', hi: 'रोल करो और मानो' },
    icon: 'ic-dice', supportedModes: BOTH, bands: ALL_BANDS, minutes: '2-5', ready: true,
  },
  {
    id: 'blush-quiz',
    name: { en: 'Blush Quiz', hi: 'ब्लश क्विज़' },
    tagline: { en: 'Match answers, score double', hi: 'जवाब मिले तो डबल पॉइंट' },
    icon: 'ic-hot', supportedModes: BOTH, bands: ALL_BANDS, minutes: '5-10', ready: true,
  },
] as const;

export const gameById = (id: string): GameMeta | undefined =>
  GAMES.find((g) => g.id === id);

/**
 * Lazy loaders. Each entry is a dynamic import so no game code lands in the
 * initial bundle. Games are added here as they are built.
 */
export const gameLoaders: Record<string, () => Promise<{ default: unknown }>> = {
  'between-us': () => import('./between-us/BetweenUsGame'),
  'tic-tac-toe': () => import('./tic-tac-toe/TicTacToeGame'),
  'connect-four': () => import('./connect-four/ConnectFourGame'),
  'what-was-there': () => import('./what-was-there/WhatWasThereGame'),
  'catch-the-feels': () => import('./catch-the-feels/CatchTheFeelsGame'),
  'dots-boxes': () => import('./dots-boxes/DotsBoxesGame'),
  'heart-match': () => import('./heart-match/HeartMatchGame'),
  'brain-battle': () => import('./brain-battle/BrainBattleGame'),
  'confession-cherry': () => import('./confession-cherry/ConfessionCherryGame'),
  'dare-me': () => import('./dare-me/DareMeGame'),
  'truth-or-tease': () => import('./truth-or-tease/TruthOrTeaseGame'),
  'truth-or-challenge': () => import('./truth-or-challenge/TruthOrChallengeGame'),
  'love-dice': () => import('./love-dice/DiceGame'),
  'passion-dice': () => import('./passion-dice/PassionDiceGame'),
  'spin-the-heart': () => import('./spin-the-heart/SpinTheHeartGame'),
  'scene-setter': () => import('./scene-setter/SceneSetterGame'),
  'would-you-rather': () => import('./would-you-rather/WouldYouRatherGame'),
  'blush-quiz': () => import('./blush-quiz/BlushQuizGame'),
  'know-me': () => import('./know-me/KnowMeGame'),
  'couple-puzzle': () => import('./couple-puzzle/CouplePuzzleGame'),
  'draw-together': () => import('./draw-together/DrawTogetherGame'),
};

export const isGameImplemented = (id: string): boolean => id in gameLoaders;
