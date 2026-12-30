export type MonopolyMapId = 'polska' | 'europa' | 'rick_and_morty';

export type MonopolyColorGroup =
  | 'brown'
  | 'lightblue'
  | 'pink'
  | 'orange'
  | 'red'
  | 'yellow'
  | 'green'
  | 'darkblue';

export type MonopolySpaceKind =
  | 'go'
  | 'street'
  | 'railroad'
  | 'utility'
  | 'tax'
  | 'chance'
  | 'chest'
  | 'jail'
  | 'parking'
  | 'gotojail';

export interface MonopolySpaceDef {
  index: number;
  kind: MonopolySpaceKind;
  name: string;
  shortName: string;
  group?: MonopolyColorGroup;
  price?: number;
  /** [base, 1 house, 2 houses, 3 houses, 4 houses, hotel] */
  rent?: [number, number, number, number, number, number];
  houseCost?: number;
  mortgage?: number;
  taxAmount?: number;
  icon?: string;
}

export type MonopolyCardEffect =
  | { type: 'move'; target: number; passGo: boolean }
  | { type: 'moveBack'; steps: number }
  | { type: 'nearestRailroad'; doubleRent: boolean }
  | { type: 'nearestUtility'; mult: number }
  | { type: 'cash'; delta: number }
  | { type: 'goToJail' }
  | { type: 'getOutOfJail' }
  | { type: 'repairs'; perHouse: number; perHotel: number }
  | { type: 'payEachPlayer'; amount: number }
  | { type: 'collectFromEachPlayer'; amount: number };

export interface MonopolyCardDef {
  id: string;
  deck: 'chance' | 'chest';
  title: string;
  text: string;
  effect: MonopolyCardEffect;
}

export interface MonopolyMapDef {
  id: MonopolyMapId;
  name: string;
  badge: string;
  subtitle: string;
  currency: string;
  goBonus: number;
  bailAmount: number;
  startCashDefault: number;
  theme: {
    centerBg: string;
    centerBorder: string;
    boardBg: string;
    tileBg: string;
    tileText: string;
    accent: string;
    accentSoft: string;
    cornerBg: string;
    chanceBg: string;
    chestBg: string;
    logoTitle: string;
    logoSub: string;
  };
  chanceLabel: string;
  chestLabel: string;
  railroadLabel: string;
  utilityLabel: string;
  spaces: MonopolySpaceDef[];
  chanceCards: MonopolyCardDef[];
  chestCards: MonopolyCardDef[];
}

export const MONOPOLY_GROUP_COLORS: Record<
  MonopolyColorGroup,
  { hex: string; border: string; label: string; textOnHex: string }
> = {
  brown: { hex: '#8b4513', border: '#5c2d0c', label: 'Brązowe', textOnHex: '#fff' },
  lightblue: { hex: '#60b8ea', border: '#2e86b8', label: 'Błękitne', textOnHex: '#0b2030' },
  pink: { hex: '#d94f97', border: '#a32c6b', label: 'Różowe', textOnHex: '#fff' },
  orange: { hex: '#f28b20', border: '#b86209', label: 'Pomarańczowe', textOnHex: '#1f1000' },
  red: { hex: '#dc3535', border: '#9c1c1c', label: 'Czerwone', textOnHex: '#fff' },
  yellow: { hex: '#f2c922', border: '#b59208', label: 'Żółte', textOnHex: '#211900' },
  green: { hex: '#1f9d55', border: '#126937', label: 'Zielone', textOnHex: '#fff' },
  darkblue: { hex: '#1d4ed8', border: '#12318f', label: 'Granatowe', textOnHex: '#fff' },
};

export const MONOPOLY_GROUP_INDICES: Record<MonopolyColorGroup, number[]> = {
  brown: [1, 3],
  lightblue: [6, 8, 9],
  pink: [11, 13, 14],
  orange: [16, 18, 19],
  red: [21, 23, 24],
  yellow: [26, 27, 29],
  green: [31, 32, 34],
  darkblue: [37, 39],
};

export const MONOPOLY_RAILROAD_INDICES = [5, 15, 25, 35];
export const MONOPOLY_UTILITY_INDICES = [12, 28];

