import { useEffect, useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  brandName?: string;
  compact?: boolean;
}

export function PWAInstallButton({
  brandName = 'BazaarGrid',
  compact = false,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    if (!showGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGuide]);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        data-testid="pwa-install-btn"
        className={
          compact
            ? 'inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-900 hover:underline whitespace-nowrap shrink-0'
            : 'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0'
        }
      >
        {isInstallable ? <Download className="w-3.5 h-3.5" /> : <Smartphone className="w-3.5 h-3.5" />}
        <span>{isIOS ? 'Install on iOS' : 'Install App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Install ${brandName} App`}
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Install {brandName} on Mobile & Desktop
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Run {brandName} full-screen with offline caching and instant home-screen launch.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close install guide"
                onClick={() => setShowGuide(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-4 list-decimal list-inside">
                <li>
                  Tap the <strong>Share</strong> icon in the Safari toolbar (bottom on iPhone, top
                  on iPad).
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong>Add</strong> to launch {brandName} as a full-screen standalone iOS &
                  iPadOS app.
                </li>
              </ol>
            ) : (
              <div className="space-y-3 text-xs text-slate-700">
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1.5">
                  <p className="font-semibold text-slate-900">
                    Desktop (Windows · macOS · Linux — Chrome / Edge / Brave)
                  </p>
                  <p>
                    Click the <strong>Install App</strong> icon in the right side of your address
                    bar (or browser menu → <strong>Save and Share → Install {brandName}</strong>) to
                    pin a standalone desktop app window.
                  </p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1.5">
                  <p className="font-semibold text-slate-900">
                    Android Phones, Tablets & Google Play Store
                  </p>
                  <p>
                    Tap the browser menu (<strong>⋮</strong>) → <strong>Install app</strong> /{' '}
                    <strong>Add to Home screen</strong>. Owners can also download the Play Store TWA
                    manifest inside <strong>Workspace → App & Web Launch</strong>.
                  </p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1.5">
                  <p className="font-semibold text-slate-900">iPhone & iPad (Safari)</p>
                  <p>
                    Open this link in Safari, tap <strong>Share → Add to Home Screen</strong> to run
                    full-screen without browser chrome.
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      data-testid="offline-indicator"
      className="fixed bottom-16 md:bottom-5 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Showing cached directory data.</span>
    </div>
  );
}
