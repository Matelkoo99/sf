import React, { useEffect, useState } from 'react';
import { BookOpen, Lightbulb, X } from 'lucide-react';
import { CATAN_BUILD_COSTS, CATAN_DEV_META, CATAN_RESOURCES, CATAN_RESOURCE_META } from '../../../shared/catanTypes';
import { CatanResourceIcon } from './CatanResourceIcon';

interface CatanRulesModalProps {
  open: boolean;
  initialMode?: 'simple' | 'full';
  onClose: () => void;
}

export const CatanRulesModal: React.FC<CatanRulesModalProps> = ({
  open,
  initialMode = 'full',
  onClose,
}) => {
  const [mode, setMode] = useState<'simple' | 'full'>(initialMode);

  useEffect(() => {
    if (open) setMode(initialMode);
  }, [open, initialMode]);

  if (!open) return null;

  const costRows: Array<{ label: string; vp: string; key: keyof typeof CATAN_BUILD_COSTS }> = [
    { label: 'Droga', vp: '—', key: 'road' },
    { label: 'Osada', vp: '1 PZ', key: 'settlement' },
    { label: 'Miasto (ulepszenie osady)', vp: '2 PZ', key: 'city' },
    { label: 'Karta rozwoju', vp: '?', key: 'dev_card' },
  ];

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
              Osadnicy z Catanu — {mode === 'simple' ? 'Instrukcja dla debili' : 'Pełne zasady'}
            </h2>
            <p className="mt-0.5 text-xs text-[#614e3d]">
              {mode === 'simple'
                ? 'Po ludzku w 30 sekund — bez zbędnego gadania.'
                : 'Oficjalne zasady wyspy, budowy, handlu, portów i złodzieja.'}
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
                ? 'bg-[#193b5c] text-[#fcf7ec] shadow-sm'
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
                Stawiasz <strong>domki (osady)</strong>, łączysz je <strong>drogami</strong> i
                ulepszasz w <strong>miasta</strong>. Kto pierwszy uzbiera <strong>10 punktów</strong> —
                wygrywa!
              </p>
            </div>

            <div className="rounded-xl border border-[#d6c4a7] bg-[#fcf8f0] p-4">
              <h3 className="font-display text-lg font-bold text-[#193b5c]">
                Start gry (tylko raz)
              </h3>
              <p className="mt-1">
                Każdy stawia na zmianę 2 domki i 2 drogi. Stawiaj domki przy polach z liczbami{' '}
                <strong>6 i 8</strong> (bo wypadają najczęściej!). Domki nie mogą stać tuż obok
                siebie — musi być odstęp.
              </p>
            </div>

            <div className="rounded-xl border border-[#d6c4a7] bg-[#fcf8f0] p-4">
              <h3 className="font-display text-lg font-bold text-[#193b5c]">
                Co robisz w swojej turze?
              </h3>
              <ol className="mt-2 list-decimal space-y-1.5 pl-5">
                <li>
                  <strong>Rzucasz kostkami 2k6.</strong> Wszystkie pola z tą liczbą dają surowce
                  każdemu, kto stoi obok (osada = 1 karta, miasto = 2 karty).
                </li>
                <li>
                  <strong>Handlujesz</strong> (z innymi graczami albo z bankiem: 4 takie same
                  surowce za 1 dowolny; przy porcie taniej: 3:1 lub 2:1).
                </li>
                <li>
                  <strong>Budujesz</strong> (jeśli masz karty): droga, osada (+1 pkt), miasto (+2
                  pkt) albo tajna karta rozwoju. Potem klikasz <strong>Zakończ turę</strong>.
                </li>
              </ol>
            </div>

            <div className="rounded-xl border border-[#dc6a58]/45 bg-[#faeae6] p-4">
              <h4 className="font-bold text-[#7c2315]">Wypadła 7? Uwaga!</h4>
              <p className="mt-1 text-xs">
                Złodziej! Jeśli masz <strong>więcej niż 7 kart</strong>, tracisz połowę. Ten kto
                wyrzucił 7 przestawia złodzieja na czyjeś pole (blokuje je!) i kradnie mu 1 losową
                kartę.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-5 text-sm leading-relaxed text-[#3a2a1e]">
            <section>
              <h3 className="font-display text-lg font-bold text-[#241911]">Cel gry i rozstawianie</h3>
              <p className="mt-1">
                Wygrywa gracz, który w swojej turze osiągnie cel punktowy (domyślnie <strong>10 PZ</strong>).
                Gra zaczyna się od 2 rund rozstawiania (kolejność wężowa): stawiasz po 1 osadzie i 1 przyległej drodze.
                Za <strong>drugą osadę</strong> od razu dostajesz po 1 surowcu z każdego sąsiedniego pola.
                Między dowolnymi dwiema osadami lub miastami musi być co najmniej 2 krawędzie odstępu (zasada odległości).
              </p>
            </section>

            <section>
              <h3 className="font-display text-lg font-bold text-[#241911]">Koszty budowy</h3>
              <div className="mt-2 divide-y divide-[#ddd0b9] rounded-xl border border-[#d6c4a7] bg-[#fcf8f0]">
                {costRows.map((row) => (
                  <div key={row.key} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                    <span className="font-semibold">{row.label}</span>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2">
                        {CATAN_RESOURCES.filter((r) => CATAN_BUILD_COSTS[row.key][r] > 0).map((r) => (
                          <span key={r} className="inline-flex items-center gap-1 text-xs font-semibold tabular-nums">
                            <CatanResourceIcon kind={r} size={18} />
                            {CATAN_BUILD_COSTS[row.key][r]}× {CATAN_RESOURCE_META[r].label}
                          </span>
                        ))}
                      </div>
                      <span className="w-10 text-right text-xs font-bold text-[#193b5c]">{row.vp}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h3 className="font-display text-lg font-bold text-[#241911]">Tura, 7 i złodziej</h3>
              <ul className="mt-1 list-disc space-y-1 pl-5">
                <li>Przed lub po rzucie możesz zagrać <strong>1 kartę rozwoju</strong> (nie kupioną w tej samej turze).</li>
                <li>Rzut 2k6 daje po 1 surowcu za osadę i 2 za miasto przy wylosowanych polach (pole ze złodziejem nie produkuje).</li>
                <li>Jeśli bank nie ma dość kart dla wszystkich uprawnionych graczy, w tym rzucie nikt nie dostaje danego surowca.</li>
                <li>Przy <strong>7</strong> każdy z ponad <strong>7 kartami</strong> odrzuca połowę (zaokrąglając w dół), a aktywny gracz przestawia złodzieja i kradnie 1 losową kartę od gracza obok.</li>
              </ul>
            </section>

            <section>
              <h3 className="font-display text-lg font-bold text-[#241911]">Handel i porty</h3>
              <p className="mt-1">
                W fazie akcji możesz wymieniać się z innymi graczami na dowolnych warunkach oraz z bankiem:
                <strong> 4:1</strong> bez portu, <strong>3:1</strong> w porcie ogólnym lub <strong>2:1</strong> w porcie danego surowca.
              </p>
            </section>

            <section>
              <h3 className="font-display text-lg font-bold text-[#241911]">Karty specjalne i rozwoju</h3>
              <p className="mt-1">
                <strong>Najdłuższa Droga (+2 PZ)</strong> — od 5 połączonych odcinków (osada przeciwnika przerywa drogę!).{' '}
                <strong>Największa Armia (+2 PZ)</strong> — od 3 zagranych Rycerzy.
              </p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {Object.entries(CATAN_DEV_META).map(([k, meta]) => (
                  <div key={k} className="rounded-lg border border-[#d6c4a7] bg-[#fcf8f0] p-2.5 text-xs">
                    <div className="font-bold text-[#241911]">{meta.label}</div>
                    <div className="mt-0.5 text-[#5b4837]">{meta.short}</div>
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