function makeClassicSpaces(
  names: Record<number, { name: string; short: string; icon?: string }>,
): MonopolySpaceDef[] {
  const specs: Array<Omit<MonopolySpaceDef, 'name' | 'shortName' | 'icon'>> = [
    { index: 0, kind: 'go' },
    { index: 1, kind: 'street', group: 'brown', price: 60, rent: [2, 10, 30, 90, 160, 250], houseCost: 50, mortgage: 30 },
    { index: 2, kind: 'chest' },
    { index: 3, kind: 'street', group: 'brown', price: 60, rent: [4, 20, 60, 180, 320, 450], houseCost: 50, mortgage: 30 },
    { index: 4, kind: 'tax', taxAmount: 200 },
    { index: 5, kind: 'railroad', price: 200, mortgage: 100 },
    { index: 6, kind: 'street', group: 'lightblue', price: 100, rent: [6, 30, 90, 270, 400, 550], houseCost: 50, mortgage: 50 },
    { index: 7, kind: 'chance' },
    { index: 8, kind: 'street', group: 'lightblue', price: 100, rent: [6, 30, 90, 270, 400, 550], houseCost: 50, mortgage: 50 },
    { index: 9, kind: 'street', group: 'lightblue', price: 120, rent: [8, 40, 100, 300, 450, 600], houseCost: 50, mortgage: 60 },
    { index: 10, kind: 'jail' },
    { index: 11, kind: 'street', group: 'pink', price: 140, rent: [10, 50, 150, 450, 625, 750], houseCost: 100, mortgage: 70 },
    { index: 12, kind: 'utility', price: 150, mortgage: 75 },
    { index: 13, kind: 'street', group: 'pink', price: 140, rent: [10, 50, 150, 450, 625, 750], houseCost: 100, mortgage: 70 },
    { index: 14, kind: 'street', group: 'pink', price: 160, rent: [12, 60, 180, 500, 700, 900], houseCost: 100, mortgage: 80 },
    { index: 15, kind: 'railroad', price: 200, mortgage: 100 },
    { index: 16, kind: 'street', group: 'orange', price: 180, rent: [14, 70, 200, 550, 750, 950], houseCost: 100, mortgage: 90 },
    { index: 17, kind: 'chest' },
    { index: 18, kind: 'street', group: 'orange', price: 180, rent: [14, 70, 200, 550, 750, 950], houseCost: 100, mortgage: 90 },
    { index: 19, kind: 'street', group: 'orange', price: 200, rent: [16, 80, 220, 600, 800, 1000], houseCost: 100, mortgage: 100 },
    { index: 20, kind: 'parking' },
    { index: 21, kind: 'street', group: 'red', price: 220, rent: [18, 90, 250, 700, 875, 1050], houseCost: 150, mortgage: 110 },
    { index: 22, kind: 'chance' },
    { index: 23, kind: 'street', group: 'red', price: 220, rent: [18, 90, 250, 700, 875, 1050], houseCost: 150, mortgage: 110 },
    { index: 24, kind: 'street', group: 'red', price: 240, rent: [20, 100, 300, 750, 925, 1100], houseCost: 150, mortgage: 120 },
    { index: 25, kind: 'railroad', price: 200, mortgage: 100 },
    { index: 26, kind: 'street', group: 'yellow', price: 260, rent: [22, 110, 330, 800, 975, 1150], houseCost: 150, mortgage: 130 },
    { index: 27, kind: 'street', group: 'yellow', price: 260, rent: [22, 110, 330, 800, 975, 1150], houseCost: 150, mortgage: 130 },
    { index: 28, kind: 'utility', price: 150, mortgage: 75 },
    { index: 29, kind: 'street', group: 'yellow', price: 280, rent: [24, 120, 360, 850, 1025, 1200], houseCost: 150, mortgage: 140 },
    { index: 30, kind: 'gotojail' },
    { index: 31, kind: 'street', group: 'green', price: 300, rent: [26, 130, 390, 900, 1100, 1275], houseCost: 200, mortgage: 150 },
    { index: 32, kind: 'street', group: 'green', price: 300, rent: [26, 130, 390, 900, 1100, 1275], houseCost: 200, mortgage: 150 },
    { index: 33, kind: 'chest' },
    { index: 34, kind: 'street', group: 'green', price: 320, rent: [28, 150, 450, 1000, 1200, 1400], houseCost: 200, mortgage: 160 },
    { index: 35, kind: 'railroad', price: 200, mortgage: 100 },
    { index: 36, kind: 'chance' },
    { index: 37, kind: 'street', group: 'darkblue', price: 350, rent: [35, 175, 500, 1100, 1300, 1500], houseCost: 200, mortgage: 175 },
    { index: 38, kind: 'tax', taxAmount: 100 },
    { index: 39, kind: 'street', group: 'darkblue', price: 400, rent: [50, 200, 600, 1400, 1700, 2000], houseCost: 200, mortgage: 200 },
  ];

  return specs.map((s) => ({
    ...s,
    name: names[s.index].name,
    shortName: names[s.index].short,
    icon: names[s.index].icon,
  }));
}

function makeClassicChance(
  prefix: string,
  currency: string,
  labels: {
    start: string;
    red3: string;
    pink1: string;
    top: string;
    rr1: string;
    utility: string;
    rr: string;
    jail: string;
    chairman: string;
    divText: string;
    speedText: string;
    loanText: string;
    repairsText: string;
    goojfText: string;
    backText: string;
  },
): MonopolyCardDef[] {
  return [
    { id: `${prefix}_c1`, deck: 'chance', title: 'Ruszaj na START', text: `Przejdź na pole ${labels.start} i pobierz 200 ${currency}.`, effect: { type: 'move', target: 0, passGo: true } },
    { id: `${prefix}_c2`, deck: 'chance', title: 'Wyprawa na północ', text: `Przejdź na: ${labels.red3}. Jeśli miniesz START, pobierz 200 ${currency}.`, effect: { type: 'move', target: 24, passGo: true } },
    { id: `${prefix}_c3`, deck: 'chance', title: 'Ważna wizyta', text: `Przejdź na: ${labels.pink1}. Jeśli miniesz START, pobierz 200 ${currency}.`, effect: { type: 'move', target: 11, passGo: true } },
    { id: `${prefix}_c4`, deck: 'chance', title: 'Najbliższy zakład', text: `Idź do najbliższego zakładu (${labels.utility}). Jeśli zajęty, rzuć kostkami i zapłać 10× wynik!`, effect: { type: 'nearestUtility', mult: 10 } },
    { id: `${prefix}_c5`, deck: 'chance', title: 'Najbliższy dworzec', text: `Idź do najbliższego punktu: ${labels.rr}. Jeśli zajęty, płacisz podwójny czynsz!`, effect: { type: 'nearestRailroad', doubleRent: true } },
    { id: `${prefix}_c6`, deck: 'chance', title: 'Szybka podróż', text: `Idź do najbliższego punktu: ${labels.rr}. Jeśli zajęty, płacisz podwójny czynsz!`, effect: { type: 'nearestRailroad', doubleRent: true } },
    { id: `${prefix}_c7`, deck: 'chance', title: 'Dywidenda', text: labels.divText, effect: { type: 'cash', delta: 50 } },
    { id: `${prefix}_c8`, deck: 'chance', title: 'Wyjście z więzienia', text: labels.goojfText, effect: { type: 'getOutOfJail' } },
    { id: `${prefix}_c9`, deck: 'chance', title: 'Cofnij się', text: labels.backText, effect: { type: 'moveBack', steps: 3 } },
    { id: `${prefix}_c10`, deck: 'chance', title: 'Idź do więzienia', text: labels.jail, effect: { type: 'goToJail' } },
    { id: `${prefix}_c11`, deck: 'chance', title: 'Remont generalny', text: labels.repairsText, effect: { type: 'repairs', perHouse: 25, perHotel: 100 } },
    { id: `${prefix}_c12`, deck: 'chance', title: 'Mandat', text: labels.speedText, effect: { type: 'cash', delta: -15 } },
    { id: `${prefix}_c13`, deck: 'chance', title: 'Podróż linią główną', text: `Przejdź na: ${labels.rr1}. Jeśli miniesz START, pobierz 200 ${currency}.`, effect: { type: 'move', target: 5, passGo: true } },
    { id: `${prefix}_c14`, deck: 'chance', title: 'Wielki finał', text: `Przejdź na najdroższe pole: ${labels.top}.`, effect: { type: 'move', target: 39, passGo: true } },
    { id: `${prefix}_c15`, deck: 'chance', title: 'Prezes zarządu', text: labels.chairman, effect: { type: 'payEachPlayer', amount: 50 } },
    { id: `${prefix}_c16`, deck: 'chance', title: 'Zwrot inwestycji', text: labels.loanText, effect: { type: 'cash', delta: 150 } },
  ];
}

