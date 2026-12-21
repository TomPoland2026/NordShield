# NordShield Browser — Android 1.3.5 / Windows 1.3.4

**Kod główny: Android 1.3.5 · Windows 1.3.4** · [Wydania GitHub](https://github.com/TomPoland2026/NordShield/releases) · [Informacje o wydaniu](RELEASE_NOTES.md)

Gałąź `main` jest głównym kanałem projektu. Ostatnie opublikowane wydanie Windows: [v1.3.4](https://github.com/TomPoland2026/NordShield/releases/tag/v1.3.4). Pakiet Android CI debug, jeżeli dostępny, ma osobny podpis i nie nadaje się do aktualizacji instalacji podpisanej wcześniejszym kluczem. 

Polskojęzyczny prototyp przeglądarki internetowej z filtrem domen reklamowych i trackerów, wsparciem własnego proxy, szyfrowanego DNS oraz WireGuard. Nie jest usługą VPN, pośrednikiem proxy ani produktem anonimowości. Nie wysyła własnej telemetrii. Domyślne opcje aktualizacji listy i SponsorBlock łączą się z odpowiednimi wbudowanymi usługami HTTPS; można je wyłączyć. Strony, dostawca DNS, proxy oraz VPN mogą rejestrować ruch zgodnie z ich zasadami.

## Poprawka 1.3.5 — pełny ekran Android
- Natywne żądania pełnego ekranu obsługiwane również w jednorazowo otwartym oknie odtwarzacza, z osadzeniem widoku w jego własnym oknie.
- Przycisk ⛶ w głównej przeglądarce i dodatkowym oknie: ukrywa paski przeglądarki i systemu, przełącza na orientację poziomą (jeśli system pozwala). Dopasowuje widoczne wideo HTML5 albo pojedynczą dominującą ramkę odtwarzacza. Nie wymusza uprawnień fullscreen w witrynach ani nie zmienia filtrów reklam.
- Wstecz lub przycisk wyjścia przywraca układ, orientację i style strony. Gdy odtwarzacz nie pozwala na dopasowanie, pozostaje możliwość powiększenia całej strony.
- Windows 1.3.4 pozostaje bez zmian. Testy kompilacji nie zastępują prób na fizycznym telefonie.

## Poprawki 1.3.4 — uniwersalne ustawienia okien i zgodności
- Oddzielna sekcja **Wyskakujące okna i zgodność witryn**. Blokada globalna, jednorazowe zezwolenie przez 20 s na dowolnej witrynie HTTPS, ostatni zablokowany link, diagnostyka.
- Tryb zgodności bieżącej domeny i jej subdomen można zapisać/wyłączyć, usunąć indywidualnie lub zresetować. Zapisane wyjątki ze starszej wersji pozostają; nowe instalacje i brak zapisanych wyjątków oznaczają pełną ochronę na wszystkich stronach. Jeżeli dawny automatyczny profil nie był zapisany, włącz zgodność dla bieżącej witryny ręcznie. Brak wbudowanych nazw serwisów.
- Zgodność ogranicza rozszerzoną listę i na Androidzie pozwala na zewnętrzne cookies. Nie oznacza zaufania do witryny. Jednorazowe otwarcie okna nie wymaga zgodności; może otworzyć reklamę. Android versionCode 8.
- Ustawienia są lokalne. Diagnostyka wyświetla domeny i błędy w bieżącym widoku, bez zapisywania raportu na dysku lub wysyłania do internetu.

## Poprawki 1.3.3 — Play nie reaguje
- Ochrona → Zgodność odtwarzaczy wideo → Zezwól raz (20 s). Po potwierdzeniu kliknij Play na zgodnej witrynie. Pozwala na jedno rzeczywiste nowe okno utworzone przez witrynę (także początkowe about:blank); kolejne pozostają blokowane. Windows pokazuje adres w normalnej karcie; Android w osobnym oknie z etykietą hosta i przyciskiem Zamknij. Android po jawnej zgodzie chwilowo dopuszcza także opóźnione skryptowe otwarcie okna oraz start multimediów, bez zmiany ustawień innych witryn. Okno może pojawić się jeszcze przed kliknięciem Play. Okno może być reklamą; zamknij je, jeśli tak jest.
- Diagnostyka odtwarzaczy wyświetla domeny blokad, próby nowych okien i błędy sieci bieżącego widoku. Nie zbiera pełnych URL ani nie wysyła raportu do sieci. Zabezpieczenia TLS, Safe Browsing, blokada pobierania i uprawnień, proxy oraz VPN pozostają bez zmian.
- Nie sprawdzono działania wybranej witryny na fizycznych urządzeniach. Android versionCode 7.

## Poprawki 1.3.2 — zgodność osadzonych odtwarzaczy
- Domyślnie aktywny profil zgodności wyłącznie na HTTPS dla wybranych witryn i ich subdomen. Rozszerzona lista hosts nie blokuje tam żądań HTTPS, jeśli domena nie jest na podstawowej ani własnej liście. Na pozostałych stronach wszystkie dotychczasowe filtry działają normalnie.
- Android zezwala na zewnętrzne cookies w wybranym profilu; na innych stronach są nadal wyłączone. Zgodność można wyłączyć w ustawieniach ochrony. Na tych stronach mogą pojawić się dodatkowe reklamy i trackery; lista rozszerzona obejmuje też szkodliwe domeny. Nie jest to ocena bezpieczeństwa witryny.
- Blokada automatycznych nowych okien nadal działa. W ustawieniach można sprawdzić domenę ostatniego zablokowanego linku HTTPS z wybranej witryny i ręcznie potwierdzić jego otwarcie (Android: tylko bezpośrednio kliknięty link). Nie obchodzimy ograniczeń serwisu, logowania, DRM, TLS ani DNS. DNS może niezależnie blokować host odtwarzacza.
- Nie sprawdzono odtwarzania na żywo na fizycznych urządzeniach. Android versionCode 6.

## Poprawki 1.3.1
- **Windows:** dotychczasowe ogólne odrzucanie uprawnień obejmowało również `fullscreen`. Zezwolenie dotyczy teraz wyłącznie standardowego żądania pełnego ekranu z aktywnej karty HTTP(S); nadal odrzucamy samoczynny pełny ekran, kamerę, mikrofon, przechwytywanie ekranu oraz pozostałe uprawnienia. Nowy przycisk **⛶** i skrót **F11** przełączają natywny pełny ekran okna, rozszerzają WebContentsView do całego obszaru klienta i próbują uruchomić natywny pełny ekran wideo. Jeśli API strony odmówi, zastosowane jest powiększenie CSS w pełnoekranowym oknie. Esc lub F11 przywraca zwykły widok. W układach z niestandardowym osadzonym odtwarzaczem przycisk może powiększyć samą stronę, nie film.
- **Android — poprawione tło:** po uruchomieniu filmu/muzyki wybierz Media → Włącz odtwarzanie w tle. Poczekaj na komunikat **Tło aktywne** i powiadomienie systemowe; dopiero potem naciśnij Home telefonu lub zablokuj ekran. Użytkownik może zawsze wstrzymać lub zakończyć odtwarzanie w powiadomieniu. Domyślnie tryb tła jest wyłączony. Własny WebView odracza callback ukrycia okna/rodzica tylko podczas jawnie włączonej sesji; po wyłączeniu, zmianie strony, zamknięciu lub jawnie ukrytym widoku przywraca zwykły cykl życia. Nie zastępuje API widoczności witryny skryptem i nie przenosi strumienia poza sesję przeglądarki. Usługa foreground potwierdza rozpoczęcie działania i w trakcie potwierdzonego odtwarzania może utrzymywać procesor aktywny przy wygaszonym ekranie (PARTIAL_WAKE_LOCK z limitem 2 minut odnawianym przy postępie odtwarzania). Pauza, zatrzymanie i koniec usługi zwalniają blokadę. Może zwiększyć zużycie baterii w czasie słuchania.
- **Miniokno Android:** Media → Miniokno systemowe (obraz w obrazie) wyświetla aktywny film nad innymi aplikacjami, jeśli telefon obsługuje PiP i udzielono zgody systemowej. To niezależna opcja zapasowa; miniokno nie gwarantuje dźwięku po zablokowaniu ekranu.
- WebView, reguły poszczególnych serwisów i zarządzanie energią mogą nadal ograniczać odtwarzanie; aplikacja nie obchodzi DRM ani nie pobiera nieautoryzowanego strumienia. Jeżeli nadal zatrzymuje się po Home/lock, sprawdź stan powiadomienia i opcjonalnie ustaw Bateria → NordShield → Bez ograniczeń (nazwa zależy od telefonu). Przydatna będzie informacja, czy powiadomienie pozostaje aktywne i jaka jest wersja Android/System WebView. Brak testu na fizycznym Windows/Android lub emulatorze — zweryfikowano kompilację i logikę.
- Testy: **37 testów Node** oraz **16 kombinacji reguły odraczania widoczności Androida**. Android versionCode 5 i versionName 1.3.1. Klucz testowy poprzedniego prywatnego APK pozostał ten sam.

## Nowości w wersji 1.3 — film i muzyka
- **Media** na pasku przeglądarki: otwórz film albo muzykę i naciśnij przycisk. Uniwersalny panel działa ze standardowymi elementami HTML5 video/audio na bieżącej stronie, również na YouTube. Rozpoznaje aktualnie odtwarzany element, nie otwiera drugiej kopii strumienia, nie uruchamia samoczynnie audio. Zawiera odtwarzanie/pauzę, przewijanie ±10 s i suwak pozycji (dla mediów ze znanym czasem).
- **Powiększ** w panelu rozciąga obraz do obszaru strony, a dla audio powiększa sam panel sterowania. Dopasuj/Wypełnij zmienia proporcje wyświetlania. Zoom 100%/125%/150%/200% zmienia skalę obrazu (może przycinać krawędzie); Pomniejsz lub Zamknij przywraca poprzedni styl. Na stronach z niestandardowym układem użyj natywnego pełnego ekranu, jeśli CSS nie pozwoli na powiększenie.
- **Pełny ekran**: działa poprzez natywne API odtwarzacza. Android implementuje oba callbacki WebChromeClient; Wstecz zamyka pełny ekran. Windows obsługuje ekran w widoku karty i Escape. Opcjonalny **Miniokno** (Picture-in-Picture) pojawia się, gdy API przeglądarki i odtwarzacz na to pozwalają.
- **Windows — Tło**: domyślnie włączone. Zachowuje otwartą kartę, ogranicza usypianie jej przez Electron i pozwala kontynuować media podczas zmiany kart lub minimalizacji. Symbol ♫ oznacza słyszalną kartę. Wyłączenie funkcji wstrzymuje rozpoznane media HTML5 na ukrytych kartach; podczas minimalizowania próbuje je wstrzymać.
- **Android — Media → Włącz odtwarzanie w tle**: najpierw uruchom film/muzykę i włącz opcję. Potem naciśnij systemowy Home lub zablokuj ekran. Użytkownik uruchamia usługę foreground typu mediaPlayback z sesją multimedialną i powiadomieniem Odtwórz/Pauza/Zakończ; nie uruchamia się ona samoczynnie. Powiadomienie nie ujawnia adresu strony, tytułu filmu ani identyfikatora profilu. Funkcja zatrzymuje się po zamknięciu zadania/nawigacji do nowej strony, braku rozpoznanego odtwarzacza lub dłuższej pauzie. Nie przenosi streamu do osobnego odtwarzacza ani nie pobiera pliku. 
- **Ograniczenia:** panel wymaga dostępnego elementu HTML5 w głównym dokumencie, nie ingeruje w obce ramki, DRM lub mechanizmy kontroli dostępu. Niektóre witryny (w tym YouTube) mogą zatrzymywać odtwarzanie przy zablokowanym ekranie, a Android/WebView może wstrzymywać stronę lub zakończyć proces. Usługa foreground zwiększa szanse ciągłego odtwarzania, ale nie jest gwarancją pracy w tle dla każdej witryny i urządzenia. Funkcje nie zastępują subskrypcji ani uprawnień usług. Nie testowano na fizycznym telefonie lub Windows.
- Android wersja 1.3: versionCode 4. Budowa z tego repozytorium debug używa klucza lokalnego. Gotowy pakiet testowy dla wcześniejszych wersji aplikacji jest podpisany tym samym kluczem testowym co poprzednie prywatne APK; klucza nie ma w repozytorium.
- Testy jednostkowe: 30 testów (7 nowych testów symulacji audio/wideo, powiększenia, przywracania stylu, przewijania i pełnego ekranu).

## Publiczna wersja kodu
- Własny identyfikator NextDNS wpisuje się lokalnie w ustawieniach, bez profilu domyślnego zaszytego w kodzie. AdGuard jest nadal gotowy do użycia.
- To repozytorium zawiera kod źródłowy; publikowane pliki instalacyjne, jeżeli kompilacja CI się powiodła, znajdują się w sekcji Releases. Z publicznego kodu można zbudować aplikacje według instrukcji poniżej. Androidowy build debug ma lokalny klucz debug; nie jest to podpis wcześniejszego APK. Wersje o różnym podpisie nie mogą zostać zainstalowane jako aktualizacja bez migracji.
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

Jeśli aktualizujesz wariant ze wstępnie zapisanym profilem NextDNS, wpisz raz własne ID w ustawieniach DNS po aktualizacji; brak identyfikatora powoduje użycie trybu systemowego.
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
- Test powiększania Android (5 symulacji DOM): `node --test android/tests/android-fullscreen.test.js`. Lokalny APK 1.3.5 skompilowano i zweryfikowano podpis zgodny z poprzednim lokalnym APK.
- Testy jednostkowe logiki domen, aktualizacji list, URL, konfiguracji proxy i symulacji odtwarzacza/SponsorBlock Windows (43 testy): `cd windows && npm test`.
- Blokada domen nie jest pełnym silnikiem filtrów EasyList/uBlock. Filtry YouTube ukrywają wybrane elementy reklamowe oraz próbują pomijać lub przyspieszać oznaczone reklamy. Nie gwarantują blokowania wszystkich reklam YouTube/streamów. Android WebView nie przekazuje wszystkich żądań (np. części przekierowań, service workerów); blokada nie jest systemowa. Licznik dotyczy tylko żądań zablokowanych lokalnie, nie DNS.
- W wersji 1.3.4 brak obsługi pobrań, uprawnień witryn (kamera/mikrofon/lokalizacja), logowania do proxy, automatycznej aktualizacji silnika, pełnego zarządzania historią i bezpiecznego kill switcha. Nie używaj jako jedynej ochrony dla danych wrażliwych.
- Nie wykonano testów działania na fizycznym Windows/Android, rzeczywistego odtwarzania YouTube ani z własnym serwerem WireGuard. Sprawdzono rzeczywistą odpowiedź API SponsorBlock dla testowego publicznego wideo i pobrano listę StevenBlack, a logikę odtwarzacza przetestowano na symulatorze DOM. APK skompilowano i weryfikowano podpis; pakiet Windows oparty na pobranym Electron v45.8.2 (weryfikacja sumy SHA-256 wydawcy). Przed użyciem na ważnym połączeniu przetestuj proxy, DNS oraz VPN osobno i razem. Sprawdź publiczne IP, DNS, IPv6 i WebRTC; upewnij się, co dzieje się po rozłączeniu tunelu.
- NextDNS: https://test.nextdns.io/ (na urządzeniu; sprawdza aktualny DNS, a nie bezpieczeństwo całej aplikacji). | AdGuard: https://adguard-dns.io/pl/public-dns.html.

## Kod źródłowy i budowanie
- Windows: Node.js LTS, `npm install`, `npm start` lub Uruchom_Windows.bat. Chromium/Electron: MIT, licencje Chromium w dystrybucji portable.
- Android: Android Studio, JDK 17, Android SDK 35, Gradle 8.11.1; otwórz folder android, wykonaj `gradle :app:assembleDebug`. Zależności: AndroidX WebKit 1.12.1, WireGuard tunnel 1.0.20260102 (Apache-2.0), core library desugaring. APK dostarczony skompilowano bez Gradle przy pomocy javac, aapt2, D8 i apksigner, ponieważ repozytorium pluginów Gradle nie było osiągalne dla JVM w środowisku testowym.
- Nie publikuj osobistego identyfikatora profilu NextDNS w publicznym repozytorium bez jego usunięcia. Konfiguracje WireGuard zawierają klucze prywatne i nie powinny być udostępniane.

## Dokumentacja
- https://www.electronjs.org/docs/latest/api/app#appconfigurehostresolveroptions
- https://www.electronjs.org/docs/latest/api/session
- https://www.electronjs.org/docs/latest/api/web-contents
- https://developer.android.com/develop/ui/views/picture-in-picture
- https://developer.android.com/develop/background-work/background-tasks/awake/wakelock/set
- https://developer.android.com/reference/android/webkit/WebChromeClient
- https://developer.android.com/develop/background-work/services/fgs/service-types
- https://developer.android.com/reference/androidx/webkit/ProxyController
- https://www.wireguard.com/embedding/
- https://git.zx2c4.com/wireguard-windows/tree/docs/enterprise.md
- https://adguard-dns.io/pl/public-dns.html

- https://github.com/StevenBlack/hosts — lista i licencja MIT (oryginalne komentarze źródeł zachowane)
- https://github.com/ajayyy/SponsorBlock/wiki/K-Anonymity — publiczne API i prywatność

- https://www.returnyoutubedislike.com/docs/fetching — dokumentacja GET RYD
- https://www.returnyoutubedislike.com/docs/usage-rights — atrybucja i limity API
