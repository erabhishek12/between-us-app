/**
 * ChatImage — a photo in the chat log.
 *
 * The `chat` bucket is PRIVATE, so there is no public URL: every image needs
 * a signed link, and those links expire. This resolves one on mount, caches
 * it for the session, and refreshes if it goes stale.
 *
 * It also carries the save affordance. Server-side these files are deleted
 * after 7 days by design, so the download button is not a nicety — it is the
 * only way to keep a photo. That is stated in the UI rather than left for
 * the user to discover the hard way.
 */

import { useEffect, useRef, useState } from 'react';
import { useLang } from '@/services/i18n';
import { Icon } from '@/components/Icon';
import styles from './chatImage.module.css';
import { useBackLayer, isNative, saveBinaryFile, shareFile, openExternal } from '@/native';

/**
 * Session cache of resolved links, keyed by storage path.
 *
 * Without this, every re-render of the message list asked Supabase for a new
 * signed URL for every visible photo — the image element's src changed each
 * time, so pictures visibly reloaded and flickered while scrolling.
 */
const urlCache = new Map<string, string>();

/** Blob -> bare base64 (no data: prefix), which is what Filesystem wants. */
function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read failed'));
    reader.onload = () => {
      const result = String(reader.result ?? '');
      resolve(result.slice(result.indexOf(',') + 1));
    };
    reader.readAsDataURL(blob);
  });
}

interface Props {
  /** Storage path inside the `chat` bucket. */
  path: string | null;
  /** Local blob URL, shown while an outgoing image is still uploading. */
  localUrl?: string | undefined;
  uploading?: boolean | undefined;
  caption?: string | null | undefined;
}

export function ChatImage({ path, localUrl, uploading, caption }: Props) {
  const lang = useLang((s) => s.lang);
  const [url, setUrl] = useState<string | null>(localUrl ?? (path ? urlCache.get(path) ?? null : null));
  const [failed, setFailed] = useState(false);
  const [full, setFull] = useState(false);
  // Android back closes the lightbox instead of leaving the chat.
  useBackLayer(full, () => setFull(false));
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  useEffect(() => {
    // A local blob is already displayable and needs no round trip.
    if (localUrl) { setUrl(localUrl); return; }
    if (!path) return;

    const cached = urlCache.get(path);
    if (cached) { setUrl(cached); return; }

    let cancelled = false;
    void (async () => {
      try {
        const { signedUrl } = await import('@/services/upload');
        // 6 hours: long enough to scroll back through a conversation
        // without re-signing every photo.
        const signed = await signedUrl('chat', path, 6 * 3600);
        if (cancelled || !alive.current) return;
        if (signed) {
          urlCache.set(path, signed);
          setUrl(signed);
        } else {
          setFailed(true);
        }
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => { cancelled = true; };
  }, [path, localUrl]);

  /**
   * Save to the device.
   *
   * A plain <a download> does not work cross-origin — Supabase serves the
   * file from its own domain, so the browser navigates to it instead of
   * downloading. Fetching to a blob first keeps the download behaviour.
   */
  const save = async () => {
    if (!url) return;
    try {
      const res = await fetch(url);
      const blob = await res.blob();

      /**
       * The Android path.
       *
       * These files are deleted server-side after 7 days by design, so this
       * button is not a convenience — it is the only way to keep a photo.
       * A WebView ignores <a download>, so it has to be written through the
       * Filesystem plugin and then handed to the share sheet.
       */
      if (isNative) {
        const base64 = await blobToBase64(blob);
        const name = `between-us-${Date.now()}.webp`;
        const saved = await saveBinaryFile(name, base64, 'image/webp');
        if (saved.ok && saved.uri) {
          await shareFile(saved.uri, {
            title: name,
            text: lang === 'hi' ? 'Between Us से तस्वीर' : 'A photo from Between Us',
            dialogTitle: lang === 'hi' ? 'तस्वीर सेव करो' : 'Save photo',
          });
        }
        return;
      }

      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = `between-us-${Date.now()}.webp`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      // Revoke on the next tick; revoking immediately can cancel the save.
      window.setTimeout(() => URL.revokeObjectURL(objUrl), 4000);
    } catch {
      // Fall back to opening it, so the user can long-press and save.
      // openExternal uses a Custom Tab on Android — window.open there either
      // does nothing or traps the user with no way back.
      void openExternal(url);
    }
  };

  if (failed) {
    return (
      <span className={styles.gone}>
        {lang === 'en'
          ? 'This photo has expired. Photos are kept for 7 days.'
          : 'यह फ़ोटो हट गई। फ़ोटो सिर्फ़ 7 दिन रहती हैं।'}
      </span>
    );
  }

  return (
    <>
      <span className={styles.wrap}>
        {url ? (
          <img
            className={styles.img}
            src={url}
            alt={caption ?? ''}
            loading="lazy"
            onClick={() => setFull(true)}
            onError={() => setFailed(true)}
          />
        ) : (
          <span className={styles.skeleton} aria-hidden="true" />
        )}

        {uploading && (
          <span className={styles.uploading}>
            {lang === 'en' ? 'Sending...' : 'भेज रहे...'}
          </span>
        )}

        {!uploading && url && (
          <button
            type="button"
            className={styles.save}
            onClick={(e) => { e.stopPropagation(); void save(); }}
            aria-label={lang === 'en' ? 'Save to device' : 'फ़ोन में सेव करो'}
            title={lang === 'en' ? 'Save to device' : 'फ़ोन में सेव करो'}
          >
            <Icon name="ui-copy" size={15} alt="" />
          </button>
        )}
      </span>

      {caption && <span className={styles.caption}>{caption}</span>}

      {/* Full-screen viewer. Tapping anywhere closes it. */}
      {full && url && (
        <div
          className={styles.lightbox}
          role="dialog"
          aria-modal="true"
          onClick={() => setFull(false)}
        >
          <img
            className={styles.lightboxImg}
            src={url}
            alt={caption ?? ''}
            /* The signed URL can expire between opening the log and opening
               the lightbox; close rather than show a broken-image box. */
            onError={() => { setFull(false); setFailed(true); }}
          />
          <button
            type="button"
            className={styles.lightboxSave}
            onClick={(e) => { e.stopPropagation(); void save(); }}
          >
            {lang === 'en' ? 'Save to device' : 'फ़ोन में सेव करो'}
          </button>
        </div>
      )}
    </>
  );
}
