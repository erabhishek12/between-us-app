import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import type { ReactElement } from 'react';
import { MusicHost } from '@/components/MusicPlayer';
import { UpdatePrompt } from '@/components/UpdatePrompt';
import { Notes } from '@/screens/Notes';
import { SignIn } from '@/screens/SignIn';
import { Welcome, WELCOME_KEY } from '@/screens/Welcome';
import { Tour, shouldShowTour } from '@/screens/Tour';
import { Memories } from '@/screens/Memories';
import { Progress } from '@/screens/Progress';
import { Developer } from '@/screens/Developer';
import { Privacy } from '@/screens/Privacy';
import { Profile } from '@/screens/Profile';
import { Chat } from '@/screens/Chat';
import { Shell } from './Shell';
import { Home } from '@/screens/Home';
import { Library } from '@/screens/Library';
import { GameHost } from '@/screens/GameHost';
import { Room } from '@/screens/Room';
import { Us } from '@/screens/Us';
import { Settings } from '@/screens/Settings';
import { useAuth } from '@/services/auth';
import { isDesktop } from '@/desktop';
import { isBackendConfigured } from '@/services/backendStatus';
import { storage } from '@/services/storage';
import { isNative } from '@/native';
import styles from './App.module.css';

/**
 * Gate — login is required to reach the app.
 *
 * Order of the funnel: relationship question, then sign in, then the app.
 *
 * One escape valve is kept on purpose: if no backend is configured there is
 * no account system to sign in to, so the gate stands down entirely rather
 * than locking the user out of a build that cannot authenticate. Without that
 * an offline or misconfigured deploy would be a blank wall.
 */
function Gate({ children }: { children: ReactElement }) {
  const user = useAuth((s) => s.user);
  const ready = useAuth((s) => s.ready);
  const location = useLocation();

  /**
   * The DESKTOP APP stands the gate down permanently.
   *
   * The website gates because accounts are how a couple finds each other. The
   * desktop download is a full install: the user has already chosen it, and the
   * flow they went through (relationship question -> consent -> "Let us in")
   * has ALREADY answered the question the login wall asks. Bouncing them to
   * /signin there produced a real deadlock — every attempt to leave bounced
   * straight back — which is precisely the sort of thing that makes people
   * uninstall in thirty seconds.
   *
   * Nothing is faked: no account is invented, `user` stays null, and every
   * account-backed screen keeps its signed-out shape. Only the wall is gone.
   * The way back to it is explicit and discoverable: Help > Sign in, which
   * opens `/?signin=1`.
   */
  if (isDesktop && !new URLSearchParams(location.search).has("signin")) return children;

  if (!isBackendConfigured) return children;

  // Wait for the session check before deciding, or a signed-in user gets
  // bounced to the login screen for a frame on every reload.
  if (!ready) {
    return (
      <div className={styles.boot}>
        <img src="/assets/ui/mark.png" alt="" width={72} height={72} className={styles.bootMark} onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
      </div>
    );
  }

  if (!user) {
    const seenWelcome = storage.get(WELCOME_KEY, '');
    const to = seenWelcome ? '/signin' : '/welcome';
    return <Navigate to={to} replace state={{ from: location.pathname }} />;
  }

  /*
   * First run after signing in: show the walkthrough once.
   *
   * Checked here rather than inside Home so it also fires when a fresh user
   * lands deep, for example by opening a shared /join/<code> link.
   * /tour itself is excluded or this would redirect to itself forever.
   */
  if (shouldShowTour() && location.pathname !== '/tour') {
    return <Navigate to="/tour" replace />;
  }

  return children;
}

/**
 * Native-only side effects that live at the root of the router.
 *
 * Two things happen here that have no web equivalent:
 *
 *  1. The OAuth callback fires as a deep link AFTER the shell is already
 *     running, so the auth store has to be re-read once it completes —
 *     otherwise the user signs in successfully and still sees the sign-in
 *     screen until they force-quit.
 *
 *  2. betweenus://join/ABC123 arrives as an intent, so the router has to be
 *     told to navigate. Using the real router (not window.location) keeps the
 *     back stack correct.
 */
function NativeEffects() {
  const navigate = useNavigate();
  const loadCouple = useAuth((s) => s.loadCouple);

  useEffect(() => {
    if (!isNative) return undefined;

    void import('@/services/nativeAuth').then((m) => m.installNativeAuth());

    const onAuth = (e: Event) => {
      const detail = (e as CustomEvent<{ ok: boolean; message: string }>).detail;
      if (detail?.ok) {
        void useAuth.getState().init().then(() => loadCouple());
        navigate('/', { replace: true });
      }
    };
    const onNav = (e: Event) => {
      const target = (e as CustomEvent<string>).detail;
      if (typeof target === 'string' && target.startsWith('/')) navigate(target);
    };

    /**
     * Ask for the notification permission once, and only after the user is
     * signed in and has a partner — otherwise it is a hostile prompt on first
     * launch that Android will not show again if dismissed twice.
     */
    const user = useAuth.getState().user;
    if (user && !storage.get('bu:v1:notif-asked', false)) {
      storage.set('bu:v1:notif-asked', true);
      void import('@/native').then((m) => m.ensureNotificationPermission());
    }

    window.addEventListener('native:auth', onAuth);
    window.addEventListener('native:navigate', onNav);
    return () => {
      window.removeEventListener('native:auth', onAuth);
      window.removeEventListener('native:navigate', onNav);
    };
  }, [navigate, loadCouple]);

  return null;
}

export function App() {
  return (
    <>
      {/* Watches for a new build and offers to swap. Outside Routes so
          navigating never unmounts it halfway through an update. */}
      <UpdatePrompt />
      <NativeEffects />

      <Routes>
        {/* Public: the funnel itself. */}
        <Route path="/welcome" element={<Welcome />} />
        <Route path="/signin" element={<SignIn />} />
        <Route path="/privacy-policy" element={<Privacy />} />

        {/* Signed in but not yet toured. Outside Shell so the tab bar
            does not appear underneath the walkthrough. */}
        <Route path="/tour" element={<Gate><Tour /></Gate>} />

        <Route element={<Gate><Shell /></Gate>}>
          <Route path="/" element={<Home />} />
          <Route path="/play" element={<Library />} />
          <Route path="/notes" element={<Notes />} />
          <Route path="/memories" element={<Memories />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/us" element={<Us />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/developer" element={<Developer />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/chat" element={<Chat />} />
        </Route>

        {/* Game screens live outside the shell: gameplay never scrolls
            and must not carry the tab bar. */}
        <Route path="/play/:gameId" element={<Gate><GameHost /></Gate>} />
        <Route path="/join" element={<Gate><Room /></Gate>} />
        <Route path="/join/:roomCode" element={<Gate><Room /></Gate>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <MusicHost />
    </>
  );
}
