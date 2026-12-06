/**
 * GuideDiagram.tsx — a big, readable picture of the screen with the button
 * you need to press ringed, numbered and labelled.
 *
 * WHY DRAWN, NOT SCREENSHOTTED
 * ----------------------------
 * Screenshots go stale the moment a layout changes, cannot be localised, and
 * would have to be regenerated for every one of 21 games. These are drawn
 * from the app's own palette, so they always match and the caption follows
 * the language toggle.
 *
 * SIZE
 * ----
 * The first version was 148px wide and unreadable — you could see there was
 * a ring but not what it was around. This is 280px, the callout text is
 * inside the artwork next to the ring rather than beneath it, and the step
 * number sits on the ring itself.
 */

import { useLang } from '@/services/i18n';
import styles from './GuideDiagram.module.css';

export type DiagramKind =
  | 'pick-band'
  | 'tap-card'
  | 'turn-row'
  | 'reactions'
  | 'room-code'
  | 'grid-tap'
  | 'columns';

interface Props {
  kind: DiagramKind;
  label?: { en: string; hi: string };
  /** Shown inside the highlight ring, tying the picture to the step number. */
  step?: number;
}

// A tall phone plus a right-hand gutter for the callout.
const W = 300;
const H = 330;
const PX = 20;          // phone left edge
const PY = 16;          // phone top edge
const PW = 172;         // phone width
const PH = 300;         // phone height

export function GuideDiagram({ kind, label, step }: Props) {
  const lang = useLang((s) => s.lang);
  const text = label ? (lang === 'hi' ? label.hi : label.en) : null;

  return (
    <div className={styles.wrap}>
      <svg viewBox={`0 0 ${W} ${H}`} className={styles.svg} role="img"
           aria-label={text ?? 'Screen diagram'}>
        <defs>
          <linearGradient id="gdScreen" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFF0F6" />
            <stop offset="100%" stopColor="#F8D7E6" />
          </linearGradient>
          <linearGradient id="gdAccent" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FF6FA5" />
            <stop offset="100%" stopColor="#C2185B" />
          </linearGradient>
          <filter id="gdShadow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#C2185B" floodOpacity="0.2" />
          </filter>
        </defs>

        {/* phone shell */}
        <rect x={PX} y={PY} width={PW} height={PH} rx="22"
              fill="#fff" stroke="#D9A0BC" strokeWidth="3" filter="url(#gdShadow)" />
        <rect x={PX + 7} y={PY + 7} width={PW - 14} height={PH - 14} rx="16"
              fill="url(#gdScreen)" />

        {/* status chrome, so it reads as a phone at a glance */}
        <rect x={PX + 18} y={PY + 18} width="46" height="8" rx="4" fill="#EEB9CE" />
        <circle cx={PX + PW - 26} cy={PY + 22} r="6" fill="#EEB9CE" />

        <Body kind={kind} step={step} />
      </svg>

      {text && <p className={styles.caption}>{text}</p>}
    </div>
  );
}

/**
 * Highlight ring, step badge and a pointer line out to the gutter.
 *
 * The pointer matters: on a busy screen a ring alone still leaves you
 * scanning. A line from the ring to the caption removes the guesswork.
 */
function Ring({
  x, y, w, h, r = 12, step, side = 'right',
}: {
  x: number; y: number; w: number; h: number; r?: number;
  step?: number | undefined; side?: 'right' | 'top';
}) {
  const cx = x + w / 2;
  const badgeX = side === 'right' ? x + w + 16 : cx;
  // 22, not 18: at 18 the badge overlapped the element it points at in
  // the columns diagram, hiding the very thing being highlighted.
  const badgeY = side === 'right' ? y + h / 2 : y - 22;

  return (
    <>
      {/* dim ring underneath widens the visual weight without hiding art */}
      <rect x={x - 7} y={y - 7} width={w + 14} height={h + 14} rx={r + 7}
            fill="none" stroke="#FFC24B" strokeWidth="2" opacity="0.4" />
      <rect x={x - 4} y={y - 4} width={w + 8} height={h + 8} rx={r + 4}
            fill="none" stroke="#FFA000" strokeWidth="3.5" className="gdRing" />

      {/* leader line out to the number */}
      {side === 'right' && (
        <line x1={x + w + 4} y1={y + h / 2} x2={badgeX - 11} y2={badgeY}
              stroke="#FFA000" strokeWidth="2.5" strokeDasharray="4 3" />
      )}

      {step !== undefined && (
        <>
          <circle cx={badgeX} cy={badgeY} r="13" fill="#FFA000" />
          <text x={badgeX} y={badgeY + 5} textAnchor="middle"
                fontSize="15" fontWeight="800" fill="#fff"
                fontFamily="system-ui, sans-serif">{step}</text>
        </>
      )}
    </>
  );
}

