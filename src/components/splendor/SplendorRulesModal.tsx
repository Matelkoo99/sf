import React, { useEffect, useState } from 'react';
import { BookOpen, Crown, Gem, Lightbulb, X } from 'lucide-react';
import {
  SPLENDOR_ALL_NOBLES,
  SPLENDOR_GEM_META,
  SPLENDOR_TOKEN_COLORS,
} from '../../../shared/splendorTypes';
import { GemIcon, SplendorNobleTile } from './SplendorVisuals';

interface SplendorRulesModalProps {
  open: boolean;
  initialMode?: 'simple' | 'full';
  onClose: () => void;
}

export const SplendorRulesModal: React.FC<SplendorRulesModalProps> = ({
  open,
  initialMode = 'full',
  onClose,
}) => {
  const [mode, setMode] = useState<'simple' | 'full'>(initialMode);
  const [tab, setTab] = useState<'rules' | 'gems' | 'nobles'>('rules');

  useEffect(() => {
    if (open) setMode(initialMode);
  }, [open, initialMode]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Zasady gry Splendor"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#d4af63]/35 bg-[#161522] text-[#f4ede2] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between gap-4 border-b border-[#d4af63]/18 bg-[#1e1a2b] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-[#f0c775]" />
            <h2 className="font-display text-xl font-bold text-[#fcf7ec]">
              Splendor — {mode === 'simple' ? 'Instrukcja dla debili' : 'Pełna instrukcja zasad'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#cec3d4] transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Zamknij instrukcję"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {/* Top Mode Switcher */}
        <div className="flex flex-wrap gap-2 border-b border-[#d4af63]/15 bg-[#191625] px-6 py-3">
          <button
            type="button"
            onClick={() => setMode('simple')}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-bold transition-colors ${
              mode === 'simple'
                ? 'bg-[#f5c451] text-[#1a1305]'
                : 'border border-[#d4af63]/20 text-[#d4cad8] hover:bg-white/8'
            }`}
          >
            <Lightbulb className="h-4 w-4" />
            <span>Dla debili (prosto)</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('full')}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-bold transition-colors ${
              mode === 'full'
                ? 'bg-[#d4a138] text-[#1a1305]'
                : 'border border-[#d4af63]/20 text-[#d4cad8] hover:bg-white/8'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>Oryginalna instrukcja</span>
          </button>
        </div>

        {mode === 'full' && (
          <div className="flex flex-wrap gap-2 border-b border-[#d4af63]/15 bg-[#1b1827] px-6 py-2.5">
            <button
              type="button"
              onClick={() => setTab('rules')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'rules'
                  ? 'bg-[#d4a138] text-[#1a1305]'
                  : 'text-[#d4cad8] hover:bg-white/8'
              }`}
            >
              Zasady tury i koniec gry
            </button>
            <button
              type="button"
              onClick={() => setTab('gems')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'gems'
                  ? 'bg-[#d4a138] text-[#1a1305]'
                  : 'text-[#d4cad8] hover:bg-white/8'
              }`}
            >
              Klejnoty, złoto i zniżki
            </button>
            <button
              type="button"
              onClick={() => setTab('nobles')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'nobles'
                  ? 'bg-[#d4a138] text-[#1a1305]'
                  : 'text-[#d4cad8] hover:bg-white/8'
              }`}
            >
              Arystokraci (10 płytek)
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5 text-sm leading-relaxed text-[#e6dfd6]">
          {mode === 'simple' ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#f5c451]/45 bg-[#2d2312] p-4">
                <h3 className="font-display text-lg font-bold text-[#fde08d]">
                  O co tu chodzi?
                </h3>
                <p className="mt-1">
                  Zbierasz kolorowe żetony i <strong>kupujesz za nie karty</strong>. Im więcej kart
                  kupisz, tym masz większe <strong>stałe zniżki</strong> — i drogie karty z
                  punktami stają się tanie albo darmowe! Kto pierwszy ma <strong>15 punktów</strong>{' '}
                  — wygrywa!
                </p>
              </div>

              <div className="rounded-xl border border-[#d4af63]/25 bg-[#201c2d] p-4">
                <h3 className="font-display text-lg font-bold text-[#f0c775]">
                  W swojej turze klikasz JEDNĄ rzecz:
                </h3>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5">
                  <li>
                    <strong>Weź 3 różne żetony</strong> z banku.
                  </li>
                  <li>
                    <strong>Weź 2 takie same żetony</strong> — kliknij kolor 2 razy (działa tylko,
                    gdy w stosie są min. 4 sztuki!).
                  </li>
                  <li>
                    <strong>Zarezerwuj kartę</strong> — zaklepujesz ją sobie (żeby nikt Ci jej nie
                    kupił!) i dostajesz <strong>+1 złoty żeton</strong>, który zastępuje dowolny
                    kolor.
                  </li>
                  <li>
                    <strong>Kup kartę</strong> — jak świeci się na zielono, to Cię stać! Każda
                    kupiona karta zostaje z Tobą i od teraz płacisz o 1 mniej w tym kolorze!
                  </li>
                </ol>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#facc15]/30 bg-[#2a2210] p-4 text-xs">
                  <h4 className="font-bold text-[#fde047]">Książęta / arystokraci (+3 pkt)</h4>
                  <p className="mt-1 text-[#f3e6c5]">
                    Przychodzą <strong>sami za darmo</strong>, gdy uzbierasz wymaganą liczbę{' '}
                    <strong>kart</strong> (np. 4 zielone + 4 czerwone). Same żetony nie działają!
                  </p>
                </div>
                <div className="rounded-xl border border-[#f87171]/35 bg-[#2f161b] p-4 text-xs">
                  <h4 className="font-bold text-[#fca5a5]">Limit żetonów: max 10!</h4>
                  <p className="mt-1 text-[#f3dada]">
                    Nie możesz chomikować żetonów w nieskończoność — jak masz ich ponad 10, musisz
                    oddać nadmiar do banku. Zamiast zbierać, kupuj karty!
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <>
              {tab === 'rules' && (
                <div className="space-y-5">
                  <section>
                    <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[#f0c775]">
                      <Crown className="h-5 w-5" />
                      Cel gry
                    </h3>
                    <p className="mt-1.5">
                      Wcielasz się w renesansowego kupca handlującego kamieniami szlachetnymi.
                      Kupujesz karty rozwoju (kopalnie, karawany, gildie i pałace), które dają
                      <strong> stałe zniżki na kolejne zakupy</strong> oraz <strong>punkty prestiżu</strong>.
                      Zdobądź jako pierwszy <strong>15 punktów prestiżu</strong> (lub cel wybrany w pokoju).
                    </p>
                  </section>

                  <section>
                    <h3 className="font-display text-lg font-bold text-[#f0c775]">
                      W każdej turze wykonujesz dokładnie 1 z 4 akcji:
                    </h3>
                    <ol className="mt-2 list-decimal space-y-2 pl-5">
                      <li>
                        <strong>Pobierz 3 różne żetony klejnotów</strong> z banku (bez złota).
                        Jeśli w banku zostały tylko 1–2 dostępne kolory, możesz dobrać wszystkie dostępne.
                      </li>
                      <li>
                        <strong>Pobierz 2 jednakowe żetony tego samego koloru</strong> — tylko wtedy,
                        gdy w banku tego koloru znajdują się <strong>co najmniej 4 żetony</strong> przed
                        pobraniem.
                      </li>
                      <li>
                        <strong>Zarezerwuj 1 kartę rozwoju</strong> ze stołu lub w ciemno z wierzchu
                        dowolnej talii (poziom I, II lub III). Możesz mieć maksymalnie{' '}
                        <strong>3 zarezerwowane karty</strong> na ręce. Jeśli w banku jest złoto,
                        dostajesz <strong>+1 żeton złota (joker)</strong>!
                      </li>
                      <li>
                        <strong>Kup 1 kartę rozwoju</strong> (ze stołu lub spośród swoich
                        zarezerwowanych). Płacisz jej koszt pomniejszony o stałe bonusy z posiadanych
                        już kart. Ewentualny brak automatycznie uzupełnia się żetonami złota.
                      </li>
                    </ol>
                  </section>

                  <section className="rounded-xl border border-[#d4af63]/30 bg-[#231f30] p-4">
                    <h4 className="font-bold text-[#fde047]">Limit 10 żetonów na ręce</h4>
                    <p className="mt-1 text-xs text-[#ddd6e0]">
                      Pod koniec tury możesz posiadać maksymalnie <strong>10 żetonów</strong> (licząc
                      razem ze złotem). Jeśli po pobraniu żetonów lub rezerwacji masz ich więcej,
                      musisz od razu oddać nadmiar z powrotem do banku.
                    </p>
                  </section>

                  <section>
                    <h3 className="font-display text-lg font-bold text-[#f0c775]">
                      Koniec gry i zasada remisu
                    </h3>
                    <ul className="mt-2 list-disc space-y-1.5 pl-5">
                      <li>
                        Gdy dowolny gracz osiągnie <strong>15 punktów prestiżu</strong> (lub ustawiony
                        próg), rozpoczyna się <strong>finałowa runda</strong>, aby każdy rozegrał tę
                        samą liczbę tur.
                      </li>
                      <li>
                        Wygrywa gracz z największą liczbą punktów prestiżu.
                      </li>
                      <li>
                        <strong>Remis:</strong> zwycięża kupiec, który zdobył te punkty posiadając{' '}
                        <strong>mniejszą liczbę kupionych kart rozwoju</strong>!
                      </li>
                    </ul>
                  </section>
                </div>
              )}

              {tab === 'gems' && (
                <div className="space-y-4">
                  <p className="flex items-center gap-2 font-semibold text-[#f0c775]">
                    <Gem className="h-4 w-4" />
                    Liczba żetonów w banku na starcie:
                  </p>
                  <div className="grid grid-cols-3 gap-3 text-center text-xs">
                    <div className="rounded-xl border border-[#d4af63]/20 bg-[#201c2d] p-3">
                      <p className="font-bold text-[#fcf7ec]">2 graczy</p>
                      <p className="mt-1 text-[#d4cad8]">po 4 każdego koloru · 5 złota</p>
                    </div>
                    <div className="rounded-xl border border-[#d4af63]/20 bg-[#201c2d] p-3">
                      <p className="font-bold text-[#fcf7ec]">3 graczy</p>
                      <p className="mt-1 text-[#d4cad8]">po 5 każdego koloru · 5 złota</p>
                    </div>
                    <div className="rounded-xl border border-[#d4af63]/20 bg-[#201c2d] p-3">
                      <p className="font-bold text-[#fcf7ec]">4 graczy</p>
                      <p className="mt-1 text-[#d4cad8]">po 7 każdego koloru · 5 złota</p>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {SPLENDOR_TOKEN_COLORS.map((col) => {
                      const meta = SPLENDOR_GEM_META[col];
                      return (
                        <div
                          key={col}
                          className="flex items-center gap-3.5 rounded-xl border border-[#d4af63]/20 bg-[#201c2d] p-3.5"
                        >
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 bg-black/30" style={{ borderColor: meta.borderHex }}>
                            <GemIcon color={col} className="h-7 w-7" />
                          </div>
                          <div>
                            <p className="font-bold text-[#fcf7ec]">{meta.label}</p>
                            <p className="text-xs text-[#cfc5d4]">
                              {col === 'gold'
                                ? 'Zastępuje dowolny klejnot przy zakupie karty. Zdobywasz je wyłącznie przez rezerwację karty!'
                                : 'Każda kupiona karta w tym kolorze daje stały bonus -1 do przyszłych zakupów oraz liczy się do arystokratów.'}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-xs text-[#c7bdd0]">
                    Talia zawiera dokładnie <strong>90 kart rozwoju</strong>: 40 kart poziomu I (0–1 pkt),
                    30 kart poziomu II (1–3 pkt) oraz 20 kart poziomu III (3–5 pkt).
                  </p>
                </div>
              )}

              {tab === 'nobles' && (
                <div className="space-y-4">
                  <p className="text-sm text-[#ddd6e0]">
                    Na starcie gry odkrywa się <strong>(liczba graczy + 1) płytek arystokratów</strong>.
                    Każdy arystokrata daje <strong>+3 punkty prestiżu</strong>. Odwiedza Cię automatycznie
                    pod koniec tury, gdy Twoje <strong>stałe bonusy z kupionych kart rozwoju</strong>{' '}
                    spełniają jego wymagania (żetony z ręki nie liczą się!). W jednej turze może Cię
                    odwiedzić co najwyżej <strong>jeden arystokrata</strong> — jeśli spełniasz warunki
                    dla kilku, sam wybierasz którego.
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                    {SPLENDOR_ALL_NOBLES.map((n) => (
                      <SplendorNobleTile key={n.id} noble={n} compact />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
