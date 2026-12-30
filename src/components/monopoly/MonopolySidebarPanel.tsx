import React, { useState } from 'react';
import {
  BookOpen,
  Building2,
  ChevronDown,
  ChevronRight,
  Coins,
  Layers,
  Lightbulb,
  Lock,
  Scale,
  X,
} from 'lucide-react';
import {
  MONOPOLY_GROUP_COLORS,
  MONOPOLY_GROUP_INDICES,
  MONOPOLY_MAPS,
  MONOPOLY_RAILROAD_INDICES,
  MONOPOLY_UTILITY_INDICES,
  MonopolyColorGroup,
  MonopolyRoomState,
  formatMoney,
} from '../../../shared/monopolyTypes';

const GROUP_ORDER: MonopolyColorGroup[] = [
  'brown',
  'lightblue',
  'pink',
  'orange',
  'red',
  'yellow',
  'green',
  'darkblue',
];

const BANK_TOTAL_HOUSES = 32;
const BANK_TOTAL_HOTELS = 12;

interface AccordionProps {
  title: string;
  icon: React.ReactNode;
  badge?: React.ReactNode;
  open: boolean;
  onToggle: () => void;
  accent?: string;
  children: React.ReactNode;
}

const AccordionSection: React.FC<AccordionProps> = ({
  title,
  icon,
  badge,
  open,
  onToggle,
  accent = '#34d399',
  children,
}) => (
  <div className="overflow-hidden rounded-xl border border-white/12 bg-black/35">
    <button
      type="button"
      onClick={onToggle}
      className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left transition-colors hover:bg-white/5"
    >
      <div className="flex min-w-0 items-center gap-2">
        <span style={{ color: accent }} className="shrink-0">
          {icon}
        </span>
        <span className="truncate text-xs font-extrabold uppercase tracking-wide text-white">
          {title}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {badge}
        {open ? (
          <ChevronDown className="h-3.5 w-3.5 text-white/60" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5 text-white/60" />
        )}
      </div>
    </button>
    {open && <div className="border-t border-white/10 px-3 py-2.5 text-xs">{children}</div>}
  </div>
);

interface MonopolySidebarPanelProps {
  room: MonopolyRoomState;
  onSelectSpace: (spaceIndex: number) => void;
  onOpenRules: (mode: 'simple' | 'full') => void;
  onCloseMobile?: () => void;
}

