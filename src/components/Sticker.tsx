/**
 * Sticker — renders any supported sticker format.
 *
 * Telegram packs come as a mixture of three things and people drop them in
 * untouched, so all three have to work:
 *
 *   image   .webp .gif .png .apng   a plain <img>
 *   video   .webm                   VP9 with an alpha channel, so it needs a
 *                                   <video>, not an <img>. An <img> pointing
 *                                   at a .webm renders nothing at all, which
 *                                   is why those stickers were invisible.
 *   lottie  .tgs                    a GZIPPED Lottie JSON. Two problems: it
 *                                   must be inflated first, and it needs a
 *                                   vector renderer. Inflation uses the
 *                                   browser's own DecompressionStream, and
 *                                   lottie-web is imported lazily so the
 *                                   ~250 KB never touches the entry bundle
 *                                   for someone with no .tgs stickers.
 */

import { useEffect, useRef, useState } from 'react';
import { stickerMeta, stickerSrc } from '@/domain/stickers';

interface Props {
  id: string;
  size?: number;
  /** Autoplay video/lottie. Off in the picker grid, on in the chat log. */
  play?: boolean;
  className?: string;
}

export function Sticker({ id, size = 96, className }: Props) {
  const meta = stickerMeta(id);
  const src = stickerSrc(id);
  const kind = meta?.render ?? 'image';

  if (!src) return null;
  if (kind === 'video') return <VideoSticker src={src} size={size} className={className} />;
  if (kind === 'lottie') return <LottieSticker src={src} size={size} className={className} />;

  return (
    <img
      className={className}
      src={src}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      style={{ width: size, height: size, objectFit: 'contain' }}
      onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
    />
  );
}

/**
 * WebM sticker.
 *
 * muted + playsInline are both REQUIRED: without muted, autoplay is blocked
 * by every browser, and without playsInline iOS takes the video fullscreen
 * the moment it starts.
 */
function VideoSticker({ src, size, className }: { src: string; size: number; className?: string | undefined }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;

  return (
    <video
      className={className}
      src={src}
      width={size}
      height={size}
      autoPlay
      loop
      muted
      playsInline
      // Transparent WebM has no poster; this stops a black flash on load.
      style={{ width: size, height: size, objectFit: 'contain', background: 'transparent' }}
      onError={() => setFailed(true)}
    />
  );
}

/**
 * Telegram .tgs sticker.
 *
 * A .tgs is gzip-compressed Lottie JSON. DecompressionStream is available in
 * every browser that matters and costs nothing, so no inflate library is
 * needed — only the renderer, which is loaded on demand.
 */
function LottieSticker({ src, size, className }: { src: string; size: number; className?: string | undefined }) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let anim: any = null;

    void (async () => {
      try {
        const res = await fetch(src);
        if (!res.ok) throw new Error('not found');

        let json: unknown;
        // A .tgs is always gzipped, but a few exporters ship plain JSON with
        // the same extension, so try inflating and fall back to reading it
        // directly rather than failing outright.
        const buf = await res.arrayBuffer();
        try {
          const ds = new DecompressionStream('gzip');
          const stream = new Blob([buf]).stream().pipeThrough(ds);
          json = JSON.parse(await new Response(stream).text());
        } catch {
          json = JSON.parse(new TextDecoder().decode(buf));
        }

        if (cancelled || !host.current) return;

        const lottie = (await import('lottie-web')).default;
        anim = lottie.loadAnimation({
          container: host.current,
          renderer: 'svg',
          loop: true,
          autoplay: true,
          animationData: json,
        });
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();

    return () => {
      cancelled = true;
      // Lottie keeps a rAF loop alive; not destroying it leaks one animation
      // per sticker every time the picker is opened.
      if (anim) anim.destroy();
    };
  }, [src]);

  if (failed) return null;

  return (
    <div
      ref={host}
      className={className}
      style={{ width: size, height: size }}
      aria-hidden="true"
    />
  );
}
