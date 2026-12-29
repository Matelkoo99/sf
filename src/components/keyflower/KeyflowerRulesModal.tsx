import React, { useEffect, useState } from 'react';
import { Anchor, BookOpen, Hexagon, Lightbulb, Snowflake, X } from 'lucide-react';
import {
  KEYFLOWER_COLORS,
  KEYFLOWER_COLOR_META,
  KEYFLOWER_RESOURCES,
  KEYFLOWER_RESOURCE_META,
  KEYFLOWER_SEASONS,
  KEYFLOWER_SEASON_META,
} from '../../../shared/keyflowerTypes';

interface KeyflowerRulesModalProps {
  open: boolean;
  initialMode?: 'simple' | 'full';
  onClose: () => void;
}

export const KeyflowerRulesModal: React.FC<KeyflowerRulesModalProps> = ({
  open,
  initialMode = 'full',
  onClose,
}) => {
  const [mode, setMode] = useState<'simple' | 'full'>(initialMode);
  const [tab, setTab] = useState<'rules' | 'locking' | 'scoring'>('rules');

  useEffect(() => {
    if (open) setMode(initialMode);
  }, [open, initialMode]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Zasady gry Keyflower"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#86efac]/30 bg-[#121c16] text-[#eef5ef] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between gap-4 border-b border-[#86efac]/18 bg-[#192920] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Hexagon className="h-5 w-5 text-[#86efac]" />
            <h2 className="font-display text-xl font-bold text-[#f7fcf8]">
              Keyflower — {mode === 'simple' ? 'Instrukcja dla debili' : 'Pełna instrukcja zasad'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#c5d9ca] hover:bg-white/10 hover:text-white"
            aria-label="Zamknij instrukcję"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex flex-wrap gap-2 border-b border-[#86efac]/15 bg-[#16231b] px-6 py-3">
          <button
            type="button"
            onClick={() => setMode('simple')}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-bold transition-colors ${
              mode === 'simple'
                ? 'bg-[#f5c451] text-[#141f18]'
                : 'border border-[#86efac]/20 text-[#cce0d1] hover:bg-white/8'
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
                ? 'bg-[#34d399] text-[#052e16]'
                : 'border border-[#86efac]/20 text-[#cce0d1] hover:bg-white/8'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>Oryginalna instrukcja</span>
          </button>
        </div>

        {mode === 'full' && (
          <div className="flex flex-wrap gap-2 border-b border-[#86efac]/15 bg-[#15211a] px-6 py-2.5">
            <button
              type="button"
              onClick={() => setTab('rules')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                tab === 'rules' ? 'bg-[#34d399] text-[#052e16]' : 'text-[#cce0d1] hover:bg-white/8'
              }`}
            >
              Pory roku i akcje
            </button>
            <button
              type="button"
              onClick={() => setTab('locking')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                tab === 'locking' ? 'bg-[#34d399] text-[#052e16]' : 'text-[#cce0d1] hover:bg-white/8'
              }`}
            >
              Zasada koloru ludzików
            </button>
            <button
              type="button"
              onClick={() => setTab('scoring')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                tab === 'scoring' ? 'bg-[#34d399] text-[#052e16]' : 'text-[#cce0d1] hover:bg-white/8'
              }`}
            >
              Surowce, ulepszenia i Zima
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5 text-sm leading-relaxed text-[#e2ede5]">
          {mode === 'simple' ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#f5c451]/45 bg-[#2a2713] p-4">
                <h3 className="font-display text-lg font-bold text-[#fde08d]">O co tu chodzi?</h3>
                <p className="mt-1">
                  Budujesz swoją <strong>wioskę z sześciokątnych kafelków</strong> przez 4 pory roku
                  (Wiosna → Lato → Jesień → Zima). Masz drewniane ludziki w różnych kolorach i
                  wysyłasz je do pracy albo do <strong>licytacji nowych kafelków</strong>. Kto na
                  koniec Zimy ma najwięcej punktów — wygrywa!
                </p>
              </div>

              <div className="rounded-xl border border-[#86efac]/25 bg-[#1b2c22] p-4">
                <h3 className="font-display text-lg font-bold text-[#86efac]">
                  W swojej turze robisz JEDNĄ rzecz:
                </h3>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5">
                  <li>
                    <strong>Zalicytuj nowy kafel z targu</strong> — kładziesz ludziki nad kaflem.
                    Jeśli nikt Cię nie przebije do końca pory roku, kafel jest Twój!
                  </li>
                  <li>
                    <strong>Wyślij ludziki do pracy (aktywuj kafel)</strong> — możesz pracować u
                    siebie, u sąsiada ALBO nawet na kaflu z targu! Dostajesz od razu drewno, cegłę,
                    kamień, żelazo, złoto albo nowych ludzików.
                  </li>
                  <li>
                    <strong>Ulepsz swój kafel</strong> — zapłać surowcami i odwróć go na mocniejszą
                    stronę (więcej surowców + dużo więcej punktów!).
                  </li>
                  <li>
                    <strong>Spasuj</strong> — ale pamiętaj: jak inni nadal grają albo Cię przebiją,
                    możesz jeszcze wrócić!
                  </li>
                </ol>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#facc15]/35 bg-[#2e2912] p-4 text-xs">
                  <h4 className="font-bold text-[#fde047]">Najważniejsza zasada: JEDEN kolor!</h4>
                  <p className="mt-1 text-[#f3ecc9]">
                    Pierwszy ludzik na kaflu blokuje jego kolor do końca sezonu! Np. ktoś położył{' '}
                    <strong>czerwonego</strong>? Każdy następny musi dokładać <strong>więcej czerwonych</strong>!
                  </p>
                </div>
                <div className="rounded-xl border border-[#3b82f6]/35 bg-[#122640] p-4 text-xs">
                  <h4 className="font-bold text-[#93c5fd]">Cudze ludziki są Twoje!</h4>
                  <p className="mt-1 text-[#d7e8fb]">
                    Jak sąsiad wysłał ludziki do pracy na Twój kafel, na koniec pory roku te ludziki{' '}
                    <strong>wracają do Ciebie</strong> — dostajesz darmową ekipę na następny sezon!
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <>
              {tab === 'rules' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {KEYFLOWER_SEASONS.map((s) => {
                      const m = KEYFLOWER_SEASON_META[s];
                      return (
                        <div
                          key={s}
                          style={{ borderColor: `${m.borderHex}66`, backgroundColor: m.bgHex }}
                          className="rounded-xl border p-3 text-center text-xs"
                        >
                          <p style={{ color: m.hex }} className="font-display text-sm font-bold">
                            {m.label}
                          </p>
                          <p className="mt-1 text-[#eef5ef]/85">
                            {s === 'winter' ? 'Kafle punktujące!' : 'Produkcja + łodzie'}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                  <p>
                    Każdy gracz zaczyna z kafelkiem <strong>Ratusza Rodowego</strong> (położenie{' '}
                    <code>0,0</code>) oraz <strong>8 ukrytymi ludzikami</strong> (czerwonymi,
                    niebieskimi i żółtymi). W każdej porze roku wykonujecie na zmianę po 1 akcji, aż
                    wszyscy spasują pod rząd:
                  </p>
                  <ul className="list-disc space-y-1.5 pl-5 text-xs">
                    <li><strong>Licytacja:</strong> umieść ludziki na kaflu targowym, aby zostać najwyżej licytującym. Przebity gracz natychmiast odzyskuje swoje ludziki.</li>
                    <li><strong>Aktywacja kafla:</strong> połóż ludziki na kaflu we własnej wiosce, w wiosce rywala lub na kaflu targowym, aby natychmiast zebrać surowce, złoto lub nowe ludziki (w tym rzadkie zielone).</li>
                    <li><strong>Ulepszenie:</strong> zapłać surowce wskazane na kaflu w swojej wiosce, aby podnieść go na poziom II (lepsza produkcja i wyższe punkty zwycięstwa).</li>
                    <li><strong>Koniec pory roku:</strong> wygrane kafle trafiają do wiosek, wszystkie ludziki z wiosek przechodzą do właścicieli kafli, a z <strong>łodzi</strong> przypływają nowi osadnicy!</li>
                  </ul>
                  <p className="flex items-center gap-2 text-xs text-[#93c5fd]">
                    <Anchor className="h-4 w-4" />
                    Zieloni ludziki pojawiają się w specjalnych budynkach i na łodziach — dają ogromną przewagę w licytacjach i punktują w Zimie!
                  </p>
                </div>
              )}

              {tab === 'locking' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {KEYFLOWER_COLORS.map((c) => {
                      const m = KEYFLOWER_COLOR_META[c];
                      return (
                        <div
                          key={c}
                          style={{ borderColor: m.borderHex, backgroundColor: m.hex, color: m.textHex }}
                          className="rounded-xl border px-3.5 py-2 text-xs font-bold"
                        >
                          {m.label} ludzik
                        </div>
                      );
                    })}
                  </div>
                  <div className="rounded-xl border border-[#86efac]/25 bg-[#1b2c22] p-4 text-xs leading-relaxed">
                    <h4 className="font-bold text-[#86efac]">Blokada koloru na kaflu</h4>
                    <p className="mt-1">
                      Kolor <strong>pierwszego ludzika</strong> położonego w licytacji kafla targowego
                      blokuje licytację tego kafla do końca pory roku. Każda kolejna oferta musi być
                      wyższa i w tym samym kolorze.
                    </p>
                    <p className="mt-2">
                      Ta sama zasada obowiązuje przy <strong>aktywacji kafla</strong> (produkcji):
                      pierwsza aktywacja kosztuje 1 ludzika dowolnego koloru, kolejna musi być{' '}
                      <strong>liczniejsza i w tym samym kolorze</strong> (np. 2, potem 3 — maksymalnie
                      6 ludzików łącznie na kaflu). Na koniec pory roku wszystkie blokady znikają!
                    </p>
                  </div>
                </div>
              )}

              {tab === 'scoring' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                    {KEYFLOWER_RESOURCES.map((r) => {
                      const m = KEYFLOWER_RESOURCE_META[r];
                      return (
                        <div
                          key={r}
                          style={{ backgroundColor: m.bgHex, borderColor: `${m.hex}66` }}
                          className="rounded-xl border p-2.5 text-center text-xs"
                        >
                          <p style={{ color: m.hex }} className="font-bold">{m.label}</p>
                          <p className="mt-0.5 text-[10px] text-[#eef5ef]/80">
                            {r === 'gold' ? '+1 pkt baza' : 'Ulepszenia i Zima'}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                  <div className="rounded-xl border border-[#3b82f6]/35 bg-[#132642] p-4 text-xs">
                    <h4 className="flex items-center gap-1.5 font-bold text-[#93c5fd]">
                      <Snowflake className="h-4 w-4" />
                      Punktacja końcowa po Zimie
                    </h4>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-[#dcebfb]">
                      <li>Punkty nadrukowane na każdym kafelku w wiosce (ulepszone na poziom II są znacznie cenniejsze!).</li>
                      <li><strong>+1 pkt</strong> za każdą posiadaną sztukę <strong>Złota</strong>.</li>
                      <li>Bonusy z wygranych <strong>kafli zimowych</strong> (np. za każde Drewno, Cegłę, Kamień, Żelazo, Złoto, zielonego ludzika, ulepszony kafel lub wielkość wioski!).</li>
                    </ul>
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
