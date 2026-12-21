# NordShield Browser 1.2 — Windows i Android

Polskojęzyczny prototyp przeglądarki internetowej z filtrem domen reklamowych i trackerów, wsparciem własnego proxy, szyfrowanego DNS oraz WireGuard. Nie jest usługą VPN, pośrednikiem proxy ani produktem anonimowości. Nie wysyła własnej telemetrii. Domyślne opcje aktualizacji listy i SponsorBlock łączą się z odpowiednimi wbudowanymi usługami HTTPS; można je wyłączyć. Strony, dostawca DNS, proxy oraz VPN mogą rejestrować ruch zgodnie z ich zasadami.

## Publiczna wersja kodu 1.2
- Własny identyfikator NextDNS wpisuje się lokalnie w ustawieniach, bez profilu domyślnego zaszytego w kodzie. AdGuard jest nadal gotowy do użycia.
- To repozytorium zawiera kod źródłowy, nie gotowe pliki instalacyjne. Z publicznego kodu można zbudować aplikacje według instrukcji poniżej. Androidowy build debug ma lokalny klucz debug; nie jest to podpis wcześniejszego APK. Wersje o różnym podpisie nie mogą zostać zainstalowane jako aktualizacja bez migracji.
- Kod projektu jest publicznie dostępny, ale nie nadano mu osobnej licencji open source. Licencje komponentów zewnętrznych opisano w THIRD_PARTY.md.

## Nowości w wersji 1.2
- Return YouTube Dislike: przywrócony **szacunkowy** licznik łapek w dół na stronach filmów YouTube i Shorts. Etykieta „RYD” jest umieszczana obok przycisku w interfejsie, a gdy elementu nie uda się znaleźć, w małym panelu. RYD nie jest oficjalnym licznikiem YouTube. Brak danych nie jest wyświetlany jako zero.
- Wykorzystano publiczny odczyt GET https://returnyoutubedislikeapi.com/votes?videoId=... z walidacją identyfikatora oraz formatu odpowiedzi, cache w pamięci, limitem 25 zapytań/min i 1000/dobę w procesie, oraz przerwą po HTTP 429. Aplikacja nie oddaje głosów ani nie zmienia działania przycisku YouTube. Usługa otrzymuje pełny identyfikator filmu i adres IP połączenia. Opcja jest domyślnie włączona (na życzenie użytkownika), można ją wyłączyć w Ochrona → Ulepszenia YouTube.
- Atrybucja: **Return YouTube Dislike** — https://www.returnyoutubedislike.com/ (projekt zewnętrzny). Własna implementacja wyświetlania danych w NordShield, nie instalacja ich oficjalnego rozszerzenia.
- Tryb skupienia (opcjonalny, domyślnie wyłączony): ukrywanie niektórych półek i kart Shorts oraz sekcji komentarzy na YouTube. Bez modyfikacji treści filmu; funkcje mogą wymagać dostosowania po zmianach HTML YouTube.
- Windows: RYD pobiera dane przez tę samą sesję Electron. Android obsługuje systemowy, bezpośredni i własny proxy HTTP; przy własnym proxy HTTPS/SOCKS5 RYD jest wstrzymany, żeby nie omijać proxy. Pozostałe lokalne filtry nadal działają.
- Android: versionCode 3, podpis testowy taki sam jak w wersji 1.0/1.1; instalacja aktualizacji bez zmiany identyfikatora pakietu.
- Weryfikacja: rzeczywiste publiczne API RYD odpowiedziało na żądanie testowe; przetestowano walidację, limity, cache i symulację DOM. Nie sprawdzono faktycznego interfejsu YouTube na fizycznym Windows/Android, więc po zmianach witryny licznik może trafić do panelu awaryjnego lub wymagać korekty.