function makeClassicChest(
  prefix: string,
  currency: string,
  labels: {
    start: string;
    bankErr: string;
    doctor: string;
    stock: string;
    goojf: string;
    jail: string;
    fund: string;
    taxRef: string;
    birthday: string;
    lifeIns: string;
    hospital: string;
    school: string;
    consult: string;
    repairs: string;
    beauty: string;
    inherit: string;
  },
): MonopolyCardDef[] {
  return [
    { id: `${prefix}_k1`, deck: 'chest', title: 'Ruszaj na START', text: `Przejdź na pole ${labels.start} i pobierz 200 ${currency}.`, effect: { type: 'move', target: 0, passGo: true } },
    { id: `${prefix}_k2`, deck: 'chest', title: 'Błąd bankowy', text: labels.bankErr, effect: { type: 'cash', delta: 200 } },
    { id: `${prefix}_k3`, deck: 'chest', title: 'Wizyta u lekarza', text: labels.doctor, effect: { type: 'cash', delta: -50 } },
    { id: `${prefix}_k4`, deck: 'chest', title: 'Sprzedaż akcji', text: labels.stock, effect: { type: 'cash', delta: 50 } },
    { id: `${prefix}_k5`, deck: 'chest', title: 'Wyjście z więzienia', text: labels.goojf, effect: { type: 'getOutOfJail' } },
    { id: `${prefix}_k6`, deck: 'chest', title: 'Idź do więzienia', text: labels.jail, effect: { type: 'goToJail' } },
    { id: `${prefix}_k7`, deck: 'chest', title: 'Fundusz wakacyjny', text: labels.fund, effect: { type: 'cash', delta: 100 } },
    { id: `${prefix}_k8`, deck: 'chest', title: 'Zwrot podatku', text: labels.taxRef, effect: { type: 'cash', delta: 20 } },
    { id: `${prefix}_k9`, deck: 'chest', title: 'Twoje urodziny!', text: labels.birthday, effect: { type: 'collectFromEachPlayer', amount: 10 } },
    { id: `${prefix}_k10`, deck: 'chest', title: 'Polisa na życie', text: labels.lifeIns, effect: { type: 'cash', delta: 100 } },
    { id: `${prefix}_k11`, deck: 'chest', title: 'Opłata szpitalna', text: labels.hospital, effect: { type: 'cash', delta: -100 } },
    { id: `${prefix}_k12`, deck: 'chest', title: 'Czesne', text: labels.school, effect: { type: 'cash', delta: -50 } },
    { id: `${prefix}_k13`, deck: 'chest', title: 'Honorarium', text: labels.consult, effect: { type: 'cash', delta: 25 } },
    { id: `${prefix}_k14`, deck: 'chest', title: 'Remont dróg', text: labels.repairs, effect: { type: 'repairs', perHouse: 40, perHotel: 115 } },
    { id: `${prefix}_k15`, deck: 'chest', title: 'Druga nagroda', text: labels.beauty, effect: { type: 'cash', delta: 10 } },
    { id: `${prefix}_k16`, deck: 'chest', title: 'Spadek', text: labels.inherit, effect: { type: 'cash', delta: 100 } },
  ];
}

