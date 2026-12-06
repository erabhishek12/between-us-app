/**
 * Dice.tsx — a real tumbling 3D die built from six CSS-3D faces.
 *
 * The roll is driven by the seeded RNG so both devices in a long-distance
 * room see the same result from the same seed. The tumble is presentation
 * only: the outcome is decided before the animation starts.
 */

import { useEffect, useRef, useState } from 'react';
import styles from './dice.module.css';

interface Props {
  /** 0-5, the face index to land on. */
  face: number;
  /** Labels shown on each face. */
  labels: string[];
  rolling: boolean;
  tone?: 'a' | 'b';
  size?: number;
}

/** Rotations that bring each face to the front. */
const FACE_ROT = [
  { x: 0, y: 0 },      // 1 front
  { x: 0, y: -90 },    // 2 right
  { x: -90, y: 0 },    // 3 top
  { x: 90, y: 0 },     // 4 bottom
  { x: 0, y: 90 },     // 5 left
  { x: 0, y: 180 },    // 6 back
] as const;

export function Dice({ face, labels, rolling, tone = 'a', size = 108 }: Props) {
  const [spin, setSpin] = useState({ x: 0, y: 0 });
  const turns = useRef(0);

  useEffect(() => {
    const target = FACE_ROT[face % 6] ?? FACE_ROT[0];
    if (rolling) {
      turns.current += 1;
      // Several full turns, then settle on the target face.
      setSpin({
        x: target.x + 360 * (2 + (turns.current % 2)),
        y: target.y + 360 * (3 + (turns.current % 3)),
      });
    } else {
      setSpin({ x: target.x, y: target.y });
    }
  }, [face, rolling]);

  return (
    <div className={styles.scene} style={{ width: size, height: size }}>
      <div
        className={`${styles.die} ${rolling ? styles.rolling : ''}`}
        data-tone={tone}
        style={{
          transform: `rotateX(${spin.x}deg) rotateY(${spin.y}deg)`,
          ['--half' as string]: `${size / 2}px`,
        }}
      >
        {labels.slice(0, 6).map((label, i) => (
          <div key={i} className={`${styles.face} ${styles[`f${i}`]}`}>
            <span>{label}</span>
          </div>
        ))}
      </div>
      <div className={styles.shadow} />
    </div>
  );
}
