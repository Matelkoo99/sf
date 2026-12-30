import React, { useState } from 'react';
import { ArrowRight, BookOpen, Lightbulb, RefreshCw, Users } from 'lucide-react';
import { RoomSummary } from '../../shared/gameTypes';
import { CatanRoomSummary } from '../../shared/catanTypes';
import { TtrRoomSummary } from '../../shared/ttrTypes';
import { EkRoomSummary } from '../../shared/ekTypes';
import { SplendorRoomSummary } from '../../shared/splendorTypes';
import { CitadelsRoomSummary } from '../../shared/citadelsTypes';
import { SheriffRoomSummary } from '../../shared/sheriffTypes';
import { KeyflowerRoomSummary } from '../../shared/keyflowerTypes';
import { MONOPOLY_MAPS, MonopolyRoomSummary } from '../../shared/monopolyTypes';
import { PokerRoomSummary, formatChipsShort } from '../../shared/pokerTypes';
import { POKER_ASSETS } from './poker/pokerAssets';
import { PWAInstallButton } from './PWAInstallButton';

export type HubGameId =
  | 'superfarmer'
  | 'catan'
  | 'ttr'
  | 'ek'
  | 'splendor'
  | 'citadels'
  | 'sheriff'
  | 'keyflower'
  | 'monopoly'
  | 'poker';

interface GameHubViewProps {
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  superfarmerRooms: RoomSummary[];
  catanRooms: CatanRoomSummary[];
  ttrRooms: TtrRoomSummary[];
  ekRooms: EkRoomSummary[];
  splendorRooms: SplendorRoomSummary[];
  citadelsRooms: CitadelsRoomSummary[];
  sheriffRooms: SheriffRoomSummary[];
  keyflowerRooms: KeyflowerRoomSummary[];
  monopolyRooms: MonopolyRoomSummary[];
  pokerRooms: PokerRoomSummary[];
  onRefreshRooms: () => void;
  onSelectGame: (game: HubGameId) => void;
  onOpenRules: (game: HubGameId, mode?: 'simple' | 'full') => void;
  onQuickSuperfarmer: () => Promise<void>;
  onQuickCatan: () => Promise<void>;
  onQuickTtr: () => Promise<void>;
  onQuickEk: () => Promise<void>;
  onQuickSplendor: () => Promise<void>;
  onQuickCitadels: () => Promise<void>;
  onQuickSheriff: () => Promise<void>;
  onQuickKeyflower: () => Promise<void>;
  onQuickMonopoly: () => Promise<void>;
  onQuickPoker: () => Promise<void>;
  onJoinCode: (code: string) => void;
  error: string | null;
  busy: boolean;
}

