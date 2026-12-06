/**
 * pwa-register-stub.ts — the no-service-worker build of `virtual:pwa-register`.
 *
 * A packaged APK is immutable: the assets inside it ARE the current build.
 * A service worker layered on top can only serve stale ones. vite.config.ts
 * swaps this file in for `virtual:pwa-register*` whenever .capacitor-build
 * exists, so UpdatePrompt keeps compiling and simply never finds an update —
 * because in an APK there is nothing to update over the air; Play handles it.
 */

type Setter<T> = (value: T) => void;
type RegisterSWOptions = {
  immediate?: boolean;
  onRegisteredSW?: (url: string, registration?: unknown) => void;
  onNeedRefresh?: () => void;
  onOfflineReady?: () => void;
  onRegistered?: (registration?: unknown) => void;
  onRegisterError?: (error: unknown) => void;
};

const noop = () => Promise.resolve();
const noopVoid = () => undefined;

export function registerSW(_options?: RegisterSWOptions) {
  return async (_reload?: boolean) => undefined;
}

export function useRegisterSW(_options?: RegisterSWOptions) {
  return {
    needRefresh: [false, noopVoid as Setter<boolean>] as [boolean, Setter<boolean>],
    offlineReady: [false, noopVoid as Setter<boolean>] as [boolean, Setter<boolean>],
    updateServiceWorker: noop,
  };
}

export default useRegisterSW;