function Body({ kind, step }: { kind: DiagramKind; step?: number | undefined }) {
  const L = PX + 20;                 // content left
  const CW = PW - 40;                // content width

  switch (kind) {
    case 'pick-band':
      return (
        <>
          <rect x={L} y={PY + 46} width="86" height="9" rx="4.5" fill="#E2A6C0" />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect x={L} y={PY + 74 + i * 44} width={CW} height="34" rx="12"
                    fill={i === 0 ? 'url(#gdAccent)' : '#fff'}
                    stroke={i === 0 ? 'none' : '#F0C8D9'} strokeWidth="2" />
              <rect x={L + 14} y={PY + 87 + i * 44} width={i === 0 ? 44 : 38} height="8" rx="4"
                    fill={i === 0 ? 'rgba(255,255,255,0.85)' : '#E9BDD1'} />
            </g>
          ))}
          <Ring x={L} y={PY + 74} w={CW} h={34} step={step} />
        </>
      );

    case 'tap-card':
      return (
        <>
          <rect x={L} y={PY + 52} width={CW} height="132" rx="14"
                fill="#fff" stroke="#F0C8D9" strokeWidth="2" />
          {[0, 1, 2].map((i) => (
            <rect key={i} x={L + 16} y={PY + 82 + i * 20} width={CW - 32 - i * 16} height="8"
                  rx="4" fill="#EEC3D5" />
          ))}
          <rect x={L} y={PY + 226} width={CW} height="40" rx="20" fill="url(#gdAccent)" />
          <rect x={L + CW / 2 - 22} y={PY + 242} width="44" height="8" rx="4"
                fill="rgba(255,255,255,0.9)" />
          <Ring x={L} y={PY + 226} w={CW} h={40} r={20} step={step} side="top" />
        </>
      );

    case 'turn-row':
      return (
        <>
          <rect x={L} y={PY + 48} width="52" height="26" rx="13" fill="url(#gdAccent)" />
          <rect x={L + 62} y={PY + 57} width="30" height="8" rx="4" fill="#E2A6C0" />
          <rect x={L + CW - 52} y={PY + 48} width="52" height="26" rx="13"
                fill="#fff" stroke="#F0C8D9" strokeWidth="2" />
          <Ring x={L} y={PY + 48} w={52} h={26} r={13} step={step} side="top" />
          <rect x={L} y={PY + 100} width={CW} height="120" rx="14"
                fill="#fff" stroke="#F0C8D9" strokeWidth="2" />
        </>
      );

    case 'reactions':
      return (
        <>
          <rect x={L} y={PY + 48} width={CW} height="130" rx="14"
                fill="#fff" stroke="#F0C8D9" strokeWidth="2" />
          {/* floating sticker, showing the effect */}
          <circle cx={L + 34} cy={PY + 108} r="12" fill="#FF6FA5" opacity="0.9" />
          <circle cx={L + 58} cy={PY + 80} r="8" fill="#8E5BE0" opacity="0.6" />
          {/* the two dock buttons */}
          <circle cx={PX + PW - 58} cy={PY + PH - 44} r="17"
                  fill="#fff" stroke="#F0C8D9" strokeWidth="2" />
          <circle cx={PX + PW - 58} cy={PY + PH - 44} r="7" fill="#FF3D7F" />
          <circle cx={PX + PW - 22} cy={PY + PH - 44} r="17"
                  fill="#fff" stroke="#F0C8D9" strokeWidth="2" />
          <rect x={PX + PW - 30} y={PY + PH - 50} width="16" height="11" rx="3.5" fill="#8E5BE0" />
          <Ring x={PX + PW - 78} y={PY + PH - 62} w={73} h={36} r={18} step={step} side="top" />
        </>
      );

    case 'room-code':
      return (
        <>
          <rect x={L} y={PY + 66} width={CW} height="52" rx="14"
                fill="#fff" stroke="#F0C8D9" strokeWidth="2" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={i} x={L + 14 + i * 18} y={PY + 82} width="12" height="20" rx="3"
                  fill="#C2185B" />
          ))}
          <Ring x={L} y={PY + 66} w={CW} h={52} r={14} step={step} side="top" />
          <rect x={L} y={PY + 142} width={CW} height="38" rx="19" fill="url(#gdAccent)" />
        </>
      );

    case 'grid-tap':
      return (
        <>
          {Array.from({ length: 16 }, (_, i) => {
            const r = Math.floor(i / 4);
            const c = i % 4;
            const on = i === 5;
            return (
              <rect key={i} x={L + c * 33} y={PY + 70 + r * 33} width="28" height="28" rx="8"
                    fill={on ? 'url(#gdAccent)' : '#fff'}
                    stroke="#F0C8D9" strokeWidth="1.8" />
            );
          })}
          <Ring x={L + 33} y={PY + 103} w={28} h={28} r={8} step={step} />
        </>
      );

    case 'columns':
      return (
        <>
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={L + i * 27} y={PY + 54} width="23" height="14" rx="6"
                  fill={i === 2 ? '#FFC24B' : '#FFE0EC'} />
          ))}
          <rect x={L - 4} y={PY + 78} width={CW + 8} height="128" rx="14" fill="#8E5BE0" />
          {Array.from({ length: 20 }, (_, i) => {
            const r = Math.floor(i / 5);
            const c = i % 5;
            const filled = i === 17;
            return (
              <circle key={i} cx={L + 8 + c * 27} cy={PY + 100 + r * 28} r="10"
                      fill={filled ? '#FF3D7F' : '#fff'} />
            );
          })}
          <Ring x={L + 54} y={PY + 54} w={23} h={14} r={7} step={step} side="top" />
        </>
      );
  }
}
