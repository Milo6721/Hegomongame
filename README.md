# Hegemon

Strategia wojenna w czasie rzeczywistym, w przeglądarce. Rozbudowujesz państwo, zajmujesz ziemię, zawierasz sojusze, nakładasz sankcje i decydujesz, czy sięgnąć po atom.

Gra ma dwa tryby:

- **Gra solo**: ty i boty. Działa wszędzie, także bez serwera.
- **Multiplayer**: od 2 do 4 graczy plus boty. Potrzebny jest serwer: wdrożenie na Vercel albo `npm run dev` na komputerze.

W trybie Multiplayer są dwa rodzaje rozgrywki:

| Tryb | Jak się wygrywa |
|---|---|
| Razem przeciw botom | Gracze są w stałym sojuszu. Wygrywacie razem, gdy znikną boty albo wasza drużyna zajmie 90% lądu. |
| Każdy na każdego | Inni gracze to rywale, tak jak boty. Wygrywa ten, kto pierwszy zajmie 90% lądu (ziemia wasali się liczy). |

## Pliki

| Plik | Co robi |
|---|---|
| `index.html`, `style.css`, `game.js` | Cała gra |
| `net.js` | Łączenie graczy (WebRTC) |
| `api/mp.js` | Funkcja serwerowa Vercel. Tylko zapoznaje przeglądarki ze sobą (dobieranie graczy, pokoje). Sama gra nie idzie przez serwer. |
| `dev-server.js` | Serwer do testów na własnym komputerze |
| `package.json` | Ustawienia projektu (Node 18 lub nowszy) |

## Uruchomienie na komputerze

Potrzebny jest Node.js 18 lub nowszy.

```bash
npm run dev
```

Otwórz http://localhost:8787 w dwóch oknach (np. zwykłe i incognito), w obu wejdź w Multiplayer i kliknij Szybka gra. Lokalnie baza nie jest potrzebna: serwer trzyma pokoje w pamięci.

## Wdrożenie na Vercel

1. Wrzuć wszystkie pliki z tego folderu do repozytorium na GitHubie (razem z folderem `api`).
2. Na vercel.com: **Add New → Project**, wybierz repozytorium i kliknij **Import**.
3. Ustawienia projektu:
   - **Framework Preset**: `Other`
   - **Build Command**: puste (nic nie budujemy)
   - **Output Directory**: puste (domyślne)
   - **Root Directory**: folder, w którym leży `index.html` (jeśli to główny folder repozytorium, zostaw domyślne)
4. Kliknij **Deploy**. Gra solo działa już teraz. Multiplayer pokaże komunikat, że serwer nie ma bazy, dopóki nie zrobisz kroku 5.
5. Dodaj bazę do dobierania graczy:
   - w projekcie otwórz zakładkę **Storage**,
   - wybierz **Upstash** z Marketplace, a w nim **Upstash for Redis** (darmowy plan wystarczy),
   - utwórz bazę i połącz ją z projektem (zaznacz wszystkie środowiska: Production, Preview, Development).

   Vercel sam doda zmienne środowiskowe `KV_REST_API_URL` i `KV_REST_API_TOKEN`. Niczego nie przepisujesz ręcznie.
6. Wdróż ponownie: **Deployments → ⋯ przy ostatnim wdrożeniu → Redeploy**. Funkcja widzi nowe zmienne dopiero po ponownym wdrożeniu.
7. Sprawdź: otwórz stronę w dwóch przeglądarkach, Multiplayer → Szybka gra.

### Zmienne środowiskowe

| Zmienna | Wymagana | Skąd |
|---|---|---|
| `KV_REST_API_URL` | tak | Dodaje ją integracja Upstash w kroku 5 |
| `KV_REST_API_TOKEN` | tak | Jak wyżej |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | zamiast dwóch powyższych | Tylko jeśli bazę zakładasz sam na upstash.com. Wartości kopiujesz z zakładki REST API w panelu Upstash. |
| `TURN_URLS` | nie | Adresy serwera TURN rozdzielone przecinkami, np. `turn:turn.twoj-dostawca.com:3478,turns:turn.twoj-dostawca.com:443?transport=tcp` |
| `TURN_USERNAME` | nie | Login do serwera TURN |
| `TURN_CREDENTIAL` | nie | Hasło do serwera TURN |

Zmienne dodajesz w **Settings → Environment Variables**. Po każdej zmianie zrób Redeploy.

### Kiedy potrzebny jest TURN

Gracze łączą się bezpośrednio, przeglądarka z przeglądarką. W większości domowych sieci to działa od razu. Niektóre sieci (część sieci komórkowych, firmowe, szkolne) blokują takie połączenia. Wtedy gra pokazuje komunikat, że nie udało się połączyć z drugim graczem. Pomaga serwer pośredniczący TURN: darmowe konta mają np. Metered albo Cloudflare. Adres, login i hasło z ich panelu wpisujesz w trzy zmienne `TURN_…` powyżej.

## Jak działa multiplayer

- Pierwszy gracz w pokoju jest gospodarzem. Jego przeglądarka liczy cały świat: boty, ataki, gospodarkę, Radę Świata. 10 razy na sekundę wysyła pozostałym zmiany, a od nich odbiera rozkazy.
- Szybka gra rusza 10 sekund po tym, jak dołączy drugi gracz (3 sekundy, gdy jest komplet 4 osób). W pokoju prywatnym gospodarz klika Zacznij teraz.
- Pokój prywatny korzysta z mapy, rozmiaru świata, liczby botów (najwyżej 16) i poziomu trudności z zakładki Gra solo. Szybka gra ma stałe ustawienia: kontynenty, świat średni, 10 botów, poziom normalny.
- Gracz, który wyjdzie, zamienia się w bota. Gdy wyjdzie gospodarz, gra kończy się dla wszystkich.
- W grze wieloosobowej nie ma pauzy, przyspieszania ani kodów. Rada Świata głosuje 25 sekund, a gra w tym czasie toczy się dalej. Enter otwiera czat.
