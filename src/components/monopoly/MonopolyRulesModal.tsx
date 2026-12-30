import React, { useEffect, useState } from 'react';
import { BookOpen, Lightbulb, X } from 'lucide-react';

interface MonopolyRulesModalProps {
  open: boolean;
  initialMode?: 'simple' | 'full';
  onClose: () => void;
}

export const MonopolyRulesModal: React.FC<MonopolyRulesModalProps> = ({
  open,
  initialMode = 'full',
  onClose,
}) => {
  const [mode, setMode] = useState<'simple' | 'full'>(initialMode);

  useEffect(() => {
    if (open) setMode(initialMode);
  }, [open, initialMode]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#eab308]/35 bg-[#121f1a] text-[#f5efe2] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-white/10 bg-[#0d1713] px-6 py-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#fef3c7]">
              Monopoly — Zasady gry
            </h2>
            <p className="text-xs text-[#b8c4bc]">
              Mapy: Polska · Europa · Rick and Morty (zasady klasyczne 1:1)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#cbd5d0] transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Zamknij"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex gap-2 border-b border-white/10 bg-[#0f1b16] px-6 py-2.5">
          <button
            type="button"
            onClick={() => setMode('simple')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              mode === 'simple'
                ? 'bg-[#eab308] text-[#1a1403]'
                : 'bg-white/5 text-[#d1dbd5] hover:bg-white/10'
            }`}
          >
            <Lightbulb className="h-3.5 w-3.5" />
            Dla debili (prosto)
          </button>
          <button
            type="button"
            onClick={() => setMode('full')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              mode === 'full'
                ? 'bg-[#10b981] text-[#052e16]'
                : 'bg-white/5 text-[#d1dbd5] hover:bg-white/10'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Oryginalna instrukcja
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-6 py-5 text-sm leading-relaxed text-[#e2ebe5]">
          {mode === 'simple' ? (
            <>
              <div className="rounded-xl border border-[#eab308]/30 bg-[#eab308]/10 p-4">
                <p className="font-bold text-[#fde08d]">🎯 O co w ogóle chodzi?</p>
                <p className="mt-1">
                  Kupuj pola na planszy, zbieraj całe kolory, stawiaj domki i hotele, a potem kasuj
                  rywali za czynsz aż wszyscy zbankrutują. Kto ostatni ma kasę — wygrywa!
                </p>
              </div>
              <div className="space-y-2.5">
                <h3 className="font-bold text-[#6ee7b7]">Jak wygląda Twoja tura?</h3>
                <p>1. <strong>Rzucasz dwiema kostkami</strong> i idziesz do przodu. Mijasz START? Dostajesz <strong>+200</strong> za friko.</p>
                <p>2. <strong>Wyrzuciłeś dublet</strong> (np. 4 i 4)? Rzucasz jeszcze raz! Ale uwaga: <strong>3 dublety z rzędu = idziesz prosto do paki</strong>.</p>
                <p>3. <strong>Wolne pole:</strong> albo kupujesz za cenę z pola, albo oddajesz na <strong>licytację</strong> (każdy może przebijać o min. +10).</p>
                <p>4. <strong>Cudze pole:</strong> płacisz czynsz właścicielowi. Jeśli ma cały kolor bez domków, czynsz jest <strong>×2</strong>. Jak ma domki lub hotel — boli mocno.</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-4 space-y-2">
                <p className="font-bold text-[#fde08d]">Najważniejsze triki</p>
                <p>• <strong>Domki buduj równo!</strong> Nie postawisz 2. domku na ulicy, dopóki inne w tym samym kolorze nie mają 1 domku.</p>
                <p>• <strong>Brakuje kasy?</strong> Nie musisz od razu bankrutować! Możesz sprzedać domki (za pół ceny) albo zastawić pola w hipotece (kliknij pole na planszy).</p>
                <p>• <strong>Wymiany:</strong> kliknij „Wymiana”, żeby dogadać się z innymi (lub z botem) i zamienić się brakującym kolorem!</p>
                <p>• <strong>Więzienie:</strong> możesz zapłacić 50 kaucji, użyć karty Wyjścia albo wyrzucić <strong>1 dublet</strong> (wystarczy jeden! Masz max 3 próby).</p>
              </div>
            </>
          ) : (
            <>
              <section>
                <h3 className="text-base font-bold text-[#6ee7b7]">1. Cel i przygotowanie</h3>
                <p className="mt-1">
                  Celem gry jest doprowadzenie wszystkich przeciwników do bankructwa poprzez kupowanie,
                  wynajmowanie i zabudowę nieruchomości. Każdy gracz zaczyna na polu <strong>START</strong>{' '}
                  z kapitałem początkowym (domyślnie <strong>1500</strong> w walucie wybranej mapy:
                  Polska — zł, Europa — €, Rick and Morty — SHM).
                </p>
              </section>
              <section>
                <h3 className="text-base font-bold text-[#6ee7b7]">2. Ruch, dublety i pole START</h3>
                <p className="mt-1">
                  W swojej kolejce rzucasz 2 kostkami K6. Każde przejście przez pole START lub
                  zatrzymanie się na nim daje premię <strong>+200</strong>. Wyrzucenie dubletu daje
                  dodatkowy rzut, lecz <strong>trzeci dublet z rzędu</strong> natychmiast wysyła pionek
                  do Więzienia bez premii za START.
                </p>
              </section>
              <section>
                <h3 className="text-base font-bold text-[#6ee7b7]">3. Kupno i Licytacje (zasada 1:1)</h3>
                <p className="mt-1">
                  Gdy stajesz na wolnej ulicy, dworcu/portalu lub zakładzie, możesz ją kupić za
                  wartość nominalną albo zrezygnować. Rezygnacja obowiązkowo uruchamia{' '}
                  <strong>publiczną licytację</strong> od minimalnego przebicia 10 — wygrywa
                  najwyższa oferta.
                </p>
              </section>
              <section>
                <h3 className="text-base font-bold text-[#6ee7b7]">4. Monopol, budowa domków i hoteli</h3>
                <p className="mt-1">
                  Posiadanie wszystkich ulic w jednej grupie kolorystycznej podwaja podstawowy czynsz
                  niezabudowanych działek i odblokowuje budowę. Obowiązuje zasada{' '}
                  <strong>równomiernej zabudowy</strong> (różnica liczby domków w grupie nie może
                  przekroczyć 1). 5. poziom budynku to <strong>Hotel</strong>. Domki i hotele sprzedaje
                  się bankowi za 50% ceny budowy (również równomiernie).
                </p>
              </section>
              <section>
                <h3 className="text-base font-bold text-[#6ee7b7]">5. Dworce, zakłady i podatki</h3>
                <p className="mt-1">
                  <strong>Dworce / Portale (4 szt.):</strong> czynsz wynosi 25 / 50 / 100 / 200 w
                  zależności od liczby posiadanych nie-zastawionych stacji.{' '}
                  <strong>Zakłady (2 szt.):</strong> czynsz równa się <strong>4× suma oczek</strong>{' '}
                  przy jednym zakładzie lub <strong>10× suma oczek</strong> przy obu.
                </p>
              </section>
              <section>
                <h3 className="text-base font-bold text-[#6ee7b7]">6. Więzienie</h3>
                <p className="mt-1">
                  Możesz wyjść z Więzienia na 3 sposoby: płacąc kaucję <strong>50</strong> przed
                  rzutem, wykorzystując kartę <strong>„Wyjście z więzienia”</strong> albo wyrzucając
                  dublet (masz 3 próby; po trzeciej nieudanej musisz zapłacić 50 i ruszyć o wynik
                  ostatniego rzutu).
                </p>
              </section>
              <section>
                <h3 className="text-base font-bold text-[#6ee7b7]">7. Hipoteka, wymiany i bankructwo</h3>
                <p className="mt-1">
                  Nieruchomość bez domków (również na pozostałych polach jej koloru) można zastawić
                  za 50% ceny zakupu; pole w hipotece nie generuje czynszu. Wykup kosztuje wartość
                  hipoteki <strong>+10% odsetek</strong>. W dowolnym momencie możesz proponować
                  graczom wymiany (gotówka, niezabudowane pola, karty wyjścia z więzienia). Jeśli nie
                  jesteś w stanie spłacić długu po likwidacji majątku, ogłaszasz bankructwo i Twój
                  majątek przejmuje wierzyciel (lub bank).
                </p>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
