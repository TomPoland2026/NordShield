# NordShield 1.3.4 — wersja główna

Najnowsze główne wydanie funkcjonalne NordShield dla Windows i Androida. Obejmuje blokowanie reklam i trackerów, lokalne listy aktualizowane co godzinę lub ręcznie, własne proxy, NextDNS/AdGuard, WireGuard z własnym profilem, SponsorBlock, szacunkowe łapki w dół na YouTube, pełny ekran, panel multimedialny i odtwarzanie w tle. Uniwersalna obsługa okien oraz wyjątki zgodności nie zawierają wbudowanych nazw witryn.

## Pliki i instalacja
- **Windows x64 Portable** — rozpakuj całe archiwum i uruchom NordShield.exe. Wersja niesygnowana, zawiera oficjalny Electron z jego licencjami.
- **Android CI debug** (jeżeli kompilacja zakończy się powodzeniem) — testowe APK podpisane kluczem środowiska CI, do instalacji na urządzeniu bez wcześniejszego APK o innym podpisie. Nie zastępuje wcześniejszego prywatnego APK podpisanego odrębnym kluczem. Nie usuwaj istniejącej aplikacji bez kopii potrzebnych danych. Właściciel projektu może użyć poprzednio dostarczonego APK 1.3.4 z zachowanym podpisem do aktualizacji swojej instalacji.
- Kod źródłowy i instrukcje kompilacji: repozytorium oraz README.md/README_PL.md.

## Stan
Wersja główna obecnego prototypu. 43 testy Node oraz 74 sprawdzenia logiki Java przeszły w środowisku roboczym; lokalny APK 1.3.4 został skompilowany i zweryfikowano podpis. Poprzedni wariant obsługi okien został potwierdzony przez użytkownika. Nie wykonano pełnych testów 1.3.4 na fizycznych urządzeniach, audytu bezpieczeństwa ani weryfikacji wszystkich witryn. VPN wymaga własnego profilu, a blokada reklam nie jest gwarancją usunięcia wszystkich reklam. Nie używaj jako jedynej ochrony ważnych danych.
