import { useEffect, useState } from 'react';

export interface SwStatus {
  supported: boolean;
  state: 'idle' | 'installing' | 'waiting' | 'active' | 'error';
  message: string;
}

export async function registerServiceWorker(
  onStatus?: (status: SwStatus) => void
): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    onStatus?.({
      supported: false,
      state: 'idle',
      message: 'Service Workers are not supported in this browser.',
    });
    return null;
  }

  try {
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/',
    });

    if (registration.installing) {
      onStatus?.({
        supported: true,
        state: 'installing',
        message: 'Installing offline app shell…',
      });
      registration.installing.addEventListener('statechange', (event) => {
        const sw = event.target as ServiceWorker | null;
        if (sw?.state === 'activated') {
          onStatus?.({
            supported: true,
            state: 'active',
            message: 'Offline app shell cached and active.',
          });
        }
      });
    } else if (registration.waiting) {
      onStatus?.({
        supported: true,
        state: 'waiting',
        message: 'Update ready to activate.',
      });
    } else if (registration.active) {
      onStatus?.({
        supported: true,
        state: 'active',
        message: 'Offline app shell cached and active.',
      });
    }
    return registration;
  } catch (error) {
    onStatus?.({
      supported: true,
      state: 'error',
      message: `Registration unavailable (${error instanceof Error ? error.message : 'offline preview'}).`,
    });
    return null;
  }
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    install,
  };
}

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}
