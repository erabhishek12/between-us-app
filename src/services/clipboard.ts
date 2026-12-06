/**
 * clipboard.ts — copying that actually works everywhere.
 *
 * `navigator.clipboard` is undefined outside a secure context. That includes
 * plain http:// and, crucially, `http://192.168.x.x:5173` — which is exactly
 * how the app is opened on a phone during local testing. The room-code
 * button silently did nothing there, and since the call was fire-and-forget
 * (`void navigator.clipboard?.writeText(...)`) the UI still flashed
 * "Copied", so a failure was indistinguishable from success.
 *
 * This tries the modern API, falls back to a hidden textarea with
 * execCommand, and reports honestly whether the text made it.
 */

export async function copyText(text: string): Promise<boolean> {
  // Preferred path: available on https and on localhost.
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Permission denied, or not focused. Fall through to the legacy path.
    }
  }

  // Legacy path. Deprecated but still the only thing that works over plain
  // http, which is how a phone on the same Wi-Fi reaches a dev server.
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    // Keep it off-screen and non-disruptive: no scroll jump, no zoom on iOS.
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '0';
    ta.style.width = '1px';
    ta.style.height = '1px';
    ta.style.padding = '0';
    ta.style.border = 'none';
    ta.style.outline = 'none';
    ta.style.boxShadow = 'none';
    ta.style.background = 'transparent';
    ta.style.opacity = '0';
    document.body.appendChild(ta);

    // iOS ignores select() on a readonly field unless the range is explicit.
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);

    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
