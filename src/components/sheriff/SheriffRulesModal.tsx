import React, { useEffect, useState } from 'react';
import { BookOpen, Coins, Crown, Lightbulb, ShieldAlert, X } from 'lucide-react';
import {
  SHERIFF_CONTRABAND_GOODS,
  SHERIFF_GOODS,
  SHERIFF_LEGAL_GOODS,
} from '../../../shared/sheriffTypes';

interface SheriffRulesModalProps {
  open: boolean;
  initialMode?: 'simple' | 'full';
  onClose: () => void;
}

export const SheriffRulesModal: React.FC<SheriffRulesModalProps> = ({
  open,
  initialMode = 'full',
  onClose,
}) => {
  const [mode, setMode] = useState<'simple' | 'full'>(initialMode);
  const [tab, setTab] = useState<'rules' | 'goods' | 'scoring'>('rules');

  useEffect(() => {
    if (open) setMode(initialMode);
  }, [open, initialMode]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Zasady gry Szeryf z Nottingham"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#d9a43c]/35 bg-[#1d140d] text-[#f6ede0] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between gap-4 border-b border-[#d9a43c]/18 bg-[#2b1d13] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="h-5 w-5 text-[#f0c365]" />
            <h2 className="font-display text-xl font-bold text-[#fcf6ec]">
              Szeryf z Nottingham — {mode === 'simple' ? 'Instrukcja dla debili' : 'Pełna instrukcja zasad'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#d9c8b4] hover:bg-white/10 hover:text-white"
            aria-label="Zamknij instrukcję"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex flex-wrap gap-2 border-b border-[#d9a43c]/15 bg-[#241810] px-6 py-3">
          <button
            type="button"
            onClick={() => setMode('simple')}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-bold transition-colors ${
              mode === 'simple'
                ? 'bg-[#f5c451] text-[#1c1208]'
                : 'border border-[#d9a43c]/20 text-[#dccab4] hover:bg-white/8'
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
                ? 'bg-[#d9a43c] text-[#1c1208]'
                : 'border border-[#d9a43c]/20 text-[#dccab4] hover:bg-white/8'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>Oryginalna instrukcja</span>
          </button>
        </div>

        {mode === 'full' && (
          <div className="flex flex-wrap gap-2 border-b border-[#d9a43c]/15 bg-[#21160e] px-6 py-2.5">
            <button
              type="button"
              onClick={() => setTab('rules')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                tab === 'rules' ? 'bg-[#d9a43c] text-[#1c1208]' : 'text-[#dccab4] hover:bg-white/8'
              }`}
            >
              Przebieg rundy
            </button>
            <button
              type="button"
              onClick={() => setTab('goods')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                tab === 'goods' ? 'bg-[#d9a43c] text-[#1c1208]' : 'text-[#dccab4] hover:bg-white/8'
              }`}
            >
              Towary legalne i kontrabanda
            </button>
            <button
              type="button"
              onClick={() => setTab('scoring')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                tab === 'scoring' ? 'bg-[#d9a43c] text-[#1c1208]' : 'text-[#dccab4] hover:bg-white/8'
              }`}
            >
              Kary i bonusy Króla/Królowej
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5 text-sm leading-relaxed text-[#ece0d1]">
          {mode === 'simple' ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#f5c451]/45 bg-[#332411] p-4">
                <h3 className="font-display text-lg font-bold text-[#fde08d]">O co tu chodzi?</h3>
                <p className="mt-1">
                  Jesteś kupcem i chcesz przemycić do miasta <strong>jak najdroższe towary</strong>.
                  Co rundę jedna osoba jest <strong>Szeryfem</strong>, a reszta pakuje do worka
                  1–5 kart i mówi: <em>„Wiozę same jabłka!”</em> — nawet jeśli w środku jest kusza
                  i pieprz! Szeryf decyduje: <strong>wierzy czy sprawdza</strong>.
                </p>
              </div>

              <div className="rounded-xl border border-[#d9a43c]/25 bg-[#2a1d13] p-4">
                <h3 className="font-display text-lg font-bold text-[#f0c365]">Jak wygląda runda?</h3>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5">
                  <li>
                    <strong>Targ:</strong> wyrzucasz słabe karty i dobierasz nowe (z talii albo
                    z wierzchu dwóch stosów) tak, żeby mieć z powrotem 6 kart.
                  </li>
                  <li>
                    <strong>Pakujesz worek:</strong> wkładasz 1–5 kart, mówisz jaki legalny towar
                    tam jest (Jabłka/Ser/Chleb/Kurczaki) i jak chcesz, dorzucasz{' '}
                    <strong>łapówkę w złocie</strong>.
                  </li>
                  <li>
                    <strong>Kontrola Szeryfa:</strong> jak Szeryf Cię <strong>przepuści</strong>,
                    towary idą na Twoje stoisko! Jak <strong>sprawdzi i kłamałeś</strong> — tracisz
                    lewe towary i płacisz karę. Jak <strong>sprawdzi, a mówiłeś prawdę</strong> —
                    to Szeryf płaci karę Tobie!
                  </li>
                </ol>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#22c55e]/35 bg-[#122b1a] p-4 text-xs">
                  <h4 className="font-bold text-[#86efac]">Trik na wygraną</h4>
                  <p className="mt-1 text-[#d9f3e2]">
                    Czasem opłaca się pojechać 100% uczciwie z wielką łapówką albo dziwną miną —
                    Szeryf otworzy worek i sam Ci dopłaci gotówkę!
                  </p>
                </div>
                <div className="rounded-xl border border-[#eab308]/35 bg-[#33290e] p-4 text-xs">
                  <h4 className="font-bold text-[#fde047]">Bonusy za większość</h4>
                  <p className="mt-1 text-[#f3ebc7]">
                    Na koniec gry kto ma najwięcej Jabłek, Serów, Chlebów lub Kurczaków, dostaje
                    ogromną premię złota (np. Król Jabłek = +20g!).
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <>
              {tab === 'rules' && (
                <div className="space-y-4">
                  <p>
                    Każdy gracz rozpoczyna partię z <strong>50 sztukami złota</strong> oraz{' '}
                    <strong>6 kartami towarów</strong>. Na stole leży zakryta talia oraz 2 odkryte
                    stosy kart odrzuconych (po 5 kart na start). Każdy gracz wciela się w rolę
                    Szeryfa <strong>2 razy</strong> (lub 1 raz w krótszej partii).
                  </p>
                  <ol className="list-decimal space-y-2 pl-5">
                    <li>
                      <strong>Faza Targu:</strong> wszyscy kupcy (poza Szeryfem) mogą odrzucić
                      niechciane karty na lewy lub prawy stos odrzuconych i dobrać karty z powrotem
                      do 6 (z talii lub z wierzchu stosów odrzuconych).
                    </li>
                    <li>
                      <strong>Faza Pakowania i Deklaracji:</strong> każdy kupiec wkłada do worka
                      od <strong>1 do 5 kart</strong> i jawnie deklaruje <strong>jeden rodzaj
                      legalnego towaru</strong> (Jabłka, Ser, Chleb lub Kurczaki). Deklarowana
                      liczba zawsze odpowiada liczbie kart w worku. Możesz również dołączyć ofertę
                      łapówki w złocie.
                    </li>
                    <li>
                      <strong>Faza Kontroli Szeryfa:</strong> Szeryf rozpatruje worki po kolei:
                      <ul className="mt-1 list-disc space-y-1 pl-5 text-[#dfd0bc]">
                        <li><strong>Przepuść:</strong> wszystkie karty trafiają na stoisko kupca (kontrabanda zakryta do końca gry).</li>
                        <li><strong>Przyjmij łapówkę:</strong> Szeryf pobiera zaproponowane złoto i przepuszcza worek bez otwierania.</li>
                        <li><strong>Sprawdź worek:</strong> jeśli wszystkie karty są zgodne z deklaracją, Szeryf płaci karę za każdą kartę w worku. Jeśli choć 1 karta się nie zgadza — pasujące karty trafiają na stoisko, a reszta zostaje skonfiskowana i kupiec płaci karę za każdą skonfiskowaną kartę!</li>
                      </ul>
                    </li>
                    <li>
                      Po sprawdzeniu wszystkich worków funkcja Szeryfa przechodzi na kolejnego gracza.
                    </li>
                  </ol>
                </div>
              )}

              {tab === 'goods' && (
                <div className="space-y-5">
                  <div>
                    <h3 className="mb-2 font-display text-base font-bold text-[#86efac]">
                      Towary legalne (144 karty w talii)
                    </h3>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {SHERIFF_LEGAL_GOODS.map((id) => {
                        const g = SHERIFF_GOODS[id];
                        return (
                          <div
                            key={id}
                            style={{ borderColor: `${g.borderHex}66`, backgroundColor: g.bgHex }}
                            className="rounded-xl border p-3 text-xs"
                          >
                            <div className="flex items-center justify-between font-bold">
                              <span style={{ color: g.hex }} className="text-sm">{g.pluralName}</span>
                              <span className="font-mono text-[#fde08d]">Wartość: {g.value}g</span>
                            </div>
                            <p className="mt-1 text-[#eee3d5]">
                              W talii: {g.deckCount} szt. · Kara: {g.penalty}g/szt.
                            </p>
                            <p className="mt-0.5 text-[#f7e7ae]">
                              Król: +{g.kingBonus}g · Królowa: +{g.queenBonus}g
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-2 font-display text-base font-bold text-[#fca5a5]">
                      Kontrabanda (60 kart w talii)
                    </h3>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {SHERIFF_CONTRABAND_GOODS.map((id) => {
                        const g = SHERIFF_GOODS[id];
                        return (
                          <div
                            key={id}
                            style={{ borderColor: `${g.borderHex}66`, backgroundColor: g.bgHex }}
                            className="rounded-xl border p-3 text-xs"
                          >
                            <div className="flex items-center justify-between font-bold">
                              <span style={{ color: g.hex }} className="text-sm">{g.pluralName}</span>
                              <span className="font-mono text-[#fde08d]">Wartość: {g.value}g</span>
                            </div>
                            <p className="mt-1 text-[#f3dada]">
                              W talii: {g.deckCount} szt. · Kara przy złapaniu: {g.penalty}g/szt.
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'scoring' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[#d9a43c]/30 bg-[#2a1d13] p-4">
                    <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#f0c365]">
                      <Coins className="h-4 w-4" />
                      Sumowanie majątku na koniec gry
                    </h3>
                    <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs">
                      <li>Gotówka (złote monety na ręce).</li>
                      <li>Wartość wszystkich legalnych towarów na stoisku.</li>
                      <li>Wartość wszystkich przemyconych towarów (ujawnianych na finale!).</li>
                      <li>Premie <strong>Króla i Królowej</strong> za każdy z 4 legalnych towarów.</li>
                    </ul>
                  </div>
                  <div className="rounded-xl border border-[#eab308]/35 bg-[#33270d] p-4 text-xs">
                    <h4 className="flex items-center gap-1.5 font-bold text-[#fde047]">
                      <Crown className="h-4 w-4" />
                      Remisy przy bonusach Króla i Królowej
                    </h4>
                    <p className="mt-1 text-[#f3e9c8]">
                      Jeśli 2 lub więcej graczy remisuje na 1. miejscu w danym towarze, dodajemy
                      premię <strong>Króla + Królowej</strong> i dzielimy po równo (zaokrąglając w
                      dół), a osobnej premii Królowej nie ma. Jeśli remis jest na 2. miejscu —
                      gracze dzielą między siebie premię Królowej.
                    </p>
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
