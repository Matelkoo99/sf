import React, { useEffect, useState } from 'react';
import { BookOpen, Flame, Lightbulb, Sparkles, X } from 'lucide-react';
import { EK_ALL_CARD_TYPES, EK_CARD_META } from '../../../shared/ekTypes';
import { EkCardArt } from './EkCardArt';

interface EkRulesModalProps {
  open: boolean;
  initialMode?: 'simple' | 'full';
  onClose: () => void;
}

export const EkRulesModal: React.FC<EkRulesModalProps> = ({
  open,
  initialMode = 'full',
  onClose,
}) => {
  const [mode, setMode] = useState<'simple' | 'full'>(initialMode);
  const [tab, setTab] = useState<'rules' | 'cards' | 'combos'>('cards');

  useEffect(() => {
    if (open) setMode(initialMode);
  }, [open, initialMode]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Zasady i karty Wybuchających Kotków"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#e5a888]/30 bg-[#1a1114] text-[#f7eee8] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between gap-4 border-b border-[#e5a888]/15 bg-[#24161a] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-[#f08c4b]" />
            <h2 className="font-display text-xl font-bold text-[#fcf7ec]">
              Wybuchające Kotki — {mode === 'simple' ? 'Instrukcja dla debili' : 'Instrukcja i Katalog Kart'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#d7c4be] transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Zamknij instrukcję"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {/* Top Mode Switcher */}
        <div className="flex flex-wrap gap-2 border-b border-[#e5a888]/15 bg-[#1d1215] px-6 py-3">
          <button
            type="button"
            onClick={() => setMode('simple')}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-bold transition-colors ${
              mode === 'simple'
                ? 'bg-[#f5b041] text-[#1f1204]'
                : 'border border-[#e5a888]/20 text-[#dfd0c8] hover:bg-white/8'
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
                ? 'bg-[#e85d2a] text-[#fff8f4]'
                : 'border border-[#e5a888]/20 text-[#dfd0c8] hover:bg-white/8'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>Oryginalna instrukcja</span>
          </button>
        </div>

        {/* Sub-navigation for full rules */}
        {mode === 'full' && (
          <div className="flex flex-wrap gap-2 border-b border-[#e5a888]/15 bg-[#1f1317] px-6 py-2.5">
            <button
              type="button"
              onClick={() => setTab('cards')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'cards'
                  ? 'bg-[#e85d2a] text-[#fff8f4]'
                  : 'text-[#d7c4be] hover:bg-white/8'
              }`}
            >
              Wszystkie 13 kart (56 w talii)
            </button>
            <button
              type="button"
              onClick={() => setTab('rules')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'rules'
                  ? 'bg-[#e85d2a] text-[#fff8f4]'
                  : 'text-[#d7c4be] hover:bg-white/8'
              }`}
            >
              Przebieg gry i przygotowanie
            </button>
            <button
              type="button"
              onClick={() => setTab('combos')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'combos'
                  ? 'bg-[#e85d2a] text-[#fff8f4]'
                  : 'text-[#d7c4be] hover:bg-white/8'
              }`}
            >
              Kombinacje specjalne (2× / 3× / 5 różnych)
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {mode === 'simple' ? (
            <div className="space-y-4 text-sm leading-relaxed text-[#f0e4dc]">
              <div className="rounded-xl border border-[#f5b041]/45 bg-[#302010] p-4">
                <h3 className="font-display text-lg font-bold text-[#fde08d]">
                  O co tu chodzi?
                </h3>
                <p className="mt-1">
                  Dobierasz karty z kupki. Jeśli wyciągniesz <strong>Wybuchającego Kotka</strong> i
                  nie masz <strong>Rozbrojenia</strong> — wylatujesz. Kto zostanie ostatni, wygrywa!
                </p>
              </div>

              <div className="rounded-xl border border-[#e5a888]/25 bg-[#25171b] p-4">
                <h3 className="font-display text-lg font-bold text-[#f9c97a]">
                  Twoja tura w 2 krokach:
                </h3>
                <ol className="mt-2 list-decimal space-y-2 pl-5">
                  <li>
                    <strong>Opcjonalnie zagraj karty</strong> (ile chcesz, albo wcale): możesz
                    podejrzeć 3 górne karty, potasować talię, ukraść coś komuś albo rzucić parę
                    identycznych kotów, żeby wyrwać rywalowi losową kartę!
                  </li>
                  <li>
                    <strong>Dobierz 1 kartę na koniec tury.</strong> Jeśli rzucisz{' '}
                    <strong>Pomiń</strong> albo <strong>Atak</strong> — nie dobierasz wcale (uff!).
                  </li>
                </ol>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#34d399]/35 bg-[#112820] p-4 text-xs">
                  <h4 className="font-bold text-[#6ee7b7]">Trafiłeś Kotka, ale masz Rozbrojenie!</h4>
                  <p className="mt-1 text-[#d5f5e8]">
                    Przeżyłeś! Oddajesz Rozbrojenie i <strong>chowasz Kotka z powrotem w talii</strong>{' '}
                    gdzie chcesz — najlepiej na samą górę, żeby następna osoba wybuchła!
                  </p>
                </div>
                <div className="rounded-xl border border-[#f87171]/40 bg-[#36131a] p-4 text-xs">
                  <h4 className="font-bold text-[#fca5a5]">Karta „Nie, nie, nie!”</h4>
                  <p className="mt-1 text-[#f3dada]">
                    Ktoś zagrywa Atak albo Ci kradnie? Rzucasz <strong>Nie!</strong> i mu to
                    anulujesz. On może rzucić drugie <strong>Nie!</strong> i skontrować Twoje — ale
                    Kotka nie da się zanegować!
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <>
              {tab === 'cards' && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {EK_ALL_CARD_TYPES.map((type) => {
                    const meta = EK_CARD_META[type];
                    return (
                      <div
                        key={type}
                        style={{ backgroundColor: meta.bgHex, borderColor: `${meta.borderHex}66` }}
                        className="flex gap-3.5 rounded-xl border p-3.5"
                      >
                        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-black/30 p-1.5">
                          <EkCardArt type={type} className="h-16 w-16" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-extrabold text-[#fcf7ec]">
                              {meta.label}
                            </h3>
                            <span
                              style={{ color: meta.accentHex }}
                              className="shrink-0 font-mono text-xs font-bold"
                            >
                              {meta.countInDeck}× w talii
                            </span>
                          </div>
                          <p style={{ color: meta.accentHex }} className="text-[11px] font-semibold">
                            {meta.categoryLabel}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-[#f2e7e0]">
                            {meta.description}
                          </p>
                          <p className="mt-1 text-[11px] leading-snug text-[#cbb8b1]">
                            {meta.tip}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {tab === 'rules' && (
                <div className="space-y-5 text-sm leading-relaxed text-[#e6d9d2]">
                  <section>
                    <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[#f9c97a]">
                      <Flame className="h-5 w-5 text-[#ff5238]" />
                      Cel gry
                    </h3>
                    <p className="mt-1.5">
                      To rosyjska ruletka w kocim wydaniu. Dobieracie karty z zakrytej talii tak długo,
                      aż ktoś trafi na <strong>Wybuchającego Kotka</strong>. Kto go dobierze bez
                      karty <strong>Rozbrojenia</strong>, wybucha i odpada.{' '}
                      <strong>Wygrywa ostatni ocalały gracz przy stole!</strong>
                    </p>
                  </section>

                  <section>
                    <h3 className="font-display text-lg font-bold text-[#f9c97a]">
                      Przygotowanie talii (56 kart)
                    </h3>
                    <ul className="mt-2 list-disc space-y-1.5 pl-5">
                      <li>
                        Na starcie każdy gracz otrzymuje <strong>1 kartę Rozbrojenia</strong> oraz{' '}
                        <strong>7 losowych kart</strong> z talii bez Kotków (razem 8 kart).
                      </li>
                      <li>
                        Do talii dobierania wtasowuje się dokładnie{' '}
                        <strong>(liczba graczy − 1) Wybuchających Kotków</strong> oraz nadmiarowe
                        Rozbrojenia (maks. 2 przy 2–3 graczach, reszta przy 4–5).
                      </li>
                    </ul>
                  </section>

                  <section>
                    <h3 className="font-display text-lg font-bold text-[#f9c97a]">
                      Przebieg Twojej tury
                    </h3>
                    <ol className="mt-2 list-decimal space-y-1.5 pl-5">
                      <li>
                        <strong>Zagraj dowolną liczbę kart akcji lub kombinacji</strong> (albo nie
                        zagrywaj żadnej). Po każdym zagraniu inni gracze mają krótką chwilę na
                        rzucenie kontry <strong>„Nie, nie, nie!”</strong>.
                      </li>
                      <li>
                        <strong>Zakończ turę dobierając 1 kartę</strong> ze szczytu talii dobierania.
                        Uwaga: karty <strong>Atak</strong> i <strong>Pomiń</strong> kończą turę od
                        razu <em>bez</em> dobierania karty!
                      </li>
                      <li>
                        Jeśli dobierzesz <strong>Wybuchającego Kotka</strong> i masz{' '}
                        <strong>Rozbrojenie</strong>, automatycznie odrzucasz Rozbrojenie i wybierasz
                        dokładne miejsce w talii, w które wsuwasz Kotka z powrotem (np. na sam wierzch,
                        by wrobić kolejną osobę!).
                      </li>
                    </ol>
                  </section>

                  <section className="rounded-xl border border-[#f87171]/30 bg-[#36131a]/60 p-4">
                    <h4 className="font-bold text-[#fca5a5]">Zasada „Nie, nie, nie!” (Nope)</h4>
                    <p className="mt-1 text-xs leading-relaxed text-[#f3dada]">
                      Każde zagranie akcji lub kombinacji otwiera krótkie okno kontry. Nieparzysta liczba
                      kart „Nie!” anuluje zagranie. Parzysta (ktoś skontruje Twoje „Nie!”) sprawia, że
                      akcja znów działa! <strong>Nie można</strong> anulować dobrania Kotka ani Rozbrojenia.
                    </p>
                  </section>
                </div>
              )}

              {tab === 'combos' && (
                <div className="space-y-4 text-sm leading-relaxed text-[#e6d9d2]">
                  <p className="flex items-center gap-2 text-[#f9c97a] font-semibold">
                    <Sparkles className="h-4 w-4" />
                    Karty kocie (Ziemniak, Tacokot, Kociarbuz, Tęczokot, Brodacz) — i nie tylko — tworzą mocne kombinacje:
                  </p>

                  <div className="grid gap-3">
                    <div className="rounded-xl border border-[#e5a888]/20 bg-[#25171b] p-4">
                      <h4 className="font-bold text-[#fbbf24]">Para — 2 jednakowe karty</h4>
                      <p className="mt-1 text-xs text-[#dfd0c8]">
                        Zagraj 2 karty o tej samej nazwie (np. 2× Tacokot albo 2× Pomiń), wskaż
                        wybranego przeciwnika i zabierz mu w ciemno <strong>1 losową kartę</strong> z ręki.
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#e5a888]/20 bg-[#25171b] p-4">
                      <h4 className="font-bold text-[#fb923c]">Trójka — 3 jednakowe karty</h4>
                      <p className="mt-1 text-xs text-[#dfd0c8]">
                        Zagraj 3 identyczne karty, wskaż gracza i nazwij konkretną kartę (np.{' '}
                        <strong>Rozbrojenie</strong> lub <strong>Atak</strong>). Jeśli przeciwnik ją
                        ma — musi Ci ją oddać! Jeśli nie ma — odchodzisz z pustymi łapkami.
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#e5a888]/20 bg-[#25171b] p-4">
                      <h4 className="font-bold text-[#38bdf8]">Piątka — 5 różnych kart</h4>
                      <p className="mt-1 text-xs text-[#dfd0c8]">
                        Zagraj 5 dowolnych kart o <strong>różnych nazwach</strong>, przejrzyj stos kart
                        odrzuconych i weź sobie <strong>dowolną 1 kartę</strong> z powrotem na rękę!
                      </p>
                    </div>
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
