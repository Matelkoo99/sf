import React, { useEffect, useState } from 'react';
import { BookOpen, Crown, Lightbulb, Shield, Sparkles, Swords, X } from 'lucide-react';
import {
  CITADELS_CHARACTERS,
  CITADELS_COLOR_META,
  buildCitadelsDeck,
} from '../../../shared/citadelsTypes';

interface CitadelsRulesModalProps {
  open: boolean;
  initialMode?: 'simple' | 'full';
  onClose: () => void;
}

const UNIQUE_DISTRICTS = (() => {
  const seen = new Set<string>();
  return buildCitadelsDeck().filter((c) => {
    if (c.color !== 'unique') return false;
    if (seen.has(c.name)) return false;
    seen.add(c.name);
    return true;
  });
})();

export const CitadelsRulesModal: React.FC<CitadelsRulesModalProps> = ({
  open,
  initialMode = 'full',
  onClose,
}) => {
  const [mode, setMode] = useState<'simple' | 'full'>(initialMode);
  const [tab, setTab] = useState<'rules' | 'roles' | 'districts'>('rules');

  useEffect(() => {
    if (open) setMode(initialMode);
  }, [open, initialMode]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Zasady gry Cytadela"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#e5b349]/35 bg-[#191018] text-[#f5ece4] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between gap-4 border-b border-[#e5b349]/18 bg-[#241522] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Crown className="h-5 w-5 text-[#f0c365]" />
            <h2 className="font-display text-xl font-bold text-[#fcf6ec]">
              Cytadela — {mode === 'simple' ? 'Instrukcja dla debili' : 'Pełna instrukcja zasad'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#d7c6d0] transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Zamknij instrukcję"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex flex-wrap gap-2 border-b border-[#e5b349]/15 bg-[#1f121d] px-6 py-3">
          <button
            type="button"
            onClick={() => setMode('simple')}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-bold transition-colors ${
              mode === 'simple'
                ? 'bg-[#f5c451] text-[#1a1106]'
                : 'border border-[#e5b349]/20 text-[#dbc9d3] hover:bg-white/8'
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
                ? 'bg-[#d9a43c] text-[#1a1106]'
                : 'border border-[#e5b349]/20 text-[#dbc9d3] hover:bg-white/8'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>Oryginalna instrukcja</span>
          </button>
        </div>

        {mode === 'full' && (
          <div className="flex flex-wrap gap-2 border-b border-[#e5b349]/15 bg-[#1d111b] px-6 py-2.5">
            <button
              type="button"
              onClick={() => setTab('rules')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'rules'
                  ? 'bg-[#d9a43c] text-[#1a1106]'
                  : 'text-[#dbc9d3] hover:bg-white/8'
              }`}
            >
              Przebieg rundy i punktacja
            </button>
            <button
              type="button"
              onClick={() => setTab('roles')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'roles'
                  ? 'bg-[#d9a43c] text-[#1a1106]'
                  : 'text-[#dbc9d3] hover:bg-white/8'
              }`}
            >
              8 postaci (kolejność 1–8)
            </button>
            <button
              type="button"
              onClick={() => setTab('districts')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'districts'
                  ? 'bg-[#d9a43c] text-[#1a1106]'
                  : 'text-[#dbc9d3] hover:bg-white/8'
              }`}
            >
              Kolory i fioletowe dzielnice
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5 text-sm leading-relaxed text-[#ebdfd7]">
          {mode === 'simple' ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#f5c451]/45 bg-[#2e2012] p-4">
                <h3 className="font-display text-lg font-bold text-[#fde08d]">
                  O co tu chodzi?
                </h3>
                <p className="mt-1">
                  Co rundę <strong>tajnie wybierasz jedną z 8 postaci</strong> (np. Zabójcę,
                  Złodzieja, Króla czy Architekta), a potem po kolei je wywołujemy od 1 do 8.
                  Zbierasz złoto i <strong>budujesz miasto z dzielnic</strong>. Kto pierwszy
                  postawi <strong>8 dzielnic</strong> (lub 7 w szybszej grze), kończy grę — i
                  wygrywa ten, kto ma najwięcej punktów!
                </p>
              </div>

              <div className="rounded-xl border border-[#e5b349]/25 bg-[#261724] p-4">
                <h3 className="font-display text-lg font-bold text-[#f0c365]">
                  Każda runda to 2 proste kroki:
                </h3>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5">
                  <li>
                    <strong>Krok 1 — Wybierz postać w tajemnicy:</strong> bierzesz 1 kartę postaci
                    i podajesz resztę dalej. Nikt nie wie, kim jesteś!
                  </li>
                  <li>
                    <strong>Krok 2 — Twoja tura (gdy wywołają Twój numer):</strong>
                    bierzesz <strong>+2 złota</strong> ALBO <strong>dobierasz 2 karty i 1 zatrzymujesz</strong>,
                    odpalasz supermoc swojej postaci (np. kradzież, zabójstwo albo burzenie), i
                    budujesz <strong>1 dzielnicę</strong> (Architekt aż 3!).
                  </li>
                </ol>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#f87171]/35 bg-[#33141b] p-4 text-xs">
                  <h4 className="flex items-center gap-1.5 font-bold text-[#fca5a5]">
                    <Swords className="h-3.5 w-3.5" />
                    Blef i psychologia!
                  </h4>
                  <p className="mt-1 text-[#f3dada]">
                    Masz furę złota? Pewnie Złodziej Cię okradnie! Prowadzisz? Uważaj na Zabójcę
                    i Kondotiera! Czasem lepiej wziąć nudniejszą postać, ale przeżyć całą rundę.
                  </p>
                </div>
                <div className="rounded-xl border border-[#34d399]/35 bg-[#112d24] p-4 text-xs">
                  <h4 className="flex items-center gap-1.5 font-bold text-[#6ee7b7]">
                    <Sparkles className="h-3.5 w-3.5" />
                    Prosta punktacja
                  </h4>
                  <p className="mt-1 text-[#d7f3e8]">
                    Punkty = koszt wszystkich Twoich dzielnic + <strong>+3 pkt</strong> za 5 różnych
                    kolorów + <strong>+4 pkt</strong> jeśli pierwszy skończysz miasto (+2 pkt inni,
                    którzy też zdążą w ostatniej rundzie).
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <>
              {tab === 'rules' && (
                <div className="space-y-5">
                  <section>
                    <h3 className="font-display text-lg font-bold text-[#f0c365]">Cel gry</h3>
                    <p className="mt-1.5">
                      Zbuduj najbardziej okazałe średniowieczne miasto przed konkurentami. Gdy któryś
                      z graczy wybuduje <strong>8. dzielnicę</strong> (lub 7. w wariancie
                      skróconym), runda jest dogrywana do końca (aż do Kondotiera), po czym zlicza
                      się punkty zwycięstwa.
                    </p>
                  </section>

                  <section>
                    <h3 className="font-display text-lg font-bold text-[#f0c365]">
                      Faza 1: Odrzucenia i tajny wybór postaci
                    </h3>
                    <p className="mt-1.5 text-[#ded1ca]">
                      Na początku każdej rundy 1 karta postaci trafia na stos odrzuconych zakrycie.
                      Dodatkowo odkrywa się jawnie część kart (Król nigdy nie może leżeć odkryty):
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
                      <div className="rounded-xl border border-[#e5b349]/20 bg-[#251623] p-3">
                        <p className="font-bold text-[#fcf6ec]">4 graczy</p>
                        <p className="mt-1 text-[#d9cbd2]">1 zakryta · 2 odkryte</p>
                      </div>
                      <div className="rounded-xl border border-[#e5b349]/20 bg-[#251623] p-3">
                        <p className="font-bold text-[#fcf6ec]">5 graczy</p>
                        <p className="mt-1 text-[#d9cbd2]">1 zakryta · 1 odkryta</p>
                      </div>
                      <div className="rounded-xl border border-[#e5b349]/20 bg-[#251623] p-3">
                        <p className="font-bold text-[#fcf6ec]">6 graczy</p>
                        <p className="mt-1 text-[#d9cbd2]">1 zakryta · 0 odkrytych</p>
                      </div>
                      <div className="rounded-xl border border-[#e5b349]/20 bg-[#251623] p-3">
                        <p className="font-bold text-[#fcf6ec]">7 graczy</p>
                        <p className="mt-1 text-[#d9cbd2]">ostatni widzi zakrytą!</p>
                      </div>
                    </div>
                    <p className="mt-2.5 text-xs text-[#cfbfc7]">
                      Gracz posiadający <strong>Koronę</strong> wybiera jako pierwszy, a potem
                      pozostali zgodnie z ruchem wskazówek zegara.
                    </p>
                  </section>

                  <section>
                    <h3 className="font-display text-lg font-bold text-[#f0c365]">
                      Faza 2: Wywoływanie postaci (1–8)
                    </h3>
                    <ol className="mt-2 list-decimal space-y-1.5 pl-5">
                      <li>
                        <strong>Zabita postać</strong> milczy i traci turę (wyjątek: Król nadal
                        przejmuje Koronę na następną rundę).
                      </li>
                      <li>
                        <strong>Okradziona postać</strong> natychmiast oddaje całe swoje złoto
                        Złodziejowi w chwili ujawnienia.
                      </li>
                      <li>
                        <strong>Dochód (obowiązkowy):</strong> weź <strong>2 sztuki złota</strong>{' '}
                        z banku ALBO dobierz <strong>2 karty dzielnic</strong>, zatrzymaj 1 i drugą
                        odrzuć (Obserwatorium: 3 dobierz / 1 zostaw; Biblioteka: zatrzymaj obie).
                      </li>
                      <li>
                        <strong>Zdolność postaci i dzielnic fioletowych:</strong> np. dochód z
                        koloru dzielnic (Król/Biskup/Kupiec/Kondotier), Laboratorium czy Kuźnia.
                      </li>
                      <li>
                        <strong>Budowa:</strong> możesz postawić do <strong>1 dzielnicy</strong>
                        (Architekt do 3). Nie możesz budować drugiej kopii identycznej nazwy w
                        swoim mieście.
                      </li>
                    </ol>
                  </section>

                  <section className="rounded-xl border border-[#e5b349]/30 bg-[#261824] p-4">
                    <h4 className="font-bold text-[#fde08d]">Punktacja końcowa</h4>
                    <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-[#e5d8d1]">
                      <li>Wartość punktów każdej wybudowanej dzielnicy (Uniwersytet i Smocze Wrota = 8 pkt mimo kosztu 6!).</li>
                      <li><strong>+3 pkt</strong> za posiadanie dzielnic we wszystkich 5 kolorach (żółty, niebieski, zielony, czerwony, fioletowy).</li>
                      <li><strong>+4 pkt</strong> dla pierwszego gracza, który ukończył miasto (8 lub 7 dzielnic).</li>
                      <li><strong>+2 pkt</strong> dla każdego kolejnego gracza, który ukończył miasto w tej samej rundzie.</li>
                    </ul>
                  </section>
                </div>
              )}

              {tab === 'roles' && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {CITADELS_CHARACTERS.map((ch) => {
                    const meta = ch.color ? CITADELS_COLOR_META[ch.color] : null;
                    return (
                      <div
                        key={ch.id}
                        style={{ borderColor: meta ? `${meta.borderHex}66` : 'rgba(229,179,73,0.22)' }}
                        className="rounded-xl border bg-[#241623] p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span
                              style={{
                                backgroundColor: meta ? meta.bgHex : '#332231',
                                borderColor: meta ? meta.borderHex : '#d9a43c',
                                color: meta ? meta.hex : '#fde08d',
                              }}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border font-mono text-sm font-black"
                            >
                              {ch.rank}
                            </span>
                            <div>
                              <h4 className="font-display text-base font-bold text-[#fcf6ec]">
                                {ch.name}
                              </h4>
                              {meta && (
                                <span style={{ color: meta.hex }} className="text-[11px] font-semibold">
                                  Kolor: {meta.label}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-[#dfd1cb]">
                          {ch.fullAbility}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              {tab === 'districts' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                    {(['noble', 'religious', 'trade', 'military', 'unique'] as const).map((col) => {
                      const m = CITADELS_COLOR_META[col];
                      return (
                        <div
                          key={col}
                          style={{ borderColor: `${m.borderHex}66`, backgroundColor: m.bgHex }}
                          className="rounded-xl border p-3 text-center"
                        >
                          <p style={{ color: m.hex }} className="text-xs font-bold">
                            {m.label}
                          </p>
                          <p className="mt-1 text-[10px] text-[#f2e8e2]/85">
                            {col === 'noble' && 'Bonus Króla'}
                            {col === 'religious' && 'Bonus Biskupa'}
                            {col === 'trade' && 'Bonus Kupca'}
                            {col === 'military' && 'Bonus Kondotiera'}
                            {col === 'unique' && 'Specjalna moc'}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <div>
                    <h4 className="mb-2 flex items-center gap-1.5 font-display text-base font-bold text-[#d8b4fe]">
                      <Shield className="h-4 w-4" />
                      Unikalne dzielnice (fioletowe)
                    </h4>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {UNIQUE_DISTRICTS.map((card) => (
                        <div
                          key={card.id}
                          className="rounded-xl border border-[#a855f7]/35 bg-[#28183b] p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#f3e8ff]">{card.name}</span>
                            <span className="font-mono text-xs font-bold text-[#fde08d]">
                              Koszt {card.cost} · {card.points} pkt
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#dfd2eb]">{card.abilityText}</p>
                        </div>
                      ))}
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
