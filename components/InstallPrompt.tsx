'use client';

import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';

const DISMISSED_KEY = 'mavuno-install-prompt-dismissed';
const subscribeToClient = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

type InstallContextValue = {
  standalone: boolean;
  dismissed: boolean;
  canInstall: boolean;
  showIOSHint: boolean;
  installing: boolean;
  dismissPrompt: () => void;
  installApp: () => Promise<void>;
};

const InstallContext = createContext<InstallContextValue | null>(null);

function isBeforeInstallPromptEvent(event: Event): event is BeforeInstallPromptEvent {
  return 'prompt' in event && typeof (event as BeforeInstallPromptEvent).prompt === 'function';
}

function isIOSDevice() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function isSafari() {
  return /Safari/i.test(navigator.userAgent)
    && !/(CriOS|FxiOS|EdgiOS|OPiOS|Chrome|Chromium|Android)/i.test(navigator.userAgent);
}

export function InstallPromptProvider({ children }: Readonly<{ children: ReactNode }>) {
  const deferredPrompt = useRef<BeforeInstallPromptEvent | null>(null);
  const [standalone, setStandalone] = useState(() => {
    if (typeof window === 'undefined') return false;
    const appleNavigator = navigator as Navigator & { standalone?: boolean };
    return window.matchMedia('(display-mode: standalone)').matches || appleNavigator.standalone === true;
  });
  const [dismissed, setDismissed] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(DISMISSED_KEY) === 'true';
    } catch (error) {
      console.error('Could not read the Mavuno install prompt preference.', error);
      return false;
    }
  });
  const [canInstall, setCanInstall] = useState(false);
  const [showIOSHint] = useState(() => typeof window !== 'undefined' && isIOSDevice() && isSafari());
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    const displayMode = window.matchMedia('(display-mode: standalone)');
    const updateStandalone = () => {
      const appleNavigator = navigator as Navigator & { standalone?: boolean };
      setStandalone(displayMode.matches || appleNavigator.standalone === true);
    };

    displayMode.addEventListener('change', updateStandalone);

    const onBeforeInstallPrompt = (event: Event) => {
      if (!isBeforeInstallPromptEvent(event)) return;
      event.preventDefault();
      deferredPrompt.current = event;
      setCanInstall(true);
    };
    const onInstalled = () => {
      deferredPrompt.current = null;
      setCanInstall(false);
      setStandalone(true);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onInstalled);

    return () => {
      displayMode.removeEventListener('change', updateStandalone);
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  function dismissPrompt() {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISSED_KEY, 'true');
    } catch (error) {
      console.error('Could not save the Mavuno install prompt preference.', error);
    }
  }

  async function installApp() {
    const prompt = deferredPrompt.current;
    if (!prompt) return;

    setInstalling(true);
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      deferredPrompt.current = null;
      setCanInstall(false);
      if (choice.outcome === 'accepted') setStandalone(true);
      else dismissPrompt();
    } catch (error) {
      console.error('The Mavuno install prompt could not be opened.', error);
    } finally {
      setInstalling(false);
    }
  }

  return (
    <InstallContext.Provider value={{
      standalone,
      dismissed,
      canInstall,
      showIOSHint,
      installing,
      dismissPrompt,
      installApp,
    }}>
      {children}
    </InstallContext.Provider>
  );
}

export default function InstallPrompt() {
  const install = useContext(InstallContext);
  const mounted = useSyncExternalStore(subscribeToClient, getClientSnapshot, getServerSnapshot);
  const [showBrowserInstructions, setShowBrowserInstructions] = useState(false);

  if (!install) throw new Error('InstallPrompt must be rendered inside InstallPromptProvider.');
  if (!mounted || install.standalone || install.dismissed) return null;

  return (
    <aside className="mt-4 flex items-center justify-between gap-3 rounded-[14px] border border-[#FED7AA] bg-[#FFF7ED] px-4 py-3">
      <div>
        <p className="text-sm font-semibold text-[#9A3412]">
          {install.showIOSHint && !install.canInstall ? 'Add Mavuno to your Home Screen' : 'Install Mavuno'}
        </p>
        {install.showIOSHint && !install.canInstall && (
          <p className="mt-1 text-sm leading-5 text-[#57534E]">Tap Share, then Add to Home Screen.</p>
        )}
        {!install.showIOSHint && showBrowserInstructions && !install.canInstall && (
          <p className="mt-1 text-sm leading-5 text-[#57534E]" role="status">
            Choose Install app or Add to Home Screen from your browser menu.
          </p>
        )}
        <button
          type="button"
          data-no-button-loading="true"
          onClick={() => {
            if (install.canInstall) {
              setShowBrowserInstructions(false);
              void install.installApp();
            } else {
              setShowBrowserInstructions(true);
            }
          }}
          disabled={install.installing}
          className="mt-2 min-h-10 rounded-[12px] bg-[#C2410C] px-4 text-sm font-semibold text-white disabled:opacity-60"
        >
          {install.installing ? 'Opening…' : 'Install Mavuno'}
        </button>
      </div>
      <button
        type="button"
        data-no-button-loading="true"
        aria-label="Dismiss install suggestion"
        onClick={install.dismissPrompt}
        className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl text-[#9A3412] hover:bg-[#FFEDD5]"
      >
        ×
      </button>
    </aside>
  );
}