export const MONOPOLY_MAPS: Record<MonopolyMapId, MonopolyMapDef> = {
  polska: {
    id: 'polska',
    name: 'Polska',
    badge: '🇵🇱',
    subtitle: 'Klasyczne polskie miasta, dworce PKP, Elektrownia i Wodociągi. Waluta: zł.',
    currency: 'zł',
    goBonus: 200,
    bailAmount: 50,
    startCashDefault: 1500,
    theme: {
      centerBg: '#163524',
      centerBorder: '#d4a353',
      boardBg: '#0f2419',
      tileBg: '#1e3a2b',
      tileText: '#f7f1df',
      accent: '#dc2626',
      accentSoft: '#450a0a',
      cornerBg: '#273d28',
      chanceBg: '#ea580c',
      chestBg: '#0284c7',
      logoTitle: 'MONOPOLY',
      logoSub: 'POLSKA',
    },
    chanceLabel: 'Szansa',
    chestLabel: 'Kasa Społ.',
    railroadLabel: 'Dworzec PKP',
    utilityLabel: 'Zakład',
    spaces: makeClassicSpaces({
      0: { name: 'START', short: 'START', icon: '🏁' },
      1: { name: 'Kielce', short: 'Kielce' },
      2: { name: 'Kasa Społeczna', short: 'Kasa', icon: '💰' },
      3: { name: 'Białystok', short: 'Białystok' },
      4: { name: 'Podatek dochodowy', short: 'Podatek', icon: '💸' },
      5: { name: 'Dworzec Gdański', short: 'Dw. Gdański', icon: '🚂' },
      6: { name: 'Lublin', short: 'Lublin' },
      7: { name: 'Szansa', short: 'Szansa', icon: '❓' },
      8: { name: 'Rzeszów', short: 'Rzeszów' },
      9: { name: 'Szczecin', short: 'Szczecin' },
      10: { name: 'Więzienie / Odwiedziny', short: 'Więzienie', icon: '🔒' },
      11: { name: 'Bydgoszcz', short: 'Bydgoszcz' },
      12: { name: 'Elektrownia', short: 'Elektrownia', icon: '⚡' },
      13: { name: 'Toruń', short: 'Toruń' },
      14: { name: 'Katowice', short: 'Katowice' },
      15: { name: 'Dworzec Zachodni', short: 'Dw. Zachodni', icon: '🚂' },
      16: { name: 'Łódź', short: 'Łódź' },
      17: { name: 'Kasa Społeczna', short: 'Kasa', icon: '💰' },
      18: { name: 'Gdynia', short: 'Gdynia' },
      19: { name: 'Gdańsk', short: 'Gdańsk' },
      20: { name: 'Bezpłatny Parking', short: 'Parking', icon: '🅿️' },
      21: { name: 'Poznań', short: 'Poznań' },
      22: { name: 'Szansa', short: 'Szansa', icon: '❓' },
      23: { name: 'Wrocław', short: 'Wrocław' },
      24: { name: 'Sopot', short: 'Sopot' },
      25: { name: 'Dworzec Wschodni', short: 'Dw. Wschodni', icon: '🚂' },
      26: { name: 'Zakopane', short: 'Zakopane' },
      27: { name: 'Kraków', short: 'Kraków' },
      28: { name: 'Wodociągi', short: 'Wodociągi', icon: '💧' },
      29: { name: 'Wawel', short: 'Wawel' },
      30: { name: 'Idź do więzienia!', short: 'Do więz.', icon: '👮' },
      31: { name: 'Plac Trzech Krzyży', short: 'Pl. 3 Krzyży' },
      32: { name: 'ul. Marszałkowska', short: 'Marszałkow.' },
      33: { name: 'Kasa Społeczna', short: 'Kasa', icon: '💰' },
      34: { name: 'Aleja Szucha', short: 'Al. Szucha' },
      35: { name: 'Dworzec Centralny', short: 'Dw. Centralny', icon: '🚂' },
      36: { name: 'Szansa', short: 'Szansa', icon: '❓' },
      37: { name: 'Krakowskie Przedm.', short: 'Krak. Przedm.' },
      38: { name: 'Podatek od luksusu', short: 'Luksus', icon: '💎' },
      39: { name: 'Warszawa', short: 'Warszawa' },
    }),
    chanceCards: makeClassicChance('pl', 'zł', {
      start: 'START',
      red3: 'Sopot',
      pink1: 'Bydgoszcz',
      top: 'Warszawa',
      rr1: 'Dworzec Gdański',
      utility: 'Elektrownia / Wodociągi',
      rr: 'Dworzec PKP',
      jail: 'Trafiasz prosto do Więzienia. Nie pobierasz premii za START.',
      chairman: 'Zostałeś prezesem rady nadzorczej. Zapłać każdemu graczowi 50 zł.',
      divText: 'Bank wypłaca Ci dywidendę: 50 zł.',
      speedText: 'Mandat za przekroczenie prędkości na autostradzie: zapłać 15 zł.',
      loanText: 'Twoja pożyczka budowlana dojrzała. Odbierz 150 zł.',
      repairsText: 'Remont nieruchomości: zapłać 25 zł za każdy domek i 100 zł za każdy hotel.',
      goojfText: 'Zachowaj tę kartę — darmowe wyjście z więzienia (można sprzedać).',
      backText: 'Cofnij się o 3 pola wstecz.',
    }),
    chestCards: makeClassicChest('pl', 'zł', {
      start: 'START',
      bankErr: 'Błąd banku na Twoją korzyść! Odbierz 200 zł.',
      doctor: 'Rachunek za prywatną wizytę lekarską. Zapłać 50 zł.',
      stock: 'Sprzedałeś akcje na GPW z zyskiem. Odbierz 50 zł.',
      goojf: 'Zachowaj tę kartę — darmowe wyjście z więzienia.',
      jail: 'Trafiasz do Więzienia. Nie mijasz pola START.',
      fund: 'Wypłata funduszu wakacyjnego. Odbierz 100 zł.',
      taxRef: 'Zwrot podatku z urzędu skarbowego. Odbierz 20 zł.',
      birthday: 'Masz urodziny! Zbierz po 10 zł od każdego innego gracza.',
      lifeIns: 'Ubezpieczenie dojrzało. Odbierz 100 zł.',
      hospital: 'Opłata szpitalna. Zapłać 100 zł.',
      school: 'Opłata za studia podyplomowe. Zapłać 50 zł.',
      consult: 'Honorarium za doradztwo. Odbierz 25 zł.',
      repairs: 'Składka na remont dróg: 40 zł za domek, 115 zł za hotel.',
      beauty: 'II miejsce w konkursie miejskim! Odbierz 10 zł.',
      inherit: 'Otrzymujesz spadek po wujku. Odbierz 100 zł.',
    }),
  },

  europa: {
    id: 'europa',
    name: 'Europa',
    badge: '🇪🇺',
    subtitle: 'Największe stolice Europy, szybkie koleje i elektrownie kontynentu. Waluta: €.',
    currency: '€',
    goBonus: 200,
    bailAmount: 50,
    startCashDefault: 1500,
    theme: {
      centerBg: '#102145',
      centerBorder: '#d4a353',
      boardBg: '#0a1630',
      tileBg: '#162952',
      tileText: '#f1f5fb',
      accent: '#2563eb',
      accentSoft: '#172554',
      cornerBg: '#1d3464',
      chanceBg: '#ea580c',
      chestBg: '#0284c7',
      logoTitle: 'MONOPOLY',
      logoSub: 'EUROPA',
    },
    chanceLabel: 'Szansa',
    chestLabel: 'Skarbiec UE',
    railroadLabel: 'Ekspres',
    utilityLabel: 'Sieć UE',
    spaces: makeClassicSpaces({
      0: { name: 'START', short: 'START', icon: '🏁' },
      1: { name: 'Sofia', short: 'Sofia' },
      2: { name: 'Skarbiec UE', short: 'Skarbiec', icon: '🏛️' },
      3: { name: 'Bukareszt', short: 'Bukareszt' },
      4: { name: 'Podatek unijny', short: 'Podatek', icon: '💸' },
      5: { name: 'Eurostar', short: 'Eurostar', icon: '🚄' },
      6: { name: 'Ateny', short: 'Ateny' },
      7: { name: 'Szansa', short: 'Szansa', icon: '❓' },
      8: { name: 'Bratysława', short: 'Bratysława' },
      9: { name: 'Budapeszt', short: 'Budapeszt' },
      10: { name: 'Więzienie / Odwiedziny', short: 'Więzienie', icon: '🔒' },
      11: { name: 'Praga', short: 'Praga' },
      12: { name: 'Farma Wiatrowa', short: 'Wiatraki', icon: '🌬️' },
      13: { name: 'Lizbona', short: 'Lizbona' },
      14: { name: 'Dublin', short: 'Dublin' },
      15: { name: 'TGV Francja', short: 'TGV', icon: '🚄' },
      16: { name: 'Warszawa', short: 'Warszawa' },
      17: { name: 'Skarbiec UE', short: 'Skarbiec', icon: '🏛️' },
      18: { name: 'Wiedeń', short: 'Wiedeń' },
      19: { name: 'Sztokholm', short: 'Sztokholm' },
      20: { name: 'Bezpłatny Parking', short: 'Parking', icon: '🅿️' },
      21: { name: 'Bruksela', short: 'Bruksela' },
      22: { name: 'Szansa', short: 'Szansa', icon: '❓' },
      23: { name: 'Amsterdam', short: 'Amsterdam' },
      24: { name: 'Rzym', short: 'Rzym' },
      25: { name: 'ICE Niemcy', short: 'ICE', icon: '🚄' },
      26: { name: 'Madryt', short: 'Madryt' },
      27: { name: 'Mediolan', short: 'Mediolan' },
      28: { name: 'Energia Słoneczna', short: 'Solar EU', icon: '☀️' },
      29: { name: 'Berlin', short: 'Berlin' },
      30: { name: 'Idź do więzienia!', short: 'Do więz.', icon: '👮' },
      31: { name: 'Zurych', short: 'Zurych' },
      32: { name: 'Monako', short: 'Monako' },
      33: { name: 'Skarbiec UE', short: 'Skarbiec', icon: '🏛️' },
      34: { name: 'Genewa', short: 'Genewa' },
      35: { name: 'Orient Express', short: 'Orient Exp.', icon: '🚄' },
      36: { name: 'Szansa', short: 'Szansa', icon: '❓' },
      37: { name: 'Paryż', short: 'Paryż' },
      38: { name: 'Cło luksusowe', short: 'Cło', icon: '💎' },
      39: { name: 'Londyn', short: 'Londyn' },
    }),
    chanceCards: makeClassicChance('eu', '€', {
      start: 'START',
      red3: 'Rzym',
      pink1: 'Praga',
      top: 'Londyn',
      rr1: 'Eurostar',
      utility: 'Farma Wiatrowa / Solar EU',
      rr: 'Kolej Ekspresowa',
      jail: 'Areszt europejski! Idziesz prosto do Więzienia.',
      chairman: 'Zostałeś komisarzem UE. Zapłać każdemu graczowi 50 €.',
      divText: 'Europejski Bank Centralny wypłaca Ci 50 €.',
      speedText: 'Mandat na niemieckiej autostradzie: zapłać 15 €.',
      loanText: 'Dotacja infrastrukturalna zatwierdzona. Odbierz 150 €.',
      repairsText: 'Modernizacja budynków: 25 € za domek, 100 € za hotel.',
      goojfText: 'Immunitet dyplomatyczny — darmowe wyjście z więzienia.',
      backText: 'Cofnij się o 3 stolice wstecz.',
    }),
    chestCards: makeClassicChest('eu', '€', {
      start: 'START',
      bankErr: 'Przelew z Brukseli! Odbierz 200 €.',
      doctor: 'Koszty leczenia za granicą. Zapłać 50 €.',
      stock: 'Zysk na giełdzie we Frankfurcie. Odbierz 50 €.',
      goojf: 'Immunitet dyplomatyczny — wyjście z więzienia.',
      jail: 'Zatrzymanie na granicy. Trafiasz do Więzienia.',
      fund: 'Fundusz spójności wypłaca Ci 100 €.',
      taxRef: 'Zwrot podatku VAT (Tax Free). Odbierz 20 €.',
      birthday: 'Świętujesz w Paryżu! Zbierz po 10 € od każdego gracza.',
      lifeIns: 'Ubezpieczenie podróżne wypłaca 100 €.',
      hospital: 'Klinika w Zurychu. Zapłać 100 €.',
      school: 'Wymiana studencka Erasmus. Zapłać 50 €.',
      consult: 'Szczyt gospodarczy — honorarium 25 €.',
      repairs: 'Opłata klimatyczna: 40 € za domek, 115 € za hotel.',
      beauty: 'Wygrana w Eurowizji (II miejsce). Odbierz 10 €.',
      inherit: 'Spadek po arystokracie z Monako. Odbierz 100 €.',
    }),
  },

  rick_and_morty: {
    id: 'rick_and_morty',
    name: 'Rick and Morty',
    badge: '🌀',
    subtitle: 'Multiwersum C-137, Cytadela Ricków, Blips & Chitz i portale międzywymiarowe. Waluta: SHM.',
    currency: 'SHM',
    goBonus: 200,
    bailAmount: 50,
    startCashDefault: 1500,
    theme: {
      centerBg: '#0d261f',
      centerBorder: '#4ade80',
      boardBg: '#08171c',
      tileBg: '#122930',
      tileText: '#ecfdf5',
      accent: '#4ade80',
      accentSoft: '#064e3b',
      cornerBg: '#0f242c',
      chanceBg: '#9333ea',
      chestBg: '#06b6d4',
      logoTitle: 'MONOPOLY',
      logoSub: 'RICK & MORTY',
    },
    chanceLabel: 'Wubba Lubba',
    chestLabel: 'Schmeckles',
    railroadLabel: 'Portal',
    utilityLabel: 'Kryształ',
    spaces: makeClassicSpaces({
      0: { name: 'START · Ziemia C-137', short: 'C-137', icon: '🌀' },
      1: { name: 'Garaż Ricka', short: 'Garaż' },
      2: { name: 'Skrzynia Schmeckli', short: 'Schmeckles', icon: '🧪' },
      3: { name: 'Dom Smithów', short: 'Dom Smithów' },
      4: { name: 'Podatek Federacji', short: 'Podatek', icon: '👽' },
      5: { name: 'Portal Gun C-137', short: 'Portal C-137', icon: '🛸' },
      6: { name: 'Liceum Harry Herpson', short: 'Liceum' },
      7: { name: 'Wubba Lubba', short: 'Szansa', icon: '❓' },
      8: { name: 'Planeta Purgii', short: 'Purgii' },
      9: { name: 'Ziemia Cronenberg', short: 'Cronenberg' },
      10: { name: 'Galakt. Więzienie', short: 'Więzienie', icon: '🔒' },
      11: { name: 'Anatomia Park', short: 'Anatomia P.' },
      12: { name: 'Bateria Mikroświata', short: 'Mikroświat', icon: '🔋' },
      13: { name: 'Stacja Meeseeks', short: 'Meeseeks' },
      14: { name: 'Planeta Gear', short: 'Gear World' },
      15: { name: 'Statek Kosmiczny', short: 'Statek Ricka', icon: '🛸' },
      16: { name: 'Planeta Gazorpazorp', short: 'Gazorpazorp' },
      17: { name: 'Skrzynia Schmeckli', short: 'Schmeckles', icon: '🧪' },
      18: { name: 'Blips and Chitz', short: 'Blips&Chitz' },
      19: { name: 'Świat Birdperson', short: 'Birdperson' },
      20: { name: 'Darmowy Portal', short: 'Parking', icon: '🛸' },
      21: { name: 'Planeta Squanch', short: 'Squanch' },
      22: { name: 'Wubba Lubba', short: 'Szansa', icon: '❓' },
      23: { name: 'Księżyc Fart', short: 'Fart' },
      24: { name: 'Netherworld Ricka', short: 'Piekło' },
      25: { name: 'Pociąg Opowieści', short: 'Pociąg', icon: '🛸' },
      26: { name: 'Planeta Krzyczenia', short: 'Krzyk' },
      27: { name: 'Królewstwo Błyskawic', short: 'Błyskawice' },
      28: { name: 'Kryształ Kalaxian', short: 'Kalaxian', icon: '💎' },
      29: { name: 'Wymiarem 35-C', short: 'Wymiar 35-C' },
      30: { name: 'Aresztuj Ricka!', short: 'Do więz.', icon: '🚨' },
      31: { name: 'Cytadela Ricków', short: 'Cytadela' },
      32: { name: 'Laboratorium Evil', short: 'Evil Lab' },
      33: { name: 'Skrzynia Schmeckli', short: 'Schmeckles', icon: '🧪' },
      34: { name: 'Rada Ricków', short: 'Rada Ricków' },
      35: { name: 'Mistrzowski Portal', short: 'Portal Prime', icon: '🛸' },
      36: { name: 'Wubba Lubba', short: 'Szansa', icon: '❓' },
      37: { name: 'Ziemia Prime', short: 'Ziemia Prime' },
      38: { name: 'Składka Plumbusa', short: 'Plumbus', icon: '💸' },
      39: { name: 'Siedziba Ricka C-137', short: 'Rick C-137' },
    }),
    chanceCards: makeClassicChance('rm', 'SHM', {
      start: 'START · C-137',
      red3: 'Netherworld Ricka',
      pink1: 'Anatomia Park',
      top: 'Siedziba Ricka C-137',
      rr1: 'Portal Gun C-137',
      utility: 'Bateria Mikroświata / Kalaxian',
      rr: 'Portal Międzywymiarowy',
      jail: 'Federacja Galaktyczna Cię złapała! Prosto do więzienia.',
      chairman: 'Zniszczyłeś ekonomię multiwersum. Zapłać każdemu 50 SHM.',
      divText: 'Sprzedałeś rzadkiego Plumbusa! +50 SHM.',
      speedText: 'Uszkodziłeś błotnik statku Ricka. Zapłać 15 SHM.',
      loanText: 'Rick wygrał w Blips and Chitz! +150 SHM.',
      repairsText: 'Naprawa portali: 25 SHM za domek, 100 SHM za hotel.',
      goojfText: 'Zapasowy płyn do portalu — darmowe wyjście z więzienia!',
      backText: 'Glitch w rzeczywistości — cofnij się o 3 pola!',
    }),
    chestCards: makeClassicChest('rm', 'SHM', {
      start: 'START · C-137',
      bankErr: 'Włamałeś się do banku Federacji! +200 SHM.',
      doctor: 'Operacja u dr. Xenona Blooma. Zapłać 50 SHM.',
      stock: 'Wartość Blemflarka spadła z 1 do 0… a Ty sprzedałeś! +50 SHM.',
      goojf: 'Pudełko Meeseeks — darmowe wyjście z więzienia!',
      jail: 'Tammy zdradziła Cię Federacji. Do więzienia!',
      fund: 'Znalazłeś słoik pełen Schmeckli! +100 SHM.',
      taxRef: 'Kupon zniżkowy na Interdimensional Cable! +20 SHM.',
      birthday: 'Impreza w stylu Get Schwifty! Zbierz po 10 SHM od gracza.',
      lifeIns: 'Polisa klonowania Phoenix Protocol. +100 SHM.',
      hospital: 'Oparzenie laserem z oczu. Zapłać 100 SHM.',
      school: 'Naprawa pokoju Morty’ego. Zapłać 50 SHM.',
      consult: 'Pomogłeś Mr. Meeseeksowi poprawić golf. +25 SHM.',
      repairs: 'Konserwacja mikroświata: 40 SHM za domek, 115 SHM za hotel.',
      beauty: 'Najlepszy odcinek Interdimensional Cable! +10 SHM.',
      inherit: 'Złoto z planety Mega Trees! +100 SHM.',
    }),
  },
};

