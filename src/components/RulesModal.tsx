import React, { useEffect, useState } from 'react';
import { Lightbulb, BookOpen, X } from 'lucide-react';
import {
  ANIMAL_META,
  CREATURE_LABEL,
  GREEN_DIE_FACES,
  OFFICIAL_TRADES,
  RED_DIE_FACES,
} from '../../shared/gameTypes';
import { AnimalToken } from './AnimalToken';

interface RulesModalProps {
  open: boolean;
  initialMode?: 'simple' | 'full';
  onClose: () => void;
}

const summarizeFaces = (faces: typeof GREEN_DIE_FACES) => {
  const counts = new Map<string, number>();
  for (const f of faces) {
    counts.set(f, (counts.get(f) ?? 0) + 1);
  }
  return Array.from(counts.entries());
};

export const RulesModal: React.FC<RulesModalProps> = ({
  open,
  initialMode = 'full',
  onClose,
}) => {
  const [mode, setMode] = useState<'simple' | 'full'>(initialMode);

  useEffect(() => {
    if (open) setMode(initialMode);
  }, [open, initialMode]);

  if (!open) return null;

  const greenSummary = summarizeFaces(GREEN_DIE_FACES);
  const redSummary = summarizeFaces(RED_DIE_FACES);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="parchment-card farm-scroll max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#8e6742]/50 p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4 border-b border-[#d5c4a7] pb-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#241911] sm:text-3xl">
              Superfarmer — {mode === 'simple' ? 'Instrukcja dla debili' : 'Pełne zasady gry'}
            </h2>
            <p className="mt-1 text-sm text-[#614e3d]">
              {mode === 'simple'
                ? 'Po ludzku, bez lania wody — zrozumiesz w 20 sekund.'
                : 'Wersja rozszerzona dla 2–8 graczy · oryginalne kostki prof. Karola Borsuka'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#5a4534] transition-colors hover:bg-[#e4d5bc] hover:text-[#1f150e]"
            aria-label="Zamknij zasady"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="mb-6 flex flex-wrap gap-2 rounded-xl border border-[#d6c4a7] bg-[#efe5d1] p-1.5">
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
                ? 'bg-[#1d4c34] text-[#fcf7ec] shadow-sm'
                : 'text-[#5b4735] hover:bg-[#e4d5bc]'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>Oryginalna instrukcja</span>
          </button>
        </div>

        {mode === 'simple' ? (
          <div className="space-y-4 text-sm leading-relaxed text-[#2f2218]">
            <div className="rounded-xl border border-[#d4922a]/45 bg-[#fdf3db] p-4">
              <h3 className="font-display text-lg font-bold text-[#6f4405]">
                O co tu chodzi w jednym zdaniu?
              </h3>
              <p className="mt-1">
                Rzucasz kostkami, żeby mieć <strong>po co najmniej jednym</strong> króliku, owcy,
                świni, krowie i koniu. Kto pierwszy ma całą piątkę — wygrywa!
              </p>
            </div>

            <div className="rounded-xl border border-[#d6c5a9] bg-[#fcf8f0] p-4">
              <h3 className="font-display text-lg font-bold text-[#1d4c34]">
                Co robisz w swojej turze?
              </h3>
              <ol className="mt-2 list-decimal space-y-2 pl-5">
                <li>
                  <strong>Chcesz coś wymienić?</strong> Zanim rzucisz, możesz zamienić np. 6
                  królików na owcę, 2 owce na świnię albo kupić psa. Nie musisz, jeśli nie chcesz.
                </li>
                <li>
                  <strong>Klikasz „Rzuć kostkami”.</strong> Wypadły dwie takie same mordki?
                  Dostajesz 1 zwierzaka! Masz już zwierzaki w zagrodzie? Sumujesz je z kostkami —
                  za <strong>każdą parę</strong> (2 sztuki) dostajesz +1 nowego!
                </li>
              </ol>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#c98b6d]/50 bg-[#faede6] p-4">
                <h4 className="font-bold text-[#842e12]">Uważaj na lisa i wilka!</h4>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs">
                  <li>
                    <strong>Lis</strong> zjada Ci króliki (chyba że masz <strong>małego psa</strong>
                    — wtedy pies znika, a króliki żyją).
                  </li>
                  <li>
                    <strong>Wilk</strong> zjada owce, świnie i krowy (ratuje je tylko{' '}
                    <strong>duży pies</strong>; koń i króliki są bezpieczne).
                  </li>
                </ul>
              </div>
              <div className="rounded-xl border border-[#2c7a50]/35 bg-[#e6f2ea] p-4">
                <h4 className="font-bold text-[#154d30]">Najważniejszy trik!</h4>
                <p className="mt-1.5 text-xs">
                  Na kostkach <strong>krowa jest tylko na czerwonej</strong>, a{' '}
                  <strong>koń tylko na zielonej</strong>! Nie czekaj aż cudem wypadnie para — po
                  prostu wymień mniejsze zwierzęta na krowę i konia!
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6 text-sm leading-relaxed text-[#2f2218]">
            {/* Goal */}
            <section>
              <h3 className="font-display text-lg font-semibold text-[#1d4c34]">
                1. Cel gry
              </h3>
              <p className="mt-1.5">
                Zostań pierwszym Superfarmerem, gromadząc w swoim stadzie przynajmniej po jednym
                zwierzęciu z pięciu podstawowych gatunków: <strong>królika, owcy, świni, krowy i konia</strong>.
                Jeśli ustawiono limit czasu w minutach i czas dobiegnie końca, wygrywa gracz o
                najwyższej wartości stada przeliczonej na króliki.
              </p>
            </section>

            {/* Exact K12 dice */}
            <section>
              <h3 className="font-display text-lg font-semibold text-[#1d4c34]">
                2. Dwie kostki dwunastościenne (K12)
              </h3>
              <p className="mt-1.5 text-[#513f30]">
                Zwróć uwagę, że <strong>koń</strong> występuje wyłącznie na zielonej kostce, a{' '}
                <strong>krowa</strong> wyłącznie na czerwonej — pierwsze duże zwierzęta trzeba
                zdobyć poprzez wymianę!
              </p>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#2c7a50]/30 bg-[#e6f0e9] p-4">
                  <div className="mb-2 font-semibold text-[#154d30]">
                    Zielona kostka (12 ścianek)
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {greenSummary.map(([face, count]) => (
                      <div key={face} className="flex items-center gap-1.5">
                        <AnimalToken kind={face as typeof GREEN_DIE_FACES[number]} size={30} />
                        <span className="text-xs font-semibold tabular-nums text-[#1f3b2c]">
                          {count}× {CREATURE_LABEL[face as typeof GREEN_DIE_FACES[number]]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl border border-[#b53e2b]/30 bg-[#f6e8e4] p-4">
                  <div className="mb-2 font-semibold text-[#7c2315]">
                    Czerwona kostka (12 ścianek)
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {redSummary.map(([face, count]) => (
                      <div key={face} className="flex items-center gap-1.5">
                        <AnimalToken kind={face as typeof RED_DIE_FACES[number]} size={30} />
                        <span className="text-xs font-semibold tabular-nums text-[#4f1d14]">
                          {count}× {CREATURE_LABEL[face as typeof RED_DIE_FACES[number]]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Breeding & Turn Flow */}
            <section>
              <h3 className="font-display text-lg font-semibold text-[#1d4c34]">
                3. Przebieg tury i rozmnażanie
              </h3>
              <ul className="mt-1.5 list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Krok 1 — Wymiana (opcjonalnie):</strong> Przed rzutem możesz wykonać
                  jedną wymianę według tabeli — ze <strong>stadem głównym</strong> lub (gdy opcja
                  jest włączona) z <strong>innym graczem</strong> za jego zgodą. W oryginalnej
                  instrukcji Granny handel między graczami jest dozwolony, ale{' '}
                  <strong>bez targowania</strong> — wartości muszą się idealnie zgadzać!
                </li>
                <li>
                  <strong>Krok 2 — Rzut kostkami K12:</strong> Jeśli wyrzucisz parę takich samych
                  zwierząt (np. 2 króliki), dostajesz 1 sztukę ze stada głównego. Jeśli masz już
                  zwierzęta danego gatunku, sumujesz je z wyrzuconymi i otrzymujesz po 1 nowym
                  zwierzęciu za <strong>każdą pełną parę</strong>.
                </li>
                <li>
                  <strong>Ograniczona pula (stado główne):</strong> Jeżeli w banku brakuje
                  danego zwierzęcia, otrzymujesz tylko tyle sztuk, ile faktycznie zostało w puli.
                </li>
              </ul>
            </section>

            {/* Exchange Table */}
            <section>
              <h3 className="font-display text-lg font-semibold text-[#1d4c34]">
                4. Oficjalna tabela wymian
              </h3>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                {OFFICIAL_TRADES.slice(0, 6).map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between rounded-lg border border-[#d6c5a9] bg-[#f8f3e8] px-3 py-2"
                  >
                    <div className="flex items-center gap-2">
                      <AnimalToken kind={t.give} size={28} />
                      <span className="font-semibold tabular-nums">
                        {t.giveCount}× {ANIMAL_META[t.give].label}
                      </span>
                    </div>
                    <span className="px-2 text-xs font-bold text-[#8a6539]">=</span>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold tabular-nums">
                        {t.receiveCount}× {ANIMAL_META[t.receive].label}
                      </span>
                      <AnimalToken kind={t.receive} size={28} />
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-[#614e3d]">
                Wymiany działają w obie strony oraz w dowolnej kombinacji o równej wartości w
                królikach (owca = 6, świnia = 12, krowa = 36, koń = 72, mały pies = 6, duży pies = 36).
              </p>
            </section>

            {/* Predators & Dogs */}
            <section>
              <h3 className="font-display text-lg font-semibold text-[#1d4c34]">
                5. Drapieżniki i psy obronne
              </h3>
              <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                <div className="flex items-start gap-3 rounded-xl border border-[#c98b6d]/40 bg-[#f9ece4] p-3.5">
                  <AnimalToken kind="fox" size={40} />
                  <div>
                    <div className="font-semibold text-[#842e12]">Lis vs Mały pies</div>
                    <p className="mt-1 text-xs leading-relaxed text-[#4f2f21]">
                      Lis pożera wszystkie króliki (w klasycznej regule zostaje 1 królik). Jeśli
                      masz małego psa, pies wraca do stada głównego, a króliki są bezpieczne.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-xl border border-[#808690]/40 bg-[#ebedf0] p-3.5">
                  <AnimalToken kind="wolf" size={40} />
                  <div>
                    <div className="font-semibold text-[#23272e]">Wilk vs Duży pies</div>
                    <p className="mt-1 text-xs leading-relaxed text-[#353a42]">
                      Wilk pożera wszystkie owce, świnie i krowy (koń, króliki i mały pies
                      zostają). Duży pies poświęca się i ratuje całe stado.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Extensions */}
            <section className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#b5ab99] bg-[#f1ede3] p-4">
                <div className="mb-1.5 flex items-center gap-2 font-semibold text-[#2c2a25]">
                  <AnimalToken kind="badger" size={30} />
                  <span>Dodatek: Borsuk</span>
                </div>
                <p className="text-xs leading-relaxed text-[#4d463a]">
                  Gdy stracisz zwierzęta przez lisa lub wilka (bez psa), figurka borsuka trafia do
                  Ciebie. W następnej turze przed rzutem możesz użyć borsuka jako dowolnego
                  zwierzęcia hodowlanego, żeby zamknąć parę!
                </p>
              </div>
              <div className="rounded-xl border border-[#c9a45c]/60 bg-[#faf1d9] p-4">
                <div className="mb-1.5 font-semibold text-[#6b460a]">
                  Tryb Rancho (pastwiska i K6)
                </div>
                <p className="text-xs leading-relaxed text-[#574018]">
                  Dodatkowa kostka K6 ze ściankami 1, 2 i 4. W fazie wymiany możesz kupować
                  pastwiska (koszt 1, 2 lub 4 króliki). Gdy wypadnie drapieżnik, a posiadasz
                  pastwisko o numerze z K6, część stada zostaje ocalona!
                </p>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
