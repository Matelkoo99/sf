import React, { useEffect, useState } from 'react';
import { BookOpen, Lightbulb, X } from 'lucide-react';
import { TTR_ROUTE_POINTS } from '../../../shared/ttrTypes';

interface TtrRulesModalProps {
  open: boolean;
  initialMode?: 'simple' | 'full';
  onClose: () => void;
}

export const TtrRulesModal: React.FC<TtrRulesModalProps> = ({
  open,
  initialMode = 'full',
  onClose,
}) => {
  const [mode, setMode] = useState<'simple' | 'full'>(initialMode);

  useEffect(() => {
    if (open) setMode(initialMode);
  }, [open, initialMode]);

  if (!open) return null;

  const pointsRows = Object.entries(TTR_ROUTE_POINTS).map(([len, pts]) => ({
    len: Number(len),
    pts,
  }));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="parchment-card farm-scroll max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#8c6642] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#d5c4a7] pb-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#241911]">
              Wsiąść do Pociągu: Europa — {mode === 'simple' ? 'Instrukcja dla debili' : 'Pełne zasady'}
            </h2>
            <p className="mt-0.5 text-xs text-[#614e3d]">
              {mode === 'simple'
                ? 'Wszystko co musisz wiedzieć, żeby nie zgubić się na mapie.'
                : 'Oficjalne zasady wagonów, biletów, tuneli, promów i dworców.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#5c4938] hover:bg-[#e5d8c0]"
            aria-label="Zamknij zasady"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="my-4 flex flex-wrap gap-2 rounded-xl border border-[#d6c4a7] bg-[#efe5d1] p-1.5">
          <button
            type="button"
            onClick={() => setMode('simple')}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-bold transition-colors ${
              mode === 'simple'
                ? 'bg-[#d4922a] text-[#1d1307] shadow-sm'
                : 'text-[#5b4735] hover:bg-[#e4d5bc]'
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
                ? 'bg-[#611f2c] text-[#fcf7ec] shadow-sm'
                : 'text-[#5b4735] hover:bg-[#e4d5bc]'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>Oryginalna instrukcja</span>
          </button>
        </div>

        {mode === 'simple' ? (
          <div className="space-y-4 text-sm leading-relaxed text-[#3a2a1e]">
            <div className="rounded-xl border border-[#d4922a]/45 bg-[#fdf3db] p-4">
              <h3 className="font-display text-lg font-bold text-[#6f4405]">
                O co tu chodzi?
              </h3>
              <p className="mt-1">
                Masz tajne <strong>bilety</strong> z dwoma miastami (np. Warszawa → Paryż). Zbierasz
                kolorowe karty wagonów i łączysz te miasta swoimi torami. Za ukończony bilet
                dostajesz <strong>plus punkty</strong>, a za niedokończony <strong>minus!</strong>
              </p>
            </div>

            <div className="rounded-xl border border-[#d6c4a7] bg-[#fcf8f0] p-4">
              <h3 className="font-display text-lg font-bold text-[#611f2c]">
                W swojej turze robisz JEDNĄ z tych 4 rzeczy:
              </h3>
              <ol className="mt-2 list-decimal space-y-1.5 pl-5">
                <li>
                  <strong>Bierzesz 2 karty wagonów</strong> (odkryte z 5 na stole albo losowe ze
                  stosu). Uwaga: tęczowa <strong>Lokomotywa to dżoker</strong> — jeśli weźmiesz
                  odkrytą, kończysz dobieranie na 1 karcie!
                </li>
                <li>
                  <strong>Budujesz trasę na mapie</strong> — płacisz tyle kart w kolorze toru, ile
                  ma kratek (na szarym torze możesz użyć dowolnego jednego koloru).
                </li>
                <li>
                  <strong>Bierzesz nowe bilety</strong> (ciągniesz 3, zostawiasz minimum 1).
                </li>
                <li>
                  <strong>Stawiasz dworzec w mieście</strong> (żeby na koniec „pożyczyć” 1 cudzy
                  tor, jeśli ktoś Cię zablokował!).
                </li>
              </ol>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#611f2c]/30 bg-[#f6e8ec] p-3.5 text-xs">
                <h4 className="font-bold text-[#611f2c]">Promy i tunele po ludzku:</h4>
                <ul className="mt-1 list-disc space-y-1 pl-4">
                  <li>
                    <strong>Prom (symbol lokomotywy):</strong> musisz dorzucić tyle lokomotyw, ile
                    jest symboli.
                  </li>
                  <li>
                    <strong>Tunel (ząbkowana ramka):</strong> czasem kosztuje od 1 do 3 kart{' '}
                    <em>więcej</em> (odkrywa się 3 karty z góry talii).
                  </li>
                </ul>
              </div>
              <div className="rounded-xl border border-[#2c7a50]/35 bg-[#e6f2ea] p-3.5 text-xs">
                <h4 className="font-bold text-[#154d30]">Kiedy koniec?</h4>
                <p className="mt-1">
                  Gdy komuś zostaną <strong>2 lub mniej wagoników</strong>, każdy ma jeszcze 1
                  ostatni ruch. Potem liczymy bilety, nieużyte dworce (+4 pkt) i najdłuższą trasę
                  (+10 pkt).
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-5 text-sm leading-relaxed text-[#3a2a1e]">
            <section>
              <h3 className="font-display text-lg font-bold text-[#241911]">Przygotowanie i cel gry</h3>
              <p className="mt-1">
                Każdy gracz otrzymuje <strong>45 plastikowych wagoników</strong>, <strong>3 dworce</strong>{' '}
                oraz <strong>4 zakryte karty wagonów</strong>. Na początku partii dostajesz{' '}
                <strong>1 długi bilet trasy</strong> (20–21 pkt) i <strong>3 zwykłe bilety</strong> — musisz
                zatrzymać co najmniej <strong>2 z nich</strong>. Wygrywa gracz z największą liczbą punktów
                po zakończeniu ostatniej rundy.
              </p>
            </section>

            <section>
              <h3 className="font-display text-lg font-bold text-[#241911]">Tura gracza (1 z 4 akcji)</h3>
              <ul className="mt-1 list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Dobierz 2 karty wagonów</strong> — możesz wziąć jedną z <strong>5 odkrytych
                  kart</strong> na stole albo losową kartę z <strong>zakrytej talii</strong>, a następnie
                  dobrać drugą. Po każdym wzięciu odkrytej karty w jej puste miejsce{' '}
                  <strong>natychmiast wykłada się nową kartę z talii</strong> (zanim dobierzesz drugą).{' '}
                  <strong>Lokomotywa</strong> jest dżokerem: wzięcie <em>odkrytej</em> lokomotywy kończy
                  dobieranie (nie można też wziąć jej jako drugiej karty, ale można ją wylosować z zakrytej
                  talii). Jeśli na stole leżą jednocześnie <strong>3 odkryte lokomotywy</strong>, wszystkie
                  5 kart jest od razu wymienianych.
                </li>
                <li>
                  <strong>Zajmij połączenie na mapie</strong> — zagraj tyle kart w kolorze toru (lub dowolnego
                  jednego koloru dla trasy szarej), ile wynosi jego długość, i postaw swoje wagoniki.
                </li>
                <li>
                  <strong>Dobierz bilety tras</strong> — pociągnij 3 zwykłe bilety i zatrzymaj co najmniej{' '}
                  <strong>1</strong> z nich (odrzucone trafiają na spód talii).
                </li>
                <li>
                  <strong>Zbuduj dworzec kolejowy</strong> — postaw dworzec w wolnym mieście (maks. 1 na miasto,
                  maks. 3 na gracza). Koszt: 1. dworzec = 1 karta, 2. = 2 takie same karty, 3. = 3 takie same
                  karty (można wspierać lokomotywami).
                </li>
              </ul>
            </section>

            <section>
              <h3 className="font-display text-lg font-bold text-[#241911]">
                Połączenia specjalne w Europie
              </h3>
              <ul className="mt-1 list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Trasy podwójne:</strong> przy 2–3 graczach po zajęciu jednego toru drugi jest
                  zablokowany dla wszystkich. Przy 4–5 graczach oba tory są aktywne, ale ten sam gracz nie może
                  zająć obu.
                </li>
                <li>
                  <strong>Promy (oznaczone symbolem L):</strong> wymagają zagrania tylu{' '}
                  <strong>Lokomotyw</strong>, ile symboli widnieje na trasie, plus dowolnych kart w wymaganym
                  kolorze.
                </li>
                <li>
                  <strong>Tunele (ząbkowana ramka):</strong> po zagraniu bazowych kart odkrywasz{' '}
                  <strong>3 karty z talii</strong>. Za każdą odkrytą kartę w kolorze zagrywanych wagonów lub
                  lokomotywę musisz dopłacić <strong>+1 pasującą kartę</strong> (albo lokomotywę). Jeśli nie
                  możesz lub nie chcesz dopłacić, zachowujesz swoje bazowe karty i tracisz turę!
                </li>
              </ul>
            </section>

            <section>
              <h3 className="font-display text-lg font-bold text-[#241911]">Dworce, koniec gry i punktacja</h3>
              <p className="mt-1">
                Kiedy po ruchu gracza zostanie mu <strong>2 lub mniej wagoników</strong>, każdy gracz (włącznie
                z inicjującym) rozgrywa jeszcze jedną, ostatnią turę. Na koniec partii dolicza się punkty za
                zrealizowane bilety i odejmuje za niezrealizowane; każdy{' '}
                <strong>dworzec pozwala pożyczyć 1 sąsiedni odcinek przeciwnika</strong> do zaliczenia biletów,
                a każdy <strong>niewykorzystany dworzec daje +4 pkt</strong>. Najdłuższa ciągła trasa bez
                dworców daje premię <strong>Europejski Ekspres (+10 pkt)</strong>.
              </p>
              <div className="mt-2.5 grid grid-cols-4 gap-2 sm:grid-cols-7">
                {pointsRows.map((row) => (
                  <div
                    key={row.len}
                    className="rounded-lg border border-[#d6c4a7] bg-[#fcf8f0] px-2 py-1.5 text-center"
                  >
                    <div className="text-[11px] font-semibold text-[#6b5540]">Dł. {row.len}</div>
                    <div className="text-sm font-bold text-[#611f2c] tabular-nums">+{row.pts} pkt</div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
