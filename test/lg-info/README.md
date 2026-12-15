# Pilot paska informacji
Otwórz /test/lg-info/. Kopia odtwarzacza pogodowego z dnia wdrożenia, korzystająca z tej samej playlisty, kart i weather.js. Ustawienia pilota przechowywane oddzielnie. Pasek zawiera informacje dla 10 miast; pozostałe kamery bez paska. Automatyczny import publicznej tabeli MKiDN co 12 godzin, tylko polskie miasta pilota; Praga na razie z opisem. Wydarzenia startowe z oficjalnych stron Opola i Opery Krakowskiej. Daty końcowe sprawdzane również w przeglądarce. Nie pobiera stron z telewizora. Aktualizacja danych tylko w data.json. W razie błędu źródła zachowywane są nieprzeterminowane wpisy. Wersja właściwa /test/lg-weather/ pozostaje bez zmian. Tryby auto/wydarzenia/miejsca/wyłączony; regulacja krycia, rozmiaru, czasu rotacji. Brak animacji ciągłej, zmiana całej wiadomości.

## Dwa paski i pilot
Dwa paski równocześnie: TURYSTYKA na górze, WYDARZENIA poniżej. Bez powtarzania nazwy miejscowości w etykietach. Brak wydarzeń w bazie oznaczony jawnie. Dla kamer spoza pilota paski ukryte. Niebieski w pełnym ekranie włącza/wyłącza oba paski; żółty pogodę; czerwony poprzednia kamera, zielony następna. Ulubione nadal w menu. Wysokość, krycie i czas zmiany zachowane; bez przełączania trybu wydarzenia/miejsca. Oba paski mają własną rotację. Pozostałe funkcje bez zmian.

## 2.1 – odporność uruchomienia
Pasek i jego startowe dane są osadzone w HTML, a pełna baza data.json pobierana niezależnie z limitem czasu 8 s. Skrypty pogody i HLS.js ładowane asynchronicznie, by nie blokować startu playlisty. Playlista: limit 12 s, jawny komunikat błędu i ponowienie po 15 s przy starcie. Przy pierwszym uruchomieniu domyślna kamera Opole – Ratusz, zachowanie ostatniej kamery w pilocie. Aktualizacja informacji nie blokuje obrazu.

## 3.0 – wszystkie kamery
Dane miejscowości wynikają z rejestru pogody (dokładne klucze grupa+nazwa oraz identyfikatory GPS). Import MKiDN obejmuje wszystkie jednoznaczne polskie miejscowości. Wikipedia PL: maksymalnie 60 tytułów na przebieg, 20 w jednym zapytaniu, kontrola współrzędnych do 15 km, brak stron ujednoznaczniających; cache 90 dni dla opisów i 30 dni dla braku wyniku. Informacje bazowe GPS są widoczne od razu; opisy uzupełniają się stopniowo. Brak danych nie jest brakiem wydarzeń w rzeczywistości. Kamery nierozpoznane pokazują komunikat, kanały TV pozostają bez pasków. Nie pobiera się dodatkowych stron z TV. Źródło i licencja Wikipedii w JSON.

## Radio Finder w LG-INFO

Przycisk **Radio Finder** lub klawisz **3** otwiera listę bez zmiany kamery. Strzałki góra i dół wybierają stację. **OK** uruchamia radio. Ponowne **OK** na grającej stacji lub **Wstecz** zamyka panel. Przycisk **Wyłącz** przywraca dźwięk kamery, o ile nadawca go udostępnia. **8** na pełnym ekranie pozwala też wybrać ciszę.

Strzałka w prawo i **OK** przełączają gwiazdkę. Przy co najmniej dwóch ulubionych stacjach LG-INFO klawisze **6** i **7** zmieniają stację wśród ulubionych. W innym przypadku przechodzą po całym katalogu. Zapis dotyczy bieżącej przeglądarki. LG-INFO odczytuje też ulubione z LG-NEWS pod tym samym adresem witryny i pokazuje je na liście „Wszystkie”. Zmiany gwiazdek w LG-INFO nie zmieniają ustawień LG-NEWS.

Wpisywanie nazwy filtruje lokalny katalog. **Szukaj online** wysyła zapytanie do Radio Browser w zakresie Polska lub Cały świat. Do odtwarzania na LG wymagany jest bezpośredni strumień MP3 przez HTTPS z obsługą CORS. Nie każda stacja znaleziona online spełnia te warunki. Radio działa przez Web Audio, niezależnie od obrazu. Import JSON i edycja własnych stacji pozostają w ustawieniach.

## YouTube i pilot

Wskaźnikiem Magic Remote można wybrać „Pomiń” bezpośrednio w filmie, jeśli YouTube pokaże taki przycisk. **Czerwony**, **Steruj YouTube** lub pierwsza pozycja menu **OK** na pełnym ekranie przekazują sterowanie odtwarzaczowi na 15 sekund. Przyciski LG-INFO znajdują się pod obrazem. Kliknięcie **Powrót** lub upływ czasu przywraca sterowanie kamerami. Przy pełnym obrazie bez pasków użyj czerwonego lub menu OK.

Odliczanie dotyczy wyłącznie powrotu pilota. LG-INFO nie ma dostępu do przycisków wewnątrz ramki YouTube. Obsługa strzałek w odtwarzaczu zależy od wersji webOS. Jeżeli klawisze docierają do LG-INFO, zielony lub **0** również kończy sterowanie odtwarzaczem. W menu OK pozostały dwa tryby 45-sekundowe. W trybie B strzałka w górę przenosi sterowanie z przycisku powrotu do filmu.
