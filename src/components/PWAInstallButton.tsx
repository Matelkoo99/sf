import React, { useState } from 'react';
import { Download, Share2, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#d4922a]/55 bg-[#1a402f] px-3 text-xs font-semibold text-[#f7e7c1] transition-colors hover:bg-[#23523d] whitespace-nowrap shrink-0"
      >
        <Download className="h-3.5 w-3.5" />
        <span>Zainstaluj</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#e3d2b0]/30 bg-[#173a2a] px-3 text-xs font-semibold text-[#f3e7cd] transition-colors hover:bg-[#204c38] whitespace-nowrap shrink-0"
        >
          <Share2 className="h-3.5 w-3.5" />
          <span>Na ekran</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="parchment-card w-full max-w-sm rounded-2xl border border-[#8f6a42] p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-xl font-bold text-[#241911]">
                  Dodaj na ekran iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="rounded-md p-1 text-[#5e4a39] hover:bg-[#e3d4b8]"
                  aria-label="Zamknij"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-[#3c2d20]">
                <li>
                  Naciśnij ikonę <strong>Udostępnij</strong> na dolnym pasku Safari.
                </li>
                <li>
                  Wybierz opcję <strong>Do ekranu głównego</strong>.
                </li>
                <li>Zatwierdź przyciskiem <strong>Dodaj</strong>.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-lg bg-[#1d4d35] py-2.5 text-sm font-semibold text-[#fcf8ef]"
              >
                Rozumiem
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
