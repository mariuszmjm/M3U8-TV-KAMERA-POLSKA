# Pilot paska informacji
Otwórz /test/lg-info/. Kopia odtwarzacza pogodowego z dnia wdrożenia, korzystająca z tej samej playlisty, kart i weather.js. Ustawienia pilota przechowywane oddzielnie. Pasek zawiera informacje dla 10 miast; pozostałe kamery bez paska. Automatyczny import publicznej tabeli MKiDN co 12 godzin, tylko polskie miasta pilota; Praga na razie z opisem. Wydarzenia startowe z oficjalnych stron Opola i Opery Krakowskiej. Daty końcowe sprawdzane również w przeglądarce. Nie pobiera stron z telewizora. Aktualizacja danych tylko w data.json. W razie błędu źródła zachowywane są nieprzeterminowane wpisy. Wersja właściwa /test/lg-weather/ pozostaje bez zmian. Tryby auto/wydarzenia/miejsca/wyłączony; regulacja krycia, rozmiaru, czasu rotacji. Brak animacji ciągłej, zmiana całej wiadomości.

## Dwa paski i pilot
Dwa paski równocześnie: TURYSTYKA na górze, WYDARZENIA poniżej. Bez powtarzania nazwy miejscowości w etykietach. Brak wydarzeń w bazie oznaczony jawnie. Dla kamer spoza pilota paski ukryte. Niebieski w pełnym ekranie włącza/wyłącza oba paski; żółty pogodę; czerwony poprzednia kamera, zielony następna. Ulubione nadal w menu. Wysokość, krycie i czas zmiany zachowane; bez przełączania trybu wydarzenia/miejsca. Oba paski mają własną rotację. Pozostałe funkcje bez zmian.

## 2.1 – odporność uruchomienia
Pasek i jego startowe dane są osadzone w HTML, a pełna baza data.json pobierana niezależnie z limitem czasu 8 s. Skrypty pogody i HLS.js ładowane asynchronicznie, by nie blokować startu playlisty. Playlista: limit 12 s, jawny komunikat błędu i ponowienie po 15 s przy starcie. Przy pierwszym uruchomieniu domyślna kamera Opole – Ratusz, zachowanie ostatniej kamery w pilocie. Aktualizacja informacji nie blokuje obrazu.

## 3.0 – wszystkie kamery
Dane miejscowości wynikają z rejestru pogody (dokładne klucze grupa+nazwa oraz identyfikatory GPS). Import MKiDN obejmuje wszystkie jednoznaczne polskie miejscowości. Wikipedia PL: maksymalnie 60 tytułów na przebieg, 20 w jednym zapytaniu, kontrola współrzędnych do 15 km, brak stron ujednoznaczniających; cache 90 dni dla opisów i 30 dni dla braku wyniku. Informacje bazowe GPS są widoczne od razu; opisy uzupełniają się stopniowo. Brak danych nie jest brakiem wydarzeń w rzeczywistości. Kamery nierozpoznane pokazują komunikat, kanały TV pozostają bez pasków. Nie pobiera się dodatkowych stron z TV. Źródło i licencja Wikipedii w JSON.

## Radio Finder

**Katalog LG** zawiera stacje startowe, katalog LG-INFO i zapisane stacje. Przycisk **Kraj** otwiera listę Radio Browser z polskimi nazwami. Wpisz nazwę lub kod kraju albo wybierz go strzałkami. **Cały świat** usuwa ograniczenie do jednego kraju. Zakładka **Online** i przycisk **Szukaj w Radio Browser** uruchamiają wyszukiwanie. Na małym ekranie użyj **Kraj i filtry**.

Możesz wpisać nazwę, gatunek i język (np. „jazz” i „english”), wybrać kodek, ustawić sortowanie i liczbę wyników na stronie. Strzałki obok numeru strony pobierają kolejne wyniki. Domyślne filtry pokazują stacje HTTPS bez HLS, oznaczone przez katalog jako sprawne. **Wyczyść** wyłącza filtry. Przy stacjach HTTP można sprawdzić szczegóły i skopiować adres. Odtwarzanie wymaga bezpiecznego strumienia i kodeka obsługiwanego przez przeglądarkę.

- **3** otwiera Radio Finder. **OK** na stacji włącza radio. Ponowne OK na grającej stacji lub Wstecz zamyka panel.
- **←** z nazwy stacji przenosi do wyboru kraju. **→** i **OK** zapisują gwiazdkę. Przy co najmniej dwóch ulubionych **6** i **7** zmieniają stację wśród ulubionych. Gwiazdki każdej aplikacji są zapisywane lokalnie i widoczne też w katalogu drugiej aplikacji w tej samej przeglądarce.
- Kwadraty przy nazwach pozwalają zbudować listę **Wybrane** z różnych wyszukiwań. **Test i eksport** sprawdza do 100 stacji jednocześnie w partiach po trzy. Test czyta do 16 KiB strumienia i sprawdza dostęp CORS oraz trzy kolejne ramki MP3.
- Można skopiować adresy lub pobrać M3U, CSV i JSON dla LG. Eksport obejmuje bezpośrednie adresy HTTPS bez HLS. Domyślnie uwzględnia tylko potwierdzone próbki. Przycisk **…** otwiera adres i test pojedynczej stacji.

**Dodaj / importuj** otwiera edycję własnych stacji, import JSON, tworzenie kopii i diagnostykę. Aby zmienić własną stację, wybierz **Moje stacje → … → Edytuj stację**. Do słuchania razem z kamerą najlepiej wybrać MP3 z CORS. Odsłuch innych kodeków korzysta z odtwarzacza przeglądarki i na części telewizorów może wstrzymać obraz. Klawisz **8** na pełnym ekranie pozwala przełączyć dźwięk między radiem, kamerą i ciszą.

## YouTube i pilot

Wskaźnikiem Magic Remote można wybrać „Pomiń” bezpośrednio w filmie, jeśli YouTube pokaże taki przycisk. **Czerwony**, **Steruj YouTube** lub pierwsza pozycja menu **OK** na pełnym ekranie przekazują sterowanie odtwarzaczowi na 15 sekund. Przyciski LG-INFO znajdują się pod obrazem. Kliknięcie **Powrót** lub upływ czasu przywraca sterowanie kamerami. Przy pełnym obrazie bez pasków użyj czerwonego lub menu OK.

Odliczanie dotyczy wyłącznie powrotu pilota. LG-INFO nie ma dostępu do przycisków wewnątrz ramki YouTube. Obsługa strzałek w odtwarzaczu zależy od wersji webOS. Jeżeli klawisze docierają do LG-INFO, zielony lub **0** również kończy sterowanie odtwarzaczem. W menu OK pozostały dwa tryby 45-sekundowe. W trybie B strzałka w górę przenosi sterowanie z przycisku powrotu do filmu.