export const MonopolySidebarPanel: React.FC<MonopolySidebarPanelProps> = ({
  room,
  onSelectSpace,
  onOpenRules,
  onCloseMobile,
}) => {
  const map = MONOPOLY_MAPS[room.settings.mapId];
  const [openSections, setOpenSections] = useState({
    bank: true,
    jail: true,
    deeds: true,
    rules: false,
    simple: false,
  });

  const toggle = (key: keyof typeof openSections) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  // Compute live bank & card counts
  const ownableSpaces = map.spaces.filter(
    (s) => s.kind === 'street' || s.kind === 'railroad' || s.kind === 'utility',
  );
  const freeSpaces = ownableSpaces.filter((s) => !room.properties[s.index]?.ownerId);
  const mortgagedCount = ownableSpaces.filter((s) => room.properties[s.index]?.mortgaged).length;

  let usedHouses = 0;
  let usedHotels = 0;
  for (const prop of Object.values(room.properties)) {
    if (prop.houses === 5) usedHotels += 1;
    else if (prop.houses > 0) usedHouses += prop.houses;
  }
  const housesLeft = Math.max(0, BANK_TOTAL_HOUSES - usedHouses);
  const hotelsLeft = Math.max(0, BANK_TOTAL_HOTELS - usedHotels);

  const jailedPlayers = room.players.filter((p) => !p.bankrupt && p.inJail);
  const goojfHolders = room.players
    .filter((p) => !p.bankrupt && p.goojfChance + p.goojfChest > 0)
    .map((p) => ({
      id: p.id,
      name: p.name,
      emoji: p.tokenEmoji,
      count: p.goojfChance + p.goojfChest,
    }));
  const goojfTotalHeld = goojfHolders.reduce((sum, h) => sum + h.count, 0);
  const goojfInDecks = Math.max(0, 2 - goojfTotalHeld);

  const playersById = Object.fromEntries(room.players.map((p) => [p.id, p]));

  return (
    <div className="flex flex-col gap-2.5 text-[#f5efe2]">
      {/* Header row (especially helpful inside mobile drawer) */}
      <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-300">
          <Scale className="h-3.5 w-3.5" />
          <span>Bank, karty i zasady</span>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1 text-white/70 hover:bg-white/10 hover:text-white"
            aria-label="Zamknij panel"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* 1. BANK & WOLNE KARTY */}
      <AccordionSection
        title="Bank i wolne karty"
        icon={<Layers className="h-4 w-4" />}
        accent="#34d399"
        open={openSections.bank}
        onToggle={() => toggle('bank')}
        badge={
          <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
            {freeSpaces.length}/{ownableSpaces.length} wolnych
          </span>
        }
      >
        <div className="grid grid-cols-3 gap-1.5 text-center">
          <div className="rounded-lg border border-emerald-400/25 bg-emerald-950/40 px-1.5 py-2">
            <div className="font-mono text-base font-black text-emerald-300 tabular-nums">
              {freeSpaces.length}
            </div>
            <div className="text-[10px] font-semibold leading-tight text-white/75">
              Wolne pola
            </div>
          </div>
          <div className="rounded-lg border border-emerald-400/20 bg-white/5 px-1.5 py-2">
            <div className="font-mono text-base font-black text-white tabular-nums">
              {housesLeft}
            </div>
            <div className="text-[10px] font-semibold leading-tight text-white/75">
              Domki (/{BANK_TOTAL_HOUSES})
            </div>
          </div>
          <div className="rounded-lg border border-red-400/25 bg-red-950/35 px-1.5 py-2">
            <div className="font-mono text-base font-black text-red-300 tabular-nums">
              {hotelsLeft}
            </div>
            <div className="text-[10px] font-semibold leading-tight text-white/75">
              Hotele (/{BANK_TOTAL_HOTELS})
            </div>
          </div>
        </div>

        {/* Decks remaining */}
        <div className="mt-2.5 grid grid-cols-2 gap-1.5">
          <div
            className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-white shadow"
            style={{ backgroundColor: `${map.theme.chanceBg}cc` }}
          >
            <span className="truncate text-[10px] font-bold uppercase">❓ {map.chanceLabel}</span>
            <span className="font-mono text-xs font-black tabular-nums">
              {room.chanceDeckCount}/16
            </span>
          </div>
          <div
            className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-white shadow"
            style={{ backgroundColor: `${map.theme.chestBg}cc` }}
          >
            <span className="truncate text-[10px] font-bold uppercase">💰 {map.chestLabel}</span>
            <span className="font-mono text-xs font-black tabular-nums">
              {room.chestDeckCount}/16
            </span>
          </div>
        </div>

        <div className="mt-2.5 space-y-1 text-[11px] text-white/80">
          <div className="flex items-center justify-between rounded bg-white/5 px-2 py-1">
            <span>Zastawione (hipoteka):</span>
            <strong className="font-mono text-amber-300">{mortgagedCount}</strong>
          </div>
          <div className="flex items-center justify-between rounded bg-white/5 px-2 py-1">
            <span>Karty „Wyjście” w talii:</span>
            <strong className="font-mono text-sky-300">{goojfInDecks}/2</strong>
          </div>
          {goojfHolders.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {goojfHolders.map((h) => (
                <span
                  key={h.id}
                  className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-sky-200"
                >
                  🎫 {h.emoji} {h.name} (×{h.count})
                </span>
              ))}
            </div>
          )}
        </div>
      </AccordionSection>

      {/* 2. WIĘZIENIE */}
      <AccordionSection
        title="Więzienie i dublety"
        icon={<Lock className="h-4 w-4" />}
        accent="#f87171"
        open={openSections.jail}
        onToggle={() => toggle('jail')}
        badge={
          jailedPlayers.length > 0 ? (
            <span className="animate-pulse rounded-full bg-red-500/80 px-2 py-0.5 text-[10px] font-bold text-white">
              {jailedPlayers.length} w pace
            </span>
          ) : (
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white/65">
              puste
            </span>
          )
        }
      >
        {jailedPlayers.length > 0 ? (
          <div className="mb-2 space-y-1">
            {jailedPlayers.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-lg border border-red-400/35 bg-red-950/45 px-2.5 py-1.5 text-[11px]"
              >
                <span className="flex items-center gap-1.5 font-bold text-red-100">
                  <span>{p.tokenEmoji}</span>
                  <span>{p.name}</span>
                </span>
                <span className="font-mono text-red-300">próba {p.jailTurns + 1}/3</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="mb-2 rounded-lg bg-white/5 px-2.5 py-1.5 text-[11px] text-white/70">
            Aktualnie nikt nie siedzi za kratkami.
          </div>
        )}

        <ul className="space-y-1 text-[11px] leading-snug text-white/85">
          <li>
            • <strong className="text-red-300">Jak trafiasz:</strong> pole „Idź do więzienia”,
            karta albo <strong>3 dublety z rzędu</strong> (bez +200 za START!).
          </li>
          <li>
            • <strong className="text-amber-300">Kaucja:</strong> zapłać{' '}
            <strong>{formatMoney(map.bailAmount, map.currency)}</strong> przed rzutem i idź dalej.
          </li>
          <li>
            • <strong className="text-sky-300">Karta Wyjścia:</strong> darmowe zwolnienie w swojej
            turze.
          </li>
          <li>
            • <strong className="text-emerald-300">1 dublet = WYJŚCIE!</strong> Wystarczy wyrzucić{' '}
            <strong>jeden dublet</strong> (do 3 prób). Po 3. nieudanej płacisz przymusowo{' '}
            {formatMoney(map.bailAmount, map.currency)} i ruszasz.
          </li>
          <li className="text-white/65">
            • W więzieniu nadal pobierasz czynsz i możesz handlować oraz budować!
          </li>
        </ul>
      </AccordionSection>

      {/* 3. MAPA WOLNYCH NIERUCHOMOŚCI */}
      <AccordionSection
        title="Lista pól i właściciele"
        icon={<Building2 className="h-4 w-4" />}
        accent="#fbbf24"
        open={openSections.deeds}
        onToggle={() => toggle('deeds')}
        badge={
          <span className="font-mono text-[10px] font-bold text-amber-300">
            {freeSpaces.length} wol.
          </span>
        }
      >
        <div className="max-h-[280px] space-y-2 overflow-y-auto pr-1">
          {GROUP_ORDER.map((group) => {
            const gc = MONOPOLY_GROUP_COLORS[group];
            const idxs = MONOPOLY_GROUP_INDICES[group];
            const freeInGroup = idxs.filter((i) => !room.properties[i]?.ownerId).length;
            return (
              <div key={group} className="space-y-0.5">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase">
                  <span className="flex items-center gap-1.5" style={{ color: '#fff' }}>
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-sm border border-white/40"
                      style={{ backgroundColor: gc.hex }}
                    />
                    {gc.label}
                  </span>
                  <span className={freeInGroup > 0 ? 'text-emerald-300' : 'text-white/45'}>
                    {freeInGroup > 0 ? `${freeInGroup} wol.` : 'zajęte'}
                  </span>
                </div>
                {idxs.map((idx) => {
                  const sp = map.spaces[idx];
                  const pr = room.properties[idx];
                  const owner = pr?.ownerId ? playersById[pr.ownerId] : null;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onSelectSpace(idx)}
                      className="flex w-full items-center justify-between gap-1 rounded px-1.5 py-0.5 text-left text-[11px] transition-colors hover:bg-white/10"
                    >
                      <span className="truncate text-white/90">{sp.name}</span>
                      {owner ? (
                        <span
                          className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-bold text-black"
                          style={{ backgroundColor: owner.color }}
                        >
                          {owner.tokenEmoji}
                          {pr.houses === 5 ? 'H' : pr.houses > 0 ? `${pr.houses}d` : ''}
                          {pr.mortgaged ? 'HIP' : ''}
                        </span>
                      ) : (
                        <span className="shrink-0 font-mono text-[10px] font-bold text-emerald-300">
                          {sp.price} {map.currency}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}

          {/* Railroads */}
          <div className="space-y-0.5 border-t border-white/10 pt-1.5">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-200">
              <span>🚂 {map.railroadLabel} (25/50/100/200)</span>
              <span className="text-emerald-300">
                {MONOPOLY_RAILROAD_INDICES.filter((i) => !room.properties[i]?.ownerId).length} wol.
              </span>
            </div>
            {MONOPOLY_RAILROAD_INDICES.map((idx) => {
              const sp = map.spaces[idx];
              const pr = room.properties[idx];
              const owner = pr?.ownerId ? playersById[pr.ownerId] : null;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSelectSpace(idx)}
                  className="flex w-full items-center justify-between gap-1 rounded px-1.5 py-0.5 text-left text-[11px] hover:bg-white/10"
                >
                  <span className="truncate text-white/90">{sp.name}</span>
                  {owner ? (
                    <span
                      className="rounded px-1.5 py-0.5 text-[9px] font-bold text-black"
                      style={{ backgroundColor: owner.color }}
                    >
                      {owner.tokenEmoji}
                    </span>
                  ) : (
                    <span className="font-mono text-[10px] font-bold text-emerald-300">
                      {sp.price} {map.currency}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Utilities */}
          <div className="space-y-0.5 border-t border-white/10 pt-1.5">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase text-sky-200">
              <span>⚡ {map.utilityLabel} (4× / 10× kostka)</span>
              <span className="text-emerald-300">
                {MONOPOLY_UTILITY_INDICES.filter((i) => !room.properties[i]?.ownerId).length} wol.
              </span>
            </div>
            {MONOPOLY_UTILITY_INDICES.map((idx) => {
              const sp = map.spaces[idx];
              const pr = room.properties[idx];
              const owner = pr?.ownerId ? playersById[pr.ownerId] : null;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSelectSpace(idx)}
                  className="flex w-full items-center justify-between gap-1 rounded px-1.5 py-0.5 text-left text-[11px] hover:bg-white/10"
                >
                  <span className="truncate text-white/90">{sp.name}</span>
                  {owner ? (
                    <span
                      className="rounded px-1.5 py-0.5 text-[9px] font-bold text-black"
                      style={{ backgroundColor: owner.color }}
                    >
                      {owner.tokenEmoji}
                    </span>
                  ) : (
                    <span className="font-mono text-[10px] font-bold text-emerald-300">
                      {sp.price} {map.currency}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </AccordionSection>

      {/* 4. CZYNSZE I ZASADY SPECJALNE */}
      <AccordionSection
        title="Czynsze i stawki"
        icon={<Coins className="h-4 w-4" />}
        accent="#38bdf8"
        open={openSections.rules}
        onToggle={() => toggle('rules')}
      >
        <div className="space-y-1 text-[11px] text-white/85">
          <div className="flex justify-between border-b border-white/10 pb-1">
            <span>Premia za START</span>
            <strong className="font-mono text-emerald-300">+{formatMoney(map.goBonus, map.currency)}</strong>
          </div>
          <div className="flex justify-between border-b border-white/10 pb-1">
            <span>Pełny kolor (0 domków)</span>
            <strong className="text-amber-300">2× czynsz bazowy</strong>
          </div>
          <div className="flex justify-between border-b border-white/10 pb-1">
            <span>{map.railroadLabel} (1/2/3/4)</span>
            <strong className="font-mono">25/50/100/200</strong>
          </div>
          <div className="flex justify-between border-b border-white/10 pb-1">
            <span>{map.utilityLabel} (1/2)</span>
            <strong className="font-mono">4× / 10× rzut</strong>
          </div>
          <div className="flex justify-between border-b border-white/10 pb-1">
            <span>Podatki na planszy</span>
            <strong className="font-mono text-red-300">200 / 100</strong>
          </div>
          <div className="flex justify-between border-b border-white/10 pb-1">
            <span>Hipoteka / wykup</span>
            <strong className="font-mono">50% / +10%</strong>
          </div>
          <div className="flex justify-between border-b border-white/10 pb-1">
            <span>Sprzedaż domków</span>
            <strong className="font-mono">50% ceny</strong>
          </div>
          <div className="flex justify-between">
            <span>Licytacja (min. przebicie)</span>
            <strong className="font-mono">+{formatMoney(10, map.currency)}</strong>
          </div>
        </div>
      </AccordionSection>

      {/* 5. SKRÓT DLA DEBILI */}
      <AccordionSection
        title="Szybki skrót (prosto)"
        icon={<Lightbulb className="h-4 w-4" />}
        accent="#fde047"
        open={openSections.simple}
        onToggle={() => toggle('simple')}
      >
        <ol className="space-y-1 text-[11px] leading-snug text-white/85">
          <li>1. Rzuć kostkami i przejdź. Mijasz START = <strong>+200</strong>.</li>
          <li>2. Wolne pole? <strong>Kup</strong> albo oddaj na <strong>licytację</strong>.</li>
          <li>3. Masz cały kolor? <strong>Stawiaj domki równo</strong> (max 4 → hotel).</li>
          <li>4. Brakuje kasy na czynsz? Najpierw sprzedaj domki albo zastaw pola.</li>
          <li>5. Ostatni, kto nie zbankrutował, wygrywa!</li>
        </ol>
      </AccordionSection>

      {/* Quick Buttons */}
      <div className="grid grid-cols-2 gap-1.5 pt-0.5">
        <button
          type="button"
          onClick={() => onOpenRules('simple')}
          className="inline-flex items-center justify-center gap-1 rounded-lg border border-amber-400/35 bg-amber-950/60 px-2 py-2 text-[11px] font-bold text-amber-200 hover:bg-amber-900/60"
        >
          <Lightbulb className="h-3.5 w-3.5" />
          Dla debili
        </button>
        <button
          type="button"
          onClick={() => onOpenRules('full')}
          className="inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-400/35 bg-emerald-950/60 px-2 py-2 text-[11px] font-bold text-emerald-200 hover:bg-emerald-900/60"
        >
          <BookOpen className="h-3.5 w-3.5" />
          Instrukcja
        </button>
      </div>
    </div>
  );
};