## Nowości w wersji 1.1
- Rozszerzona lista StevenBlack/hosts (91 973 przetworzone domeny z kopii źródłowej z 18 grudnia 2026; 91 989 unikatowych domen po połączeniu z filtrem wbudowanym Windows, bez dodatkowych reguł użytkownika). Kopia offline jest w aplikacji.
- Automatyczne pobranie przy starcie, jeśli od ostatniej udanej aktualizacji/próby upłynęła godzina, i kontrola co godzinę podczas pracy aplikacji. Można wyłączyć tryb automatyczny i używać „Aktualizuj teraz”. Aktualizacja sprawdza poprawność rozmiaru i formatu oraz zachowuje ostatnią sprawną listę w przypadku błędu. Aktualizacja nie zmienia własnych dodatkowych reguł. Lista zewnętrzna może zawierać fałszywe trafienia; wyłącz rozszerzoną listę lub dodaj wyjątek dla witryny.
- YouTube: eksperymentalne filtrowanie znanych ścieżek reklamowych, ukrywanie niektórych elementów reklamowych, próby kliknięcia dostępnego przycisku pomijania oraz przyspieszenia/wyciszenia wyraźnie oznaczonej reklamy. Po zakończeniu reklamy ustawienia wideo są przywracane. Nie gwarantuje pominięcia mechanizmów reklam serwowanych w tym samym strumieniu.
- Blokada pop-up: blokuje nowe okna otwierane przez witryny, również niektóre celowe linki w nowej karcie. W Windows użyj menu kontekstowego lub wyłącz blokadę na czas logowania. Android pozwala po wyłączeniu blokady przekierować jawny link do bieżącej karty; skryptowe okna nadal są ograniczone.
- SponsorBlock: automatyczne pomijanie zgłoszonych odcinków sponsorskich, opcjonalnie autopromocji, z przyciskiem Cofnij. Działa na rozpoznanych adresach /watch i /shorts YouTube, nie na transmisjach na żywo. Dane są pobierane z https://sponsor.ajay.app/ przy użyciu czteroznakowego prefiksu SHA-256 ID filmu, a dopasowanie pełnego ID odbywa się lokalnie. Serwis zewnętrzny otrzymuje prefiks i adres IP połączenia. Wyniki są buforowane. SponsorBlock można wyłączyć.
- Android: dla natywnych pobrań listy i SponsorBlock obsługiwany jest tryb systemowy, bezpośredni i własny proxy HTTP. Przy własnym proxy HTTPS/SOCKS5 te pobrania są wstrzymane, aby nie omijać skonfigurowanego pośrednika; lokalna blokada dalej działa. W Windows obie funkcje używają sesji przeglądarki.
- Liczniki rozróżniają żądania zablokowane, interwencje YouTube, okna i pominięcia SponsorBlock. Liczba interwencji YT nie jest dowodem skutecznego usunięcia reklamy.
- Android: APK podpisano tym samym kluczem testowym co 1.0, nowy versionCode=2. Instalacja jako aktualizacja powinna zachować dane, jeśli poprzednia wersja ma ten sam podpis.

