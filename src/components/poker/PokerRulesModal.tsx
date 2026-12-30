import React, { useEffect, useState } from 'react';
import { BookOpen, Lightbulb, X } from 'lucide-react';
import { POKER_HAND_RANKINGS_INFO } from '../../../shared/pokerTypes';

interface PokerRulesModalProps {
  open: boolean;
  initialMode?: 'simple' | 'full';
  onClose: () => void;
}

export const PokerRulesModal: React.FC<PokerRulesModalProps> = ({
  open,
  initialMode = 'simple',
  onClose,
}) => {
  const [mode, setMode] = useState<'simple' | 'full'>(initialMode);

  useEffect(() => {
    if (open) setMode(initialMode);
  }, [open, initialMode]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-amber-400/35 bg-[#101c18] text-[#f5efe2] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 bg-[#0b1411] px-5 py-4">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-2xl font-bold text-amber-200">
              Texas Hold&apos;em Poker
            </h2>
            <div className="flex items-center gap-1 rounded-lg bg-black/40 p-1">
              <button
                type="button"
                onClick={() => setMode('simple')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'simple'
                    ? 'bg-amber-400 text-[#1b1303]'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                <Lightbulb className="h-3.5 w-3.5" />
                Dla debili
              </button>
              <button
                type="button"
                onClick={() => setMode('full')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'full'
                    ? 'bg-emerald-500 text-[#052e16]'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Instrukcja
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/75 hover:bg-white/10 hover:text-white"
            aria-label="Zamknij instrukcję"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="farm-scroll space-y-5 overflow-y-auto p-6 text-sm leading-relaxed">
          {mode === 'simple' ? (
            <div className="space-y-4">
              <p className="text-base font-semibold text-amber-100">
                Masz 2 swoje karty i na środku stołu krupier wykłada 5 wspólnych. Składasz z tych
                7 kart najlepszą piątkę i zgarniasz żetony!
              </p>

              <div className="space-y-2.5 text-[#dce5e0]">
                <p>
                  <strong className="text-white">1. Rozdanie:</strong> Dostajesz 2 tajne karty
                  (widzisz je tylko Ty). Dwóch graczy przy krupierze wrzuca obowiązkowe ciemne
                  (Small Blind i Big Blind), żeby była pula do wygrania.
                </p>
                <p>
                  <strong className="text-white">2. Rundy licytacji:</strong> Najpierw licytujecie
                  przed odkryciem stołu (Preflop). Potem krupier odkrywa kolejno:{' '}
                  <strong className="text-amber-200">3 karty (Flop)</strong>,{' '}
                  <strong className="text-amber-200">4. kartę (Turn)</strong> i{' '}
                  <strong className="text-amber-200">5. kartę (River)</strong>. Po każdej odkrytej
                  karcie znowu decydujecie, czy gracie dalej.
                </p>
                <p>
                  <strong className="text-white">3. Co możesz kliknąć w swojej turze:</strong>
                </p>
                <ul className="ml-4 list-disc space-y-1 text-white/90">
                  <li>
                    <strong>Pas</strong> — wyrzucasz karty i tracisz to, co już wrzuciłeś.
                  </li>
                  <li>
                    <strong>Czekaj</strong> — nic nie dopłacasz i grasz dalej (jeśli nikt przed
                    Tobą nie podbił).
                  </li>
                  <li>
                    <strong>Sprawdź</strong> — wyrównujesz do najwyższego zakładu na stole.
                  </li>
                  <li>
                    <strong>Podbij</strong> — dorzucasz więcej żetonów i podnosisz stawkę.
                  </li>
                  <li>
                    <strong>All-In</strong> — wrzucasz absolutnie wszystkie swoje żetony!
                  </li>
                </ul>
                <p>
                  <strong className="text-white">4. Wygrana:</strong> Wygrywa osoba, która jako
                  jedyna nie spasowała, albo ta z najsilniejszym układem z 5 kart po odkryciu na
                  koniec (Showdown).
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4 text-[#dce5e0]">
              <section>
                <h3 className="font-display text-lg font-bold text-emerald-300">
                  Przebieg rozdania No-Limit Texas Hold&apos;em
                </h3>
                <p className="mt-1">
                  Pozycja krupiera (znacznik <strong>D</strong>) przesuwa się po każdym rozdaniu
                  zgodnie z ruchem wskazówek zegara. Gracz po lewej wpłaca{' '}
                  <strong>Small Blind (SB)</strong>, następny <strong>Big Blind (BB = 2×SB)</strong>.
                  Przy grze we dwoje (heads-up) gracz na D wpłaca SB i zaczyna licytację przed
                  flopem.
                </p>
                <p className="mt-2">
                  Każdy gracz otrzymuje 2 zakryte karty własne (hole cards). W fazach{' '}
                  <strong>Preflop</strong>, <strong>Flop</strong> (3 karty wspólne),{' '}
                  <strong>Turn</strong> (4. karta) i <strong>River</strong> (5. karta) odbywa się
                  runda licytacji. Przed każdą ulicą krupier „pali” (odrzuca) jedną kartę z góry
                  talii.
                </p>
              </section>
              <section>
                <h3 className="font-display text-lg font-bold text-emerald-300">
                  Minimalne podbicie i All-In (pule boczne)
                </h3>
                <p className="mt-1">
                  Minimalne podbicie wynosi co najmniej wysokość ostatniego pełnego podbicia (lub
                  Big Blind). Gdy gracz zagra <strong>All-In</strong> za mniej niż wynosi aktualna
                  stawka, tworzona jest <strong>pula główna oraz pule boczne (side pots)</strong> —
                  gracz może wygrać wyłącznie tę pulę, do której dołożył się swoimi żetonami.
                </p>
                <p className="mt-2">
                  Jeśli dwóch lub więcej graczy ma identyczny układ 5-kartowy (uwzględniając
                  kickery), pula dzielona jest po równo.
                </p>
              </section>
            </div>
          )}

          {/* Always visible Poker Hand Rankings Cheat Sheet */}
          <section className="border-t border-white/12 pt-4">
            <h3 className="mb-3 font-display text-lg font-bold text-amber-200">
              Starszeństwo układów (od najsilniejszego)
            </h3>
            <div className="divide-y divide-white/8 rounded-xl border border-white/10 bg-black/30">
              {POKER_HAND_RANKINGS_INFO.map((h) => (
                <div
                  key={h.rank}
                  className="flex items-center justify-between gap-3 px-3.5 py-2 text-xs sm:text-sm"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-amber-300 tabular-nums">{h.rank}.</span>{' '}
                    <strong className="text-white">{h.name}</strong>
                    <span className="hidden text-white/60 sm:inline"> · {h.desc}</span>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-emerald-300 sm:text-xs">
                    {h.example}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