export const GameHubView: React.FC<GameHubViewProps> = ({
  playerName,
  onPlayerNameChange,
  superfarmerRooms,
  catanRooms,
  ttrRooms,
  ekRooms,
  splendorRooms,
  citadelsRooms,
  sheriffRooms,
  keyflowerRooms,
  monopolyRooms,
  pokerRooms,
  onRefreshRooms,
  onSelectGame,
  onOpenRules,
  onQuickSuperfarmer,
  onQuickCatan,
  onQuickTtr,
  onQuickEk,
  onQuickSplendor,
  onQuickCitadels,
  onQuickSheriff,
  onQuickKeyflower,
  onQuickMonopoly,
  onQuickPoker,
  onJoinCode,
  error,
  busy,
}) => {
  const [code, setCode] = useState('');

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (cleaned.length >= 3) onJoinCode(cleaned);
  };

  const totalOpen =
    superfarmerRooms.length +
    catanRooms.length +
    ttrRooms.length +
    ekRooms.length +
    splendorRooms.length +
    citadelsRooms.length +
    sheriffRooms.length +
    keyflowerRooms.length +
    monopolyRooms.length +
    pokerRooms.length;

  return (
    <div className="min-h-screen bg-[#112422] text-[#f4efe4]">
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-8 border-b border-[#e5d8bc]/12 px-6 py-4">
        <span className="font-display text-xl font-bold tracking-tight text-[#fbf6ea] whitespace-nowrap shrink-0">
          Planszówki Online
        </span>

        <nav className="hidden items-center gap-4 text-xs font-medium text-[#d9ceb8] xl:flex">
          <a href="#gry" className="transition-colors hover:text-white whitespace-nowrap shrink-0">
            Wybór gry
          </a>
          <a href="#pokoje" className="transition-colors hover:text-white whitespace-nowrap shrink-0">
            Stoły
          </a>
          <button type="button" onClick={() => onSelectGame('superfarmer')} className="hover:text-white whitespace-nowrap shrink-0">
            Superfarmer
          </button>
          <button type="button" onClick={() => onSelectGame('catan')} className="hover:text-white whitespace-nowrap shrink-0">
            Catan
          </button>
          <button type="button" onClick={() => onSelectGame('ttr')} className="hover:text-white whitespace-nowrap shrink-0">
            Europa
          </button>
          <button type="button" onClick={() => onSelectGame('ek')} className="hover:text-white whitespace-nowrap shrink-0">
            Kotki
          </button>
          <button type="button" onClick={() => onSelectGame('splendor')} className="hover:text-white whitespace-nowrap shrink-0">
            Splendor
          </button>
          <button type="button" onClick={() => onSelectGame('citadels')} className="hover:text-white whitespace-nowrap shrink-0">
            Cytadela
          </button>
          <button type="button" onClick={() => onSelectGame('sheriff')} className="hover:text-white whitespace-nowrap shrink-0">
            Szeryf
          </button>
          <button type="button" onClick={() => onSelectGame('keyflower')} className="hover:text-white whitespace-nowrap shrink-0">
            Keyflower
          </button>
          <button type="button" onClick={() => onSelectGame('monopoly')} className="hover:text-emerald-300 whitespace-nowrap shrink-0">
            Monopoly
          </button>
          <button type="button" onClick={() => onSelectGame('poker')} className="hover:text-amber-300 whitespace-nowrap shrink-0">
            Poker
          </button>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <PWAInstallButton />
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
        {/* Heading + Player Identity & Join-by-Code Bar */}
        <section className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-[#e8b861]">
              Gry planszowe online · na żywo ze znajomymi lub z botami
            </p>
            <h1
              className="mt-2 font-display text-4xl font-bold leading-[1.08] text-[#fcf7ec] sm:text-5xl"
              style={{ textWrap: 'balance' }}
            >
              Wybierz grę i usiądź przy stole
            </h1>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[#cfc6b4]">
              Dziesięć pełnych gier planszowych, karcianych i kasynowych z autentycznymi zasadami,
              inteligentnymi botami oraz pokojami na kod zaproszenia.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:w-[470px]">
            <div>
              <label
                htmlFor="hub-player-name"
                className="mb-1 block text-xs font-semibold text-[#e6d9bf]"
              >
                Twoja nazwa przy stole
              </label>
              <input
                id="hub-player-name"
                type="text"
                maxLength={22}
                value={playerName}
                onChange={(e) => onPlayerNameChange(e.target.value)}
                placeholder="np. Janek"
                className="w-full rounded-lg border border-[#b99b6c]/35 bg-[#0b1918] px-3.5 py-2.5 text-sm font-medium text-[#fcf7ec] placeholder-[#8e887a] outline-none transition-colors focus:border-[#d4922a]"
              />
            </div>

            <form onSubmit={handleJoinSubmit}>
              <label
                htmlFor="hub-join-code"
                className="mb-1 block text-xs font-semibold text-[#e6d9bf]"
              >
                Masz kod pokoju?
              </label>
              <div className="flex gap-2">
                <input
                  id="hub-join-code"
                  type="text"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="KOD"
                  className="min-w-0 flex-1 rounded-lg border border-[#b99b6c]/35 bg-[#0b1918] px-3 py-2.5 font-mono text-sm font-semibold uppercase tracking-widest text-[#fcf7ec] placeholder-[#78756c] outline-none focus:border-[#d4922a]"
                />
                <button
                  type="submit"
                  disabled={busy || code.trim().length < 3}
                  className="rounded-lg bg-[#d4922a] px-3.5 py-2.5 text-sm font-semibold text-[#1d1307] transition-colors hover:bg-[#e5a238] disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  Wejdź
                </button>
              </div>
            </form>
          </div>
        </section>

        {error && (
          <div className="mt-4 rounded-lg border border-[#dc6a58]/50 bg-[#5e1f17]/80 px-4 py-2.5 text-sm text-[#fde8e3]">
            {error}
          </div>
        )}

        {/* Nine Game Cards (3x3 Grid) */}
        <section id="gry" className="mt-9 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* Card 1: Superfarmer */}
          <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#e3d2b0]/18 bg-[#143025] shadow-2xl transition-transform duration-200 hover:-translate-y-0.5">
            <button
              type="button"
              onClick={() => onSelectGame('superfarmer')}
              className="relative aspect-[16/9] w-full overflow-hidden bg-[#193b2c] text-left"
            >
              <img
                src="/src/assets/images/lobby_hero_farm_1798415090967.jpg"
                alt="Plansza gry Superfarmer z figurkami zwierząt i kostkami K12"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#143025] via-black/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <p className="text-xs font-medium tracking-wide text-[#f0c775]">
                  2–8 graczy · Kostki K12 3D · Borsuk · Rancho
                </p>
                <h2 className="mt-1 font-display text-3xl font-bold text-[#fcf7ec]">
                  Superfarmer
                </h2>
              </div>
            </button>

            <div className="flex flex-1 flex-col justify-between p-6 pt-3">
              <p className="text-sm leading-relaxed text-[#d2c7b4]">
                Rozmnażaj króliki, owce, świnie, krowy i konie rzucając dwiema kostkami
                dwunastościennymi. Chroń stado psami przed lisem i wilkiem, wymieniaj się z
                bankiem lub graczami i zbierz wszystkie 5 gatunków jako pierwszy.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onSelectGame('superfarmer')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#d4922a] px-4 py-2.5 text-sm font-semibold text-[#1d1307] transition-colors hover:bg-[#e5a238]"
                >
                  <span>Otwórz lobby</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onQuickSuperfarmer()}
                  className="rounded-lg border border-[#e3d2b0]/30 bg-[#1a4030] px-4 py-2.5 text-sm font-semibold text-[#f4efe4] transition-colors hover:border-[#d4922a]/70 disabled:opacity-60"
                >
                  Szybka gra z botami
                </button>
                <button
                  type="button"
                  onClick={() => onOpenRules('superfarmer', 'full')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#e3d2b0]/25 bg-[#10261d] px-3.5 py-2.5 text-sm font-semibold text-[#f0c775] transition-colors hover:border-[#e8b861]/70 hover:text-[#fde6a8]"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>Instrukcja</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenRules('superfarmer', 'simple')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#e8b861]/35 bg-[#2a2210] px-3.5 py-2.5 text-sm font-semibold text-[#fde08d] transition-colors hover:border-[#fde08d]/75 hover:bg-[#382d14]"
                >
                  <Lightbulb className="h-4 w-4" />
                  <span>Dla debili</span>
                </button>
              </div>
            </div>
          </article>

          {/* Card 2: Settlers of Catan */}
          <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#d6c9ab]/18 bg-[#162a3d] shadow-2xl transition-transform duration-200 hover:-translate-y-0.5">
            <button
              type="button"
              onClick={() => onSelectGame('catan')}
              className="relative aspect-[16/9] w-full overflow-hidden bg-[#1b344d] text-left"
            >
              <img
                src="/src/assets/images/catan_hero_island_1798418279230.jpg"
                alt="Heksagonalna wyspa Osadników z Catanu z portami, drogami i osadami"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#162a3d] via-black/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <p className="text-xs font-medium tracking-wide text-[#f0c775]">
                  2–6 graczy · Wyspa heksagonalna · Handel · Karty rozwoju
                </p>
                <h2 className="mt-1 font-display text-3xl font-bold text-[#fcf7ec]">
                  Osadnicy z Catanu
                </h2>
              </div>
            </button>

            <div className="flex flex-1 flex-col justify-between p-6 pt-3">
              <p className="text-sm leading-relaxed text-[#cbd4de]">
                Zakładaj osady, buduj drogi i miasta na heksagonalnej wyspie, korzystaj z
                portów 3:1 i 2:1, handluj surowcami z innymi graczami, zagrywaj karty rozwoju
                oraz walcz o Najdłuższą Drogę i Największą Armię.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onSelectGame('catan')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#d4922a] px-4 py-2.5 text-sm font-semibold text-[#1d1307] transition-colors hover:bg-[#e5a238]"
                >
                  <span>Otwórz lobby</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onQuickCatan()}
                  className="rounded-lg border border-[#d6c9ab]/30 bg-[#1e3a54] px-4 py-2.5 text-sm font-semibold text-[#f4efe4] transition-colors hover:border-[#d4922a]/70 disabled:opacity-60"
                >
                  Szybka gra z botami
                </button>
                <button
                  type="button"
                  onClick={() => onOpenRules('catan', 'full')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#d6c9ab]/25 bg-[#10202f] px-3.5 py-2.5 text-sm font-semibold text-[#f0c775] transition-colors hover:border-[#e8b861]/70 hover:text-[#fde6a8]"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>Instrukcja</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenRules('catan', 'simple')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#e8b861]/35 bg-[#2a2210] px-3.5 py-2.5 text-sm font-semibold text-[#fde08d] transition-colors hover:border-[#fde08d]/75 hover:bg-[#382d14]"
                >
                  <Lightbulb className="h-4 w-4" />
                  <span>Dla debili</span>
                </button>
              </div>
            </div>
          </article>
          {/* Card 3: Ticket to Ride Europe */}
          <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#e5cbb3]/18 bg-[#2b1820] shadow-2xl transition-transform duration-200 hover:-translate-y-0.5">
            <button
              type="button"
              onClick={() => onSelectGame('ttr')}
              className="relative aspect-[16/9] w-full overflow-hidden bg-[#3b1f29] text-left"
            >
              <img
                src="/src/assets/images/ttr_europe_hero_map_1798461036339.jpg"
                alt="Mapa kolejowa Europy gry Wsiąść do Pociągu: Europa"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#2b1820] via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <p className="text-xs font-medium tracking-wide text-[#f0c775]">
                  2–5 graczy · Tunele · Promy · Dworce
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#fcf7ec] xl:text-3xl">
                  Wsiąść do Pociągu: Europa
                </h2>
              </div>
            </button>

            <div className="flex flex-1 flex-col justify-between p-6 pt-3">
              <p className="text-sm leading-relaxed text-[#d9c7cc]">
                Zbieraj karty wagonów, buduj europejskie połączenia kolejowe, pokonuj tunele i
                promy, stawiaj dworce w miastach, realizuj bilety tras i walcz o Europejski
                Ekspres.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onSelectGame('ttr')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#d4922a] px-4 py-2.5 text-sm font-semibold text-[#1d1307] transition-colors hover:bg-[#e5a238]"
                >
                  <span>Otwórz lobby</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onQuickTtr()}
                  className="rounded-lg border border-[#e5cbb3]/30 bg-[#3d212b] px-4 py-2.5 text-sm font-semibold text-[#f4efe4] transition-colors hover:border-[#d4922a]/70 disabled:opacity-60"
                >
                  Szybka gra z botami
                </button>
                <button
                  type="button"
                  onClick={() => onOpenRules('ttr', 'full')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5cbb3]/25 bg-[#201016] px-3.5 py-2.5 text-sm font-semibold text-[#f0c775] transition-colors hover:border-[#e8b861]/70 hover:text-[#fde6a8]"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>Instrukcja</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenRules('ttr', 'simple')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#e8b861]/35 bg-[#332211] px-3.5 py-2.5 text-sm font-semibold text-[#fde08d] transition-colors hover:border-[#fde08d]/75 hover:bg-[#442d16]"
                >
                  <Lightbulb className="h-4 w-4" />
                  <span>Dla debili</span>
                </button>
              </div>
            </div>
          </article>

          {/* Card 4: Exploding Kittens */}
          <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#e5a888]/20 bg-[#231317] shadow-2xl transition-transform duration-200 hover:-translate-y-0.5">
            <button
              type="button"
              onClick={() => onSelectGame('ek')}
              className="relative aspect-[16/9] w-full overflow-hidden bg-[#2e171c] text-left"
            >
              <img
                src="/src/assets/images/ek_hero_kittens_1798462616871.jpg"
                alt="Wybuchające Kotki — karciana rosyjska ruletka z kotami"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#231317] via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <p className="text-xs font-medium tracking-wide text-[#f9c97a]">
                  2–5 graczy · 56 kart · Kontra „Nie, nie, nie!” · Kociaki &amp; Rozbrojenie
                </p>
                <h2 className="mt-1 font-display text-3xl font-bold text-[#fcf7ec]">
                  Wybuchające Kotki
                </h2>
              </div>
            </button>

            <div className="flex flex-1 flex-col justify-between p-6 pt-3">
              <p className="text-sm leading-relaxed text-[#dbc9c2]">
                Rosyjska ruletka w kocim wydaniu! Dobieraj karty, podglądaj przyszłość, tasuj
                talię, zagrywaj pary i trójki kotów, kontruj rywali kartą „Nie, nie, nie!” i
                zachowaj Rozbrojenie na czarną godzinę.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onSelectGame('ek')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#e85d2a] px-4 py-2.5 text-sm font-semibold text-[#fff8f4] transition-colors hover:bg-[#f26b39]"
                >
                  <span>Otwórz lobby</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onQuickEk()}
                  className="rounded-lg border border-[#e5a888]/30 bg-[#351b21] px-4 py-2.5 text-sm font-semibold text-[#f4efe4] transition-colors hover:border-[#e85d2a]/70 disabled:opacity-60"
                >
                  Szybka gra z botami
                </button>
                <button
                  type="button"
                  onClick={() => onOpenRules('ek', 'full')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5a888]/25 bg-[#190c10] px-3.5 py-2.5 text-sm font-semibold text-[#f9c97a] transition-colors hover:border-[#e85d2a]/70 hover:text-[#fde6a8]"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>Instrukcja</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenRules('ek', 'simple')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#f5b041]/35 bg-[#2f1f10] px-3.5 py-2.5 text-sm font-semibold text-[#fde08d] transition-colors hover:border-[#fde08d]/75 hover:bg-[#3f2915]"
                >
                  <Lightbulb className="h-4 w-4" />
                  <span>Dla debili</span>
                </button>
              </div>
            </div>
          </article>

          {/* Card 5: Splendor */}
          <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#d4af63]/24 bg-[#181526] shadow-2xl transition-transform duration-200 hover:-translate-y-0.5">
            <button
              type="button"
              onClick={() => onSelectGame('splendor')}
              className="relative aspect-[16/9] w-full overflow-hidden bg-[#211b33] text-left"
            >
              <img
                src="/src/assets/images/splendor_hero_gems_1798474725992.jpg"
                alt="Splendor — renesansowy handel szlachetnymi kamieniami, kartami rozwoju i wizytami arystokratów"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#181526] via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <p className="text-xs font-medium tracking-wide text-[#f0c775]">
                  2–4 graczy · 90 kart rozwoju · 10 arystokratów · Żetony złota
                </p>
                <h2 className="mt-1 font-display text-3xl font-bold text-[#fcf7ec]">
                  Splendor
                </h2>
              </div>
            </button>

            <div className="flex flex-1 flex-col justify-between p-6 pt-3">
              <p className="text-sm leading-relaxed text-[#d4ccdc]">
                Zbieraj diamenty, szafiry, szmaragdy, rubiny, onyksy i złote jokery, rezerwuj karty
                z rynku lub ze stosu, buduj stałe zniżki i przyciągaj wizyty arystokratów, by
                osiągnąć 15 punktów prestiżu.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onSelectGame('splendor')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#d4af63] px-4 py-2.5 text-sm font-semibold text-[#181207] transition-colors hover:bg-[#e5c278]"
                >
                  <span>Otwórz lobby</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onQuickSplendor()}
                  className="rounded-lg border border-[#d4af63]/35 bg-[#251f38] px-4 py-2.5 text-sm font-semibold text-[#f4ede2] transition-colors hover:border-[#d4af63]/75 disabled:opacity-60"
                >
                  Szybka gra z botami
                </button>
                <button
                  type="button"
                  onClick={() => onOpenRules('splendor', 'full')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4af63]/28 bg-[#120f1c] px-3.5 py-2.5 text-sm font-semibold text-[#f0c775] transition-colors hover:border-[#e5c278]/75 hover:text-[#fde6a8]"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>Instrukcja</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenRules('splendor', 'simple')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#f5c451]/35 bg-[#2b2210] px-3.5 py-2.5 text-sm font-semibold text-[#fde08d] transition-colors hover:border-[#fde08d]/75 hover:bg-[#3a2e14]"
                >
                  <Lightbulb className="h-4 w-4" />
                  <span>Dla debili</span>
                </button>
              </div>
            </div>
          </article>

          {/* Card 6: Cytadela (Citadels) */}
          <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#e5b349]/24 bg-[#20131e] shadow-2xl transition-transform duration-200 hover:-translate-y-0.5">
            <button
              type="button"
              onClick={() => onSelectGame('citadels')}
              className="relative aspect-[16/9] w-full overflow-hidden bg-[#2b1829] text-left"
            >
              <img
                src="/src/assets/images/citadels_hero_city_1798538462221.jpg"
                alt="Cytadela — tajny wybór postaci, dworskie intrygi i budowa średniowiecznego miasta"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#20131e] via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <p className="text-xs font-medium tracking-wide text-[#f0c365]">
                  2–7 graczy · 8 tajnych postaci · 65 dzielnic · Intrygi i blef
                </p>
                <h2 className="mt-1 font-display text-3xl font-bold text-[#fcf6ec]">
                  Cytadela
                </h2>
              </div>
            </button>

            <div className="flex flex-1 flex-col justify-between p-6 pt-3">
              <p className="text-sm leading-relaxed text-[#dfd1cb]">
                Co rundę potajemnie wybieraj Zabójcę, Złodzieja, Magika, Króla, Biskupa, Kupca,
                Architekta lub Kondotiera. Chroń swoje złoto, przechytrzaj rywali i wybuduj
                najwspanialsze miasto z 8 dzielnic!
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onSelectGame('citadels')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#d9a43c] px-4 py-2.5 text-sm font-semibold text-[#1a1106] transition-colors hover:bg-[#e8b44e]"
                >
                  <span>Otwórz lobby</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onQuickCitadels()}
                  className="rounded-lg border border-[#e5b349]/30 bg-[#2d1a2a] px-4 py-2.5 text-sm font-semibold text-[#f5ece4] transition-colors hover:border-[#d9a43c] disabled:opacity-60"
                >
                  Szybka gra z botami
                </button>
                <button
                  type="button"
                  onClick={() => onOpenRules('citadels', 'full')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5b349]/25 bg-[#150d15] px-3.5 py-2.5 text-sm font-semibold text-[#f0c365] transition-colors hover:border-[#e5b349]/75 hover:text-[#fde6a8]"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>Instrukcja</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenRules('citadels', 'simple')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#f5c451]/35 bg-[#2e2012] px-3.5 py-2.5 text-sm font-semibold text-[#fde08d] transition-colors hover:border-[#fde08d]/75 hover:bg-[#3f2c18]"
                >
                  <Lightbulb className="h-4 w-4" />
                  <span>Dla debili</span>
                </button>
              </div>
            </div>
          </article>

          {/* Card 7: Szeryf z Nottingham */}
          <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#d9a43c]/24 bg-[#241810] shadow-2xl transition-transform duration-200 hover:-translate-y-0.5">
            <button
              type="button"
              onClick={() => onSelectGame('sheriff')}
              className="relative aspect-[16/9] w-full overflow-hidden bg-[#332216] text-left"
            >
              <img
                src="/src/assets/images/sheriff_hero_market_1798538437862.jpg"
                alt="Szeryf z Nottingham — blef, łapówki i przemycanie kontrabandy przez bramę miejską"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#241810] via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <p className="text-xs font-medium tracking-wide text-[#f0c365]">
                  3–6 graczy · 204 karty · Łapówki · Kontrabanda i bonusy
                </p>
                <h2 className="mt-1 font-display text-3xl font-bold text-[#fcf6ec]">
                  Szeryf z Nottingham
                </h2>
              </div>
            </button>

            <div className="flex flex-1 flex-col justify-between p-6 pt-3">
              <p className="text-sm leading-relaxed text-[#e2d2be]">
                Pakuj towary do worka, składaj deklaracje przed Szeryfem, oferuj łapówki i przemycaj
                cenny pieprz, miód, jedwab oraz kusze — albo jako Szeryf przyłapuj kłamców na
                gorącym uczynku!
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onSelectGame('sheriff')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#d9a43c] px-4 py-2.5 text-sm font-semibold text-[#1c1208] transition-colors hover:bg-[#e8b44e]"
                >
                  <span>Otwórz lobby</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onQuickSheriff()}
                  className="rounded-lg border border-[#d9a43c]/30 bg-[#322216] px-4 py-2.5 text-sm font-semibold text-[#f6ede0] transition-colors hover:border-[#d9a43c] disabled:opacity-60"
                >
                  Szybka gra z botami
                </button>
                <button
                  type="button"
                  onClick={() => onOpenRules('sheriff', 'full')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#d9a43c]/25 bg-[#17100a] px-3.5 py-2.5 text-sm font-semibold text-[#f0c365] transition-colors hover:border-[#d9a43c]/75 hover:text-[#fde6a8]"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>Instrukcja</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenRules('sheriff', 'simple')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#f5c451]/35 bg-[#332411] px-3.5 py-2.5 text-sm font-semibold text-[#fde08d] transition-colors hover:border-[#fde08d]/75 hover:bg-[#443017]"
                >
                  <Lightbulb className="h-4 w-4" />
                  <span>Dla debili</span>
                </button>
              </div>
            </div>
          </article>

          {/* Card 8: Keyflower */}
          <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#86efac]/22 bg-[#16231b] shadow-2xl transition-transform duration-200 hover:-translate-y-0.5">
            <button
              type="button"
              onClick={() => onSelectGame('keyflower')}
              className="relative aspect-[16/9] w-full overflow-hidden bg-[#1e3326] text-left"
            >
              <img
                src="/src/assets/images/keyflower_hero_village_1798538429882.jpg"
                alt="Keyflower — heksagonalna wioska, licytacje ludzikami i cztery pory roku"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#16231b] via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <p className="text-xs font-medium tracking-wide text-[#86efac]">
                  2–6 graczy · 4 pory roku · Licytacje kolorów · Ulepszenia
                </p>
                <h2 className="mt-1 font-display text-3xl font-bold text-[#f7fcf8]">
                  Keyflower
                </h2>
              </div>
            </button>

            <div className="flex flex-1 flex-col justify-between p-6 pt-3">
              <p className="text-sm leading-relaxed text-[#d4e3d8]">
                Licytuj sześciokątne kafle budynków przez Wiosnę, Lato, Jesień i Zimę. Wysyłaj
                kolorowe ludziki do pracy u siebie lub rywali, ulepszaj osadę surowcami i zdobądź
                najwięcej punktów z kafli zimowych!
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onSelectGame('keyflower')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#34d399] px-4 py-2.5 text-sm font-semibold text-[#052e16] transition-colors hover:bg-[#6ee7b7]"
                >
                  <span>Otwórz lobby</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onQuickKeyflower()}
                  className="rounded-lg border border-[#86efac]/30 bg-[#1e3326] px-4 py-2.5 text-sm font-semibold text-[#eef5ef] transition-colors hover:border-[#34d399] disabled:opacity-60"
                >
                  Szybka gra z botami
                </button>
                <button
                  type="button"
                  onClick={() => onOpenRules('keyflower', 'full')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#86efac]/25 bg-[#0f1813] px-3.5 py-2.5 text-sm font-semibold text-[#86efac] transition-colors hover:border-[#34d399]/75 hover:text-[#bbf7d0]"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>Instrukcja</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenRules('keyflower', 'simple')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#f5c451]/35 bg-[#2a2713] px-3.5 py-2.5 text-sm font-semibold text-[#fde08d] transition-colors hover:border-[#fde08d]/75 hover:bg-[#3a361a]"
                >
                  <Lightbulb className="h-4 w-4" />
                  <span>Dla debili</span>
                </button>
              </div>
            </div>
          </article>

          {/* Card 9: Monopoly */}
          <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#4ade80]/28 bg-[#12261e] shadow-2xl transition-transform duration-200 hover:-translate-y-0.5">
            <button
              type="button"
              onClick={() => onSelectGame('monopoly')}
              className="relative aspect-[16/9] w-full overflow-hidden bg-[#193529] text-left"
            >
              <img
                src="/src/assets/images/monopoly_hero_board_1798580405800.jpg"
                alt="Monopoly — Polska, Europa i Rick and Morty z domkami, hotelami i licytacjami"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#12261e] via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <p className="text-xs font-medium tracking-wide text-[#86efac]">
                  2–6 graczy · Polska · Europa · Rick &amp; Morty
                </p>
                <h2 className="mt-1 font-display text-3xl font-bold text-[#f7fcf8]">
                  Monopoly
                </h2>
              </div>
            </button>

            <div className="flex flex-1 flex-col justify-between p-6 pt-3">
              <p className="text-sm leading-relaxed text-[#d4e3d8]">
                Klasyczne zasady 1:1 z licytacjami, równą zabudową domków i hoteli, hipoteką oraz
                wymianami między graczami. Wybierz mapę Polska, Europa lub szalone multiwersum Rick
                and Morty!
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onSelectGame('monopoly')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#22c55e] px-4 py-2.5 text-sm font-semibold text-[#052e16] transition-colors hover:bg-[#4ade80]"
                >
                  <span>Otwórz lobby</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onQuickMonopoly()}
                  className="rounded-lg border border-[#86efac]/30 bg-[#193529] px-4 py-2.5 text-sm font-semibold text-[#eef5ef] transition-colors hover:border-[#4ade80] disabled:opacity-60"
                >
                  Szybka gra z botami
                </button>
                <button
                  type="button"
                  onClick={() => onOpenRules('monopoly', 'full')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#86efac]/25 bg-[#0e1b16] px-3.5 py-2.5 text-sm font-semibold text-[#86efac] transition-colors hover:border-[#4ade80]/75 hover:text-[#bbf7d0]"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>Instrukcja</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenRules('monopoly', 'simple')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#f5c451]/35 bg-[#2a2713] px-3.5 py-2.5 text-sm font-semibold text-[#fde08d] transition-colors hover:border-[#fde08d]/75 hover:bg-[#3a361a]"
                >
                  <Lightbulb className="h-4 w-4" />
                  <span>Dla debili</span>
                </button>
              </div>
            </div>
          </article>

          {/* Card 10: Poker VIP Casino */}
          <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#eab308]/32 bg-[#141f19] shadow-2xl transition-transform duration-200 hover:-translate-y-0.5 md:col-span-2 lg:col-span-3 lg:flex-row">
            <button
              type="button"
              onClick={() => onSelectGame('poker')}
              className="relative aspect-[16/9] w-full overflow-hidden bg-[#192820] text-left lg:aspect-auto lg:w-[46%]"
            >
              <img
                src={POKER_ASSETS.hero}
                alt="Poker VIP Casino — Texas Hold'em z krupierem Liamem, kartami 3D i animacjami żetonów"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#141f19] via-black/25 to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-black/20 lg:to-[#141f19]" />
              <div className="absolute inset-x-0 bottom-0 p-6 lg:hidden">
                <p className="text-xs font-medium tracking-wide text-amber-300">
                  2–8 graczy · Krupier VIP · Pule boczne · Karty 3D
                </p>
                <h2 className="mt-1 font-display text-3xl font-bold text-[#fcf7ec]">
                  Poker VIP
                </h2>
              </div>
            </button>

            <div className="flex flex-1 flex-col justify-center p-6 lg:p-8">
              <p className="hidden text-xs font-medium tracking-wide text-amber-300 lg:block">
                2–8 graczy · No-Limit Texas Hold&apos;em · Krupier na żywo · Animacje żetonów i kart 3D
              </p>
              <h2 className="mt-1 hidden font-display text-4xl font-bold text-[#fcf7ec] lg:block">
                Poker VIP Casino
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#d4e0d8]">
                Usiądź przy luksusowym owalnym stole w klimacie kasyna na żywo. Krupier Liam rozdaje
                karty z animacjami 3D, żetony lecą prosto do puli przy każdym zakładzie, a na
                showdown karty rywali widowiskowo się odkrywają!
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onSelectGame('poker')}
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-semibold text-[#1a1302] transition-colors hover:bg-amber-300"
                >
                  <span>Otwórz lobby</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onQuickPoker()}
                  className="rounded-lg border border-amber-300/35 bg-[#1b2e24] px-4 py-2.5 text-sm font-semibold text-[#f7f0df] transition-colors hover:border-amber-300 disabled:opacity-60"
                >
                  Szybka gra z botami
                </button>
                <button
                  type="button"
                  onClick={() => onOpenRules('poker', 'full')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/25 bg-[#0e1712] px-3.5 py-2.5 text-sm font-semibold text-amber-200 transition-colors hover:border-amber-300/75"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>Układy i zasady</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenRules('poker', 'simple')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#f5c451]/35 bg-[#2a2410] px-3.5 py-2.5 text-sm font-semibold text-[#fde08d] transition-colors hover:border-[#fde08d]/75 hover:bg-[#3a3215]"
                >
                  <Lightbulb className="h-4 w-4" />
                  <span>Dla debili</span>
                </button>
              </div>
            </div>
          </article>
        </section>

        {/* Combined Open Tables */}
        <section
          id="pokoje"
          className="mt-10 rounded-2xl border border-[#e3d2b0]/15 bg-[#0e1d1c]/80 p-6"
        >
          <div className="flex items-center justify-between gap-4 border-b border-[#e3d2b0]/12 pb-3">
            <div>
              <h2 className="font-display text-xl font-bold text-[#fcf7ec]">
                Otwarte stoły ({totalOpen})
              </h2>
              <p className="mt-0.5 text-xs text-[#bfb7a4]">
                Publiczne pokoje dla wszystkich 10 gier: Superfarmera, Catanu, Europy, Kotków, Splendoru, Cytadeli, Szeryfa z Nottingham, Keyflower, Monopoly oraz Pokera VIP.
              </p>
            </div>
            <button
              type="button"
              onClick={onRefreshRooms}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-[#e0d4bc] transition-colors hover:bg-white/8 hover:text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Odśwież
            </button>
          </div>

          {totalOpen === 0 ? (
            <p className="py-8 text-center text-sm text-[#aea799]">
              Nie ma teraz otwartych stołów. Wybierz grę powyżej, aby założyć pierwszy pokój.
            </p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {catanRooms.map((r) => (
                <div
                  key={r.code}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#8fb2d1]/20 bg-[#162a3d]/85 px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#fcf7ec]">
                      <span className="font-mono text-[#e8b861]">{r.code}</span>
                      <span className="text-[#7f93a8]">·</span>
                      <span className="truncate">Catan · {r.hostName}</span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-[#bac7d4] tabular-nums">
                      <Users className="h-3 w-3" />
                      <span>
                        {r.playerCount}/{r.maxPlayers} · {r.targetVP} PZ
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onJoinCode(r.code)}
                    className="rounded-lg bg-[#d4922a] px-3 py-1.5 text-xs font-semibold text-[#1d1307] hover:bg-[#e5a238] whitespace-nowrap shrink-0"
                  >
                    {r.status === 'lobby' && r.playerCount < r.maxPlayers ? 'Wejdź' : 'Obserwuj'}
                  </button>
                </div>
              ))}
              {superfarmerRooms.map((r) => (
                <div
                  key={r.code}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#86c29e]/20 bg-[#143025]/85 px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#fcf7ec]">
                      <span className="font-mono text-[#e8b861]">{r.code}</span>
                      <span className="text-[#7da38e]">·</span>
                      <span className="truncate">Superfarmer · {r.hostName}</span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-[#b8cec1] tabular-nums">
                      <Users className="h-3 w-3" />
                      <span>
                        {r.playerCount}/{r.maxPlayers} · {r.mode === 'rancho' ? 'Rancho' : 'Klasyk'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onJoinCode(r.code)}
                    className="rounded-lg bg-[#d4922a] px-3 py-1.5 text-xs font-semibold text-[#1d1307] hover:bg-[#e5a238] whitespace-nowrap shrink-0"
                  >
                    {r.status === 'lobby' && r.playerCount < r.maxPlayers ? 'Wejdź' : 'Obserwuj'}
                  </button>
                </div>
              ))}
              {ttrRooms.map((r) => (
                <div
                  key={r.code}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#e5cbb3]/20 bg-[#2b1820]/90 px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#fcf7ec]">
                      <span className="font-mono text-[#e8b861]">{r.code}</span>
                      <span className="text-[#997e85]">·</span>
                      <span className="truncate">Europa · {r.hostName}</span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-[#cfb9be] tabular-nums">
                      <Users className="h-3 w-3" />
                      <span>
                        {r.playerCount}/{r.maxPlayers} graczy
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onJoinCode(r.code)}
                    className="rounded-lg bg-[#d4922a] px-3 py-1.5 text-xs font-semibold text-[#1d1307] hover:bg-[#e5a238] whitespace-nowrap shrink-0"
                  >
                    {r.status === 'lobby' && r.playerCount < r.maxPlayers ? 'Wejdź' : 'Obserwuj'}
                  </button>
                </div>
              ))}
              {ekRooms.map((r) => (
                <div
                  key={r.code}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#e5a888]/20 bg-[#231317]/90 px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#fcf7ec]">
                      <span className="font-mono text-[#f9c97a]">{r.code}</span>
                      <span className="text-[#8e6d68]">·</span>
                      <span className="truncate">Kotki · {r.hostName}</span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-[#d6c2bb] tabular-nums">
                      <Users className="h-3 w-3" />
                      <span>
                        {r.playerCount}/{r.maxPlayers} graczy
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onJoinCode(r.code)}
                    className="rounded-lg bg-[#e85d2a] px-3 py-1.5 text-xs font-semibold text-[#fff8f4] hover:bg-[#f26b39] whitespace-nowrap shrink-0"
                  >
                    {r.status === 'lobby' && r.playerCount < r.maxPlayers ? 'Wejdź' : 'Obserwuj'}
                  </button>
                </div>
              ))}
              {splendorRooms.map((r) => (
                <div
                  key={r.code}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#d4af63]/24 bg-[#1a1628]/90 px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#fcf7ec]">
                      <span className="font-mono text-[#f0c775]">{r.code}</span>
                      <span className="text-[#887c96]">·</span>
                      <span className="truncate">Splendor · {r.hostName}</span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-[#cec4d8] tabular-nums">
                      <Users className="h-3 w-3" />
                      <span>
                        {r.playerCount}/{r.maxPlayers} · {r.targetPoints} pkt
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onJoinCode(r.code)}
                    className="rounded-lg bg-[#d4af63] px-3 py-1.5 text-xs font-semibold text-[#181207] hover:bg-[#e5c278] whitespace-nowrap shrink-0"
                  >
                    {r.status === 'lobby' && r.playerCount < r.maxPlayers ? 'Wejdź' : 'Obserwuj'}
                  </button>
                </div>
              ))}
              {citadelsRooms.map((r) => (
                <div
                  key={r.code}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#e5b349]/24 bg-[#20131e]/90 px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#fcf6ec]">
                      <span className="font-mono text-[#f0c365]">{r.code}</span>
                      <span className="text-[#8e6e84]">·</span>
                      <span className="truncate">Cytadela · {r.hostName}</span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-[#d6c2cc] tabular-nums">
                      <Users className="h-3 w-3" />
                      <span>
                        {r.playerCount}/{r.maxPlayers} · {r.targetDistricts} dzielnic
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onJoinCode(r.code)}
                    className="rounded-lg bg-[#d9a43c] px-3 py-1.5 text-xs font-semibold text-[#1a1106] hover:bg-[#e8b44e] whitespace-nowrap shrink-0"
                  >
                    {r.status === 'lobby' && r.playerCount < r.maxPlayers ? 'Wejdź' : 'Obserwuj'}
                  </button>
                </div>
              ))}
              {sheriffRooms.map((r) => (
                <div
                  key={r.code}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#d9a43c]/24 bg-[#241810]/90 px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#fcf6ec]">
                      <span className="font-mono text-[#f0c365]">{r.code}</span>
                      <span className="text-[#8a7056]">·</span>
                      <span className="truncate">Szeryf · {r.hostName}</span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-[#d6c2ab] tabular-nums">
                      <Users className="h-3 w-3" />
                      <span>
                        {r.playerCount}/{r.maxPlayers} · {r.roundsPerPlayer}×/os.
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onJoinCode(r.code)}
                    className="rounded-lg bg-[#d9a43c] px-3 py-1.5 text-xs font-semibold text-[#1c1208] hover:bg-[#e8b44e] whitespace-nowrap shrink-0"
                  >
                    {r.status === 'lobby' && r.playerCount < r.maxPlayers ? 'Wejdź' : 'Obserwuj'}
                  </button>
                </div>
              ))}
              {keyflowerRooms.map((r) => (
                <div
                  key={r.code}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#86efac]/22 bg-[#16231b]/90 px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#f7fcf8]">
                      <span className="font-mono text-[#86efac]">{r.code}</span>
                      <span className="text-[#698c76]">·</span>
                      <span className="truncate">Keyflower · {r.hostName}</span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-[#bdd1c2] tabular-nums">
                      <Users className="h-3 w-3" />
                      <span>
                        {r.playerCount}/{r.maxPlayers} osadników
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onJoinCode(r.code)}
                    className="rounded-lg bg-[#34d399] px-3 py-1.5 text-xs font-semibold text-[#052e16] hover:bg-[#6ee7b7] whitespace-nowrap shrink-0"
                  >
                    {r.status === 'lobby' && r.playerCount < r.maxPlayers ? 'Wejdź' : 'Obserwuj'}
                  </button>
                </div>
              ))}
              {monopolyRooms.map((r) => {
                const rm = MONOPOLY_MAPS[r.mapId];
                return (
                  <div
                    key={r.code}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#4ade80]/28 bg-[#12261e]/90 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-semibold text-[#f7fcf8]">
                        <span className="font-mono text-[#86efac]">{r.code}</span>
                        <span className="text-[#698c76]">·</span>
                        <span className="truncate">Monopoly ({rm.badge} {rm.name}) · {r.hostName}</span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-[#bdd1c2] tabular-nums">
                        <Users className="h-3 w-3" />
                        <span>
                          {r.playerCount}/{r.maxPlayers} graczy
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onJoinCode(r.code)}
                      className="rounded-lg bg-[#22c55e] px-3 py-1.5 text-xs font-semibold text-[#052e16] hover:bg-[#4ade80] whitespace-nowrap shrink-0"
                    >
                      {r.status === 'lobby' && r.playerCount < r.maxPlayers ? 'Wejdź' : 'Obserwuj'}
                    </button>
                  </div>
                );
              })}
              {pokerRooms.map((r) => (
                <div
                  key={r.code}
                  className="flex items-center justify-between gap-3 rounded-xl border border-amber-400/28 bg-[#141f19]/90 px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#f7fcf8]">
                      <span className="font-mono text-amber-300">{r.code}</span>
                      <span className="text-[#698c76]">·</span>
                      <span className="truncate">Poker VIP · {r.hostName}</span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-[#c7d4cd] tabular-nums">
                      <Users className="h-3 w-3" />
                      <span>
                        {r.playerCount}/{r.maxPlayers} · {r.smallBlind}/{r.smallBlind * 2} ·{' '}
                        {formatChipsShort(r.startingStack)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onJoinCode(r.code)}
                    className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-[#1a1302] hover:bg-amber-300 whitespace-nowrap shrink-0"
                  >
                    {r.status === 'lobby' && r.playerCount < r.maxPlayers ? 'Wejdź' : 'Obserwuj'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