## Windows x64 (Windows 10/11)
1. Rozpakuj całe archiwum wersji portable do jednego folderu (nie uruchamiaj bezpośrednio z ZIP).
2. Uruchom NordShield.exe. To niesygnowany kod aplikacji oparty na oficjalnym Electronie; Windows może wyświetlić SmartScreen. Wersja portable nie wymaga instalacji Electron ani Node.js.
3. Po przejściu na stronę masz karty, zakładki, cofanie, odświeżanie i wyszukiwanie DuckDuckGo. Otwórz przycisk Ochrona/⚙ aby zmienić ustawienia.
4. Adblock jest włączony domyślnie. W panelu można wyłączać go globalnie lub dla wybranej domeny, importować plik txt/hosts (maks. 4 MB) i usuwać dane witryn.
5. Proxy: wybierz tryb systemowy, bez proxy lub własne proxy (np. http://host:8080, https://host:443, socks5://127.0.0.1:1080). Własny serwer bez uwierzytelniania; bez automatycznego fallbacku direct w konfiguracji. Proxy nie jest VPN ani gwarancją anonimowości.
6. DNS: wybierz NextDNS i wpisz własny sześcioznakowy identyfikator profilu lub wybierz AdGuard DNS, zastosuj i odśwież stronę. Tryb systemowy/automatyczny domyślnie. Chromium ma skonfigurowany DoH w trybie secure dla obu dostawców. Jeśli proxy rozwiązuje nazwę zdalnie, może ominąć DoH. DNS i VPN mogą także wzajemnie wpływać na rozwiązywanie nazw.
7. VPN: zainstaluj oficjalny WireGuard z https://www.wireguard.com/install/, wybierz zaufany profil .conf w panelu. Plik powinien mieć nazwę 1–15 znaków (A-Z, cyfry, _ . + = -), bez dyrektyw skryptowych. Kliknij Połącz i potwierdź UAC. Rozłącz w tym panelu. Po rozłączeniu serwis zostaje usunięty poleceniem WireGuard. Jeśli zamkniesz przeglądarkę bez rozłączenia, tunel systemowy może nadal działać. Uruchom oficjalny klient lub zarządzanie usługami, jeżeli chcesz go zatrzymać.
8. Status usługi oznacza stan lokalnego tunelu, nie udany handshake/zdalny serwer. Nie ma wbudowanego kill switcha. Profil może kierować przez VPN tylko wybrane sieci.

## Android 11+ (arm64-v8a, armeabi-v7a, x86, x86_64)
1. Skopiuj APK na telefon i uruchom. Android może wymagać zezwolenia instalacji z aplikacji, z której otwierasz plik. APK jest podpisany kluczem testowym, poza Google Play.
2. Wersja Android używa aktualnego systemowego WebView; zaktualizuj Android System WebView lub Chrome. W aplikacji jest pojedyncza karta i wyszukiwanie.
3. Ochrona/⚙ → lista domen, włączanie blokady, wyjątki, czyszczenie danych, proxy.
4. Ochrona → Prywatny DNS — wybierz NextDNS (wpisz własny identyfikator profilu) lub AdGuard, skopiuj nazwę hosta i otwórz ustawienia. W systemie wybierz Sieć Internet → Prywatny DNS → nazwa hosta (na różnych telefonach sekcja jest w innych miejscach). NextDNS: <ID-profilu>.dns.nextdns.io, AdGuard: dns.adguard-dns.com. Nie wprowadzaj adresu https:// w polu DNS-over-TLS. Aplikacja nie może zmieniać ustawień systemowego DNS bez udziału użytkownika.
5. WireGuard VPN: importuj własny profil .conf; aplikacja przechowuje go w swoim prywatnym katalogu, z wyłączoną kopią zapasową. Połącz i zatwierdź systemowy dialog VPN. Wbudowany jest oficjalny silnik tunelu WireGuard GoBackend. Zamknięcie aktywności nie musi zatrzymać tunelu — rozłącz w panelu albo ustawieniach systemowych. Zależnie od profilu tunel może obejmować cały ruch lub tylko wybrane sieci.
6. Stan aktywnego tunelu i liczniki RX/TX nie są testem braku wycieków lub udanego połączenia. Nie ma własnego kill switcha. Ustawienia systemowego VPN mogą rozbudować ochronę; sprawdź kompatybilność na swoim telefonie.
7. Zmiana proxy dotyczy tylko WebView i wymaga obsługi PROXY_OVERRIDE w silniku. Sprawdź połączenie po odświeżeniu. Nie ustawiaj niezaufanych proxy.

## Testy i ograniczenia
- Testy jednostkowe logiki domen, aktualizacji list, URL, konfiguracji proxy i symulacji odtwarzacza/SponsorBlock Windows (23 testy): `cd windows && npm test`.
- Blokada domen nie jest pełnym silnikiem filtrów EasyList/uBlock. Filtry YouTube ukrywają wybrane elementy reklamowe oraz próbują pomijać lub przyspieszać oznaczone reklamy. Nie gwarantują blokowania wszystkich reklam YouTube/streamów. Android WebView nie przekazuje wszystkich żądań (np. części przekierowań, service workerów); blokada nie jest systemowa. Licznik dotyczy tylko żądań zablokowanych lokalnie, nie DNS.
- W wersji 1.2 brak obsługi pobrań, uprawnień witryn (kamera/mikrofon/lokalizacja), logowania do proxy, automatycznej aktualizacji silnika, pełnego zarządzania historią i bezpiecznego kill switcha. Nie używaj jako jedynej ochrony dla danych wrażliwych.
- Nie wykonano testów działania na fizycznym Windows/Android, rzeczywistego odtwarzania YouTube ani z własnym serwerem WireGuard. Sprawdzono rzeczywistą odpowiedź API SponsorBlock dla testowego publicznego wideo i pobrano listę StevenBlack, a logikę odtwarzacza przetestowano na symulatorze DOM. APK skompilowano i weryfikowano podpis; pakiet Windows oparty na pobranym Electron v45.8.2 (weryfikacja sumy SHA-256 wydawcy). Przed użyciem na ważnym połączeniu przetestuj proxy, DNS oraz VPN osobno i razem. Sprawdź publiczne IP, DNS, IPv6 i WebRTC; upewnij się, co dzieje się po rozłączeniu tunelu.
- NextDNS: https://test.nextdns.io/ (na urządzeniu; sprawdza aktualny DNS, a nie bezpieczeństwo całej aplikacji). | AdGuard: https://adguard-dns.io/pl/public-dns.html.

## Kod źródłowy i budowanie
- Windows: Node.js LTS, `npm install`, `npm start` lub Uruchom_Windows.bat. Chromium/Electron: MIT, licencje Chromium w dystrybucji portable.
- Android: Android Studio, JDK 17, Android SDK 35, Gradle 8.11.1; otwórz folder android, wykonaj `gradle :app:assembleDebug`. Zależności: AndroidX WebKit 1.12.1, WireGuard tunnel 1.0.20260102 (Apache-2.0), core library desugaring. APK dostarczony skompilowano bez Gradle przy pomocy javac, aapt2, D8 i apksigner, ponieważ repozytorium pluginów Gradle nie było osiągalne dla JVM w środowisku testowym.
- Nie publikuj osobistego identyfikatora profilu NextDNS w publicznym repozytorium bez jego usunięcia. Konfiguracje WireGuard zawierają klucze prywatne i nie powinny być udostępniane.

## Dokumentacja
- https://www.electronjs.org/docs/latest/api/app#appconfigurehostresolveroptions
- https://www.electronjs.org/docs/latest/api/session
- https://developer.android.com/reference/androidx/webkit/ProxyController
- https://www.wireguard.com/embedding/
- https://git.zx2c4.com/wireguard-windows/tree/docs/enterprise.md
- https://adguard-dns.io/pl/public-dns.html

- https://github.com/StevenBlack/hosts — lista i licencja MIT (oryginalne komentarze źródeł zachowane)
- https://github.com/ajayyy/SponsorBlock/wiki/K-Anonymity — publiczne API i prywatność

- https://www.returnyoutubedislike.com/docs/fetching — dokumentacja GET RYD
- https://www.returnyoutubedislike.com/docs/usage-rights — atrybucja i limity API