export interface MonopolyTokenDef {
  id: string;
  label: string;
  emoji: string;
  color: string;
}

export const MONOPOLY_PLAYER_TOKENS: MonopolyTokenDef[] = [
  { id: 'hat', label: 'Cylinder', emoji: '🎩', color: '#38bdf8' },
  { id: 'car', label: 'Auto', emoji: '🚗', color: '#f97316' },
  { id: 'ship', label: 'Statek', emoji: '🚢', color: '#a855f7' },
  { id: 'dog', label: 'Pies', emoji: '🐕', color: '#22c55e' },
  { id: 'crown', label: 'Korona', emoji: '👑', color: '#eab308' },
  { id: 'rocket', label: 'Rakieta', emoji: '🚀', color: '#f43f5e' },
  { id: 'cat', label: 'Kot', emoji: '🐱', color: '#14b8a6' },
  { id: 'diamond', label: 'Diament', emoji: '💎', color: '#6366f1' },
];

export const MONOPOLY_PLAYER_COLORS: Array<{ hex: string; label: string }> = [
  { hex: '#ef4444', label: 'Czerwony' },
  { hex: '#38bdf8', label: 'Błękitny' },
  { hex: '#22c55e', label: 'Zielony' },
  { hex: '#eab308', label: 'Złoty' },
  { hex: '#f97316', label: 'Pomarańcz.' },
  { hex: '#a855f7', label: 'Fioletowy' },
  { hex: '#f43f5e', label: 'Różowy' },
  { hex: '#14b8a6', label: 'Turkusowy' },
];

