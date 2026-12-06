/**
 * Icon.tsx — every icon in this product is a raster image.
 * No SVG, no icon fonts, no emoji characters. See THEME.md section 4.
 *
 * MISSING FILES FAIL QUIETLY
 * --------------------------
 * A referenced icon that has no file used to render as the browser's broken
 * image placeholder — a grey box with a torn-page glyph. That is far worse
 * than showing nothing, and it is exactly what appeared on the tour page.
 *
 * Now a load failure hides the element and leaves its space, so a toolbar
 * keeps its spacing and a label keeps its alignment while the art is still
 * being added.
 */

import { useState } from 'react';
import { assets } from '@/domain/assets';

interface Props {
  name: string;
  size?: number | undefined;
  alt?: string | undefined;
  /** CSS-module lookups are `string | undefined`, so accept that. */
  className?: string | undefined;
}

export function Icon({ name, size = 24, alt = '', className }: Props) {
  const [failed, setFailed] = useState(false);

  // Reserve the space so the layout does not shift once the file is added.
  if (failed) {
    return (
      <span
        className={className}
        aria-hidden="true"
        style={{ width: size, height: size, flexShrink: 0, display: 'inline-block' }}
      />
    );
  }

  return (
    <img
      src={assets.ui(name)}
      width={size}
      height={size}
      alt={alt}
      aria-hidden={alt === '' ? true : undefined}
      className={className}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      style={{ width: size, height: size, objectFit: 'contain', flexShrink: 0 }}
    />
  );
}
