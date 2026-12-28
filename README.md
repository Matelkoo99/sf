# Superfarmer Online — Wersja rozszerzona (2–8 graczy)

Wieloosobowa gra planszowa online inspirowana grą prof. Karola Borsuka **Superfarmer**, zaprojektowana do gry w 2–8 osób (w tym 4–6+ znajomych naraz oraz boty), z trójwymiarowymi kostkami dwunastościennymi (K12), dodatkiem **Borsuk**, trybem **Rancho (K6 + pastwiska)** oraz konfigurowalnym limitem minut.

## Funkcje

- **Dokładne kostki 3D (Three.js K12)** z ręcznie malowanymi ściankami:
  - **Zielona kostka**: 6× królik, 3× owca, 1× świnia, 1× koń, 1× lis
  - **Czerwona kostka**: 6× królik, 2× owca, 2× świnia, 1× krowa, 1× wilk
  - **Kostka K6 Rancho** (tryb Rancho): 1, 1, 2, 2, 4, 4
- **Gra online w czasie rzeczywistym (WebSockets)** — pokoje z 5-znakowym kodem zaproszenia, automatyczne wznawianie połączenia, czat oraz historia ruchów.
- **2–8 graczy** + skalowany bank (stado główne +50% dla 5–6 os., +100% dla 7–8 os. lub klasyczne 128 żetonów).
- **Dodatek Borsuk**, **Tryb Rancho**, **reguła ataku lisa**, **limit czasu gry w minutach** oraz **limit sekund na turę**.
- **Oficjalna tabela wymian + wymiana między graczami** (włączana przed grą, dokładnie jak w oryginalnej instrukcji Granny — bez targowania, równe wartości w królikach!).
- **Dokończenie rundy po upływie minut** oraz opcjonalna **runda ostatniej szansy** po zebraniu kompletu przez pierwszego gracza.
- **Wspólna plansza pastwisk Rancho (K6)** pokazująca właścicieli pól 1, 2, 4 i trafienia drapieżnika.
- **Statystyki partii, tabela serii rewanżów i ranking** (`data/leaderboard.json` + `GET /api/leaderboard`).
- **Tryb obserwatora, pauza na żądanie, przekazywanie roli gospodarza i szybkie reakcje**.
- **Widok mobilny i pełne PWA** — instalacja na telefonie (Android i iOS Safari).
- **Inteligentne boty AI** — możesz wypełnić brakujące miejsca przy stole jednym kliknięciem oraz przetestować oferty wymiany.

## Uruchomienie lokalne

```bash
npm install
npm run dev
```

Aplikacja uruchomi się na `http://localhost:3000`.

## Wdrożenie na Render.com (z GitHub)

1. Wrzuć repozytorium na swoje konto GitHub.
2. Zaloguj się na [render.com](https://render.com) → **New** → **Web Service** (albo **Blueprint**, plik `render.yaml` jest już gotowy!).
3. Wybierz repozytorium z GitHub i ustaw:
   - **Build Command**: `npm install --include=dev && npm run build`
   - **Start Command**: `npm start`
   - **Environment**: `NODE_ENV=production`
   - **Health Check Path**: `/api/health`
4. Po kliknięciu **Create Web Service** Render zbuduje frontend (`dist/`) i uruchomi serwer Express + WebSocket na przydzielonym porcie `PORT`.

## Uwaga o darmowym planie Render

Na darmowym planie Render serwer usypia się po 15 minutach bezczynności — po pierwszym wejściu trzeba odczekać kilkadziesiąt sekund na wybudzenie. Pokoje i aktualny stan rozgrywki są trzymane w pamięci serwera.