export const MONOPOLY_QUICK_REACTIONS = [
  { id: 'gg', emoji: '🤝', label: 'GG!' },
  { id: 'ouch', emoji: '💸', label: 'Auć!' },
  { id: 'rich', emoji: '🤑', label: 'Kasa!' },
  { id: 'jail', emoji: '🔒', label: 'Paka!' },
  { id: 'deal', emoji: '🧐', label: 'Deal?' },
  { id: 'fire', emoji: '🔥', label: 'Ogień!' },
];

export interface MonopolySettings {
  maxPlayers: number; // 2..6
  mapId: MonopolyMapId;
  startCash: number; // 1000..2500
  isPublic: boolean;
  turnTimerSeconds: number; // 0 = off, else 60/90/120
}

export const DEFAULT_MONOPOLY_SETTINGS: MonopolySettings = {
  maxPlayers: 4,
  mapId: 'polska',
  startCash: 1500,
  isPublic: true,
  turnTimerSeconds: 0,
};

export type MonopolyPhase =
  | 'roll'
  | 'decide_buy'
  | 'auction'
  | 'debt'
  | 'end_turn';

export interface MonopolyPropertyState {
  ownerId: string | null;
  /** 0..4 houses, 5 = hotel */
  houses: number;
  mortgaged: boolean;
}

export interface MonopolyPlayerState {
  id: string;
  name: string;
  isBot: boolean;
  isHost: boolean;
  connected: boolean;
  color: string;
  tokenEmoji: string;
  tokenLabel: string;
  position: number;
  cash: number;
  inJail: boolean;
  jailTurns: number;
  goojfChance: number;
  goojfChest: number;
  bankrupt: boolean;
  doublesCount: number;
}

export interface MonopolyAuctionState {
  propertyIndex: number;
  highestBid: number;
  highestBidderId: string | null;
  activeBidderIds: string[];
  currentBidderId: string | null;
  minIncrement: number;
  endsAt: number;
}

export interface MonopolyDebtState {
  debtorId: string;
  creditorId: string | null; // null = bank
  amount: number;
  reason: string;
}

export interface MonopolyTradeOffer {
  id: string;
  fromId: string;
  toId: string;
  offerCash: number;
  requestCash: number;
  offerProps: number[];
  requestProps: number[];
  offerGoojf: number;
  requestGoojf: number;
  createdAt: number;
}

export interface MonopolyRollInfo {
  id: number;
  playerId: string;
  d1: number;
  d2: number;
  sum: number;
  isDouble: boolean;
}

export interface MonopolyLastCard {
  id: string;
  playerId: string;
  deck: 'chance' | 'chest';
  title: string;
  text: string;
}

export interface MonopolyLogEntry {
  id: number;
  ts: number;
  tone: 'info' | 'good' | 'warn' | 'bad' | 'trade';
  text: string;
}

export interface MonopolyChatMessage {
  id: string;
  playerId: string;
  playerName: string;
  color: string;
  text: string;
  ts: number;
}

export interface MonopolyRoomState {
  code: string;
  status: 'lobby' | 'playing' | 'finished';
  settings: MonopolySettings;
  players: MonopolyPlayerState[];
  spectators: Array<{ id: string; name: string }>;
  properties: Record<number, MonopolyPropertyState>;
  currentPlayerIndex: number;
  phase: MonopolyPhase;
  turnNumber: number;
  hasRolledThisTurn: boolean;
  canRollAgain: boolean;
  lastRoll: MonopolyRollInfo | null;
  lastCard: MonopolyLastCard | null;
  pendingBuyIndex: number | null;
  auction: MonopolyAuctionState | null;
  debt: MonopolyDebtState | null;
  trades: MonopolyTradeOffer[];
  chanceDeckCount: number;
  chestDeckCount: number;
  winnerId: string | null;
  turnDeadline: number | null;
  log: MonopolyLogEntry[];
  chat: MonopolyChatMessage[];
  updatedAt: number;
}

export interface MonopolyRoomSummary {
  code: string;
  hostName: string;
  playerCount: number;
  maxPlayers: number;
  mapId: MonopolyMapId;
  status: 'lobby' | 'playing' | 'finished';
}

export type MonopolyClientMessage =
  | { type: 'room:join'; roomCode: string; sessionId: string; playerName: string }
  | { type: 'room:leave' }
  | { type: 'room:updateSettings'; settings: Partial<MonopolySettings> }
  | { type: 'room:addBot' }
  | { type: 'room:removeBot'; botId: string }
  | { type: 'room:kickPlayer'; playerId: string }
  | { type: 'room:transferHost'; playerId: string }
  | { type: 'mon:customize'; tokenId?: string; color?: string }
  | { type: 'game:start' }
  | { type: 'game:restart' }
  | { type: 'mon:roll' }
  | { type: 'mon:buy' }
  | { type: 'mon:declineToAuction' }
  | { type: 'mon:bid'; amount: number }
  | { type: 'mon:bidPass' }
  | { type: 'mon:buildHouse'; spaceIndex: number }
  | { type: 'mon:sellHouse'; spaceIndex: number }
  | { type: 'mon:mortgage'; spaceIndex: number }
  | { type: 'mon:unmortgage'; spaceIndex: number }
  | { type: 'mon:payJailBail' }
  | { type: 'mon:useJailCard' }
  | {
      type: 'mon:proposeTrade';
      toId: string;
      offerCash: number;
      requestCash: number;
      offerProps: number[];
      requestProps: number[];
      offerGoojf: number;
      requestGoojf: number;
    }
  | { type: 'mon:respondTrade'; tradeId: string; accept: boolean }
  | { type: 'mon:cancelTrade'; tradeId: string }
  | { type: 'mon:payDebt' }
  | { type: 'mon:declareBankruptcy' }
  | { type: 'mon:endTurn' }
  | { type: 'chat:send'; text: string }
  | { type: 'chat:react'; reactionId: string };

export type MonopolyServerMessage =
  | { type: 'mon:state'; state: MonopolyRoomState; youId: string; isSpectator: boolean }
  | {
      type: 'mon:reaction';
      id: string;
      playerId: string;
      playerName: string;
      emoji: string;
      label: string;
    }
  | { type: 'room:error'; message: string };

export function computeMonopolyNetWorth(
  state: MonopolyRoomState,
  playerId: string,
): number {
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return 0;
  const map = MONOPOLY_MAPS[state.settings.mapId];
  let total = player.cash;
  for (const space of map.spaces) {
    const prop = state.properties[space.index];
    if (!prop || prop.ownerId !== playerId) continue;
    if (prop.mortgaged) {
      total += space.mortgage ?? Math.floor((space.price ?? 0) / 2);
    } else {
      total += space.price ?? 0;
    }
    if (prop.houses > 0 && space.houseCost) {
      total += prop.houses * space.houseCost;
    }
  }
  return total;
}

export function playerOwnsFullGroup(
  state: MonopolyRoomState,
  playerId: string,
  group: MonopolyColorGroup,
): boolean {
  const idxs = MONOPOLY_GROUP_INDICES[group];
  return idxs.every((idx) => state.properties[idx]?.ownerId === playerId);
}

export function getMonopolyRentForSpace(
  state: MonopolyRoomState,
  spaceIndex: number,
  diceSum: number,
  opts?: { railroadDouble?: boolean; utilityMult?: number },
): number {
  const map = MONOPOLY_MAPS[state.settings.mapId];
  const space = map.spaces[spaceIndex];
  const prop = state.properties[spaceIndex];
  if (!space || !prop || !prop.ownerId || prop.mortgaged) return 0;

  if (space.kind === 'street' && space.rent && space.group) {
    if (prop.houses > 0) {
      return space.rent[Math.min(5, prop.houses)];
    }
    const ownsAll = playerOwnsFullGroup(state, prop.ownerId, space.group);
    return ownsAll ? space.rent[0] * 2 : space.rent[0];
  }
  if (space.kind === 'railroad') {
    const count = MONOPOLY_RAILROAD_INDICES.filter(
      (i) => state.properties[i]?.ownerId === prop.ownerId && !state.properties[i]?.mortgaged,
    ).length;
    const base = 25 * Math.pow(2, Math.max(0, count - 1));
    return opts?.railroadDouble ? base * 2 : base;
  }
  if (space.kind === 'utility') {
    const count = MONOPOLY_UTILITY_INDICES.filter(
      (i) => state.properties[i]?.ownerId === prop.ownerId && !state.properties[i]?.mortgaged,
    ).length;
    const mult = opts?.utilityMult ?? (count >= 2 ? 10 : 4);
    return Math.max(1, diceSum) * mult;
  }
  return 0;
}

export function canBuildHouseOnSpace(
  state: MonopolyRoomState,
  playerId: string,
  spaceIndex: number,
): boolean {
  const map = MONOPOLY_MAPS[state.settings.mapId];
  const space = map.spaces[spaceIndex];
  const player = state.players.find((p) => p.id === playerId);
  const prop = state.properties[spaceIndex];
  if (!space || space.kind !== 'street' || !space.group || !space.houseCost || !player || !prop) {
    return false;
  }
  if (prop.ownerId !== playerId || prop.mortgaged || prop.houses >= 5) return false;
  if (!playerOwnsFullGroup(state, playerId, space.group)) return false;
  const groupIdxs = MONOPOLY_GROUP_INDICES[space.group];
  if (groupIdxs.some((i) => state.properties[i]?.mortgaged)) return false;
  const minHouses = Math.min(...groupIdxs.map((i) => state.properties[i]?.houses ?? 0));
  if (prop.houses > minHouses) return false;
  // Classic bank supply limit: 32 houses, 12 hotels
  let usedHouses = 0;
  let usedHotels = 0;
  for (const p of Object.values(state.properties)) {
    if (p.houses === 5) usedHotels += 1;
    else if (p.houses > 0) usedHouses += p.houses;
  }
  if (prop.houses === 4) {
    if (usedHotels >= 12) return false;
  } else {
    if (usedHouses >= 32) return false;
  }
  return player.cash >= space.houseCost;
}

export function canSellHouseOnSpace(
  state: MonopolyRoomState,
  playerId: string,
  spaceIndex: number,
): boolean {
  const map = MONOPOLY_MAPS[state.settings.mapId];
  const space = map.spaces[spaceIndex];
  const prop = state.properties[spaceIndex];
  if (!space || space.kind !== 'street' || !space.group || !prop) return false;
  if (prop.ownerId !== playerId || prop.houses <= 0) return false;
  const groupIdxs = MONOPOLY_GROUP_INDICES[space.group];
  const maxHouses = Math.max(...groupIdxs.map((i) => state.properties[i]?.houses ?? 0));
  return prop.houses >= maxHouses;
}

export function canMortgageSpace(
  state: MonopolyRoomState,
  playerId: string,
  spaceIndex: number,
): boolean {
  const map = MONOPOLY_MAPS[state.settings.mapId];
  const space = map.spaces[spaceIndex];
  const prop = state.properties[spaceIndex];
  if (!space || !prop || prop.ownerId !== playerId || prop.mortgaged) return false;
  if (space.kind !== 'street' && space.kind !== 'railroad' && space.kind !== 'utility') {
    return false;
  }
  if (space.group) {
    const groupIdxs = MONOPOLY_GROUP_INDICES[space.group];
    if (groupIdxs.some((i) => (state.properties[i]?.houses ?? 0) > 0)) return false;
  }
  return true;
}

export function getUnmortgageCost(space: MonopolySpaceDef): number {
  const m = space.mortgage ?? Math.floor((space.price ?? 0) / 2);
  return Math.ceil(m * 1.1);
}

export function formatMoney(amount: number, currency: string): string {
  return `${amount.toLocaleString('pl-PL')} ${currency}`;
}
